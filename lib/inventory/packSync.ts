// SERVER ONLY. Keeps the 2-Pack's stock derived from the Single's (ADR-013).
//
// The 2-Pack (LTS-OG-SLV-2) is a plain tracked variant, so it lists on TikTok
// Shop and the Meta catalog and ships as one line. Its count is not real
// stock: the warehouse holds Singles. So:
//
//   - A 2-Pack sold:   take 2 x qty Singles (Shopify already took the 2-Pack).
//   - A 2-Pack restocked on a refund: give 2 x qty Singles back.
//   - After either, and after any Single sale: set the 2-Pack to
//     floor(Singles / 2), so the two can never sell more than the pool.
//
// Every write carries an idempotency key derived from the order or refund, so
// a redelivered webhook cannot take the Singles twice. The resync is also run
// on a schedule (app/api/inventory/resync) to pick up stock edits made in the
// Shopify admin (receiving a shipment, a count correction).

import { adminConfigured, adminFetch } from "@/lib/shopify/admin";
import { SINGLE_SKU, TWO_PACK_SKU, unitsForSku } from "@/lib/cart/catalog";

// ---------------------------------------------------------------------------
// Pure rules (tested in packSync.test.ts)
// ---------------------------------------------------------------------------

export interface SkuLine {
  sku: string | null | undefined;
  quantity: number;
}

/** Singles a set of 2-Pack lines draws from (or returns to) the pool. */
export function singlesForTwoPackLines(lines: ReadonlyArray<SkuLine>): number {
  return lines
    .filter((l) => l.sku === TWO_PACK_SKU && l.quantity > 0)
    .reduce((acc, l) => acc + l.quantity * unitsForSku(l.sku), 0);
}

/** True when any line is a Single or a 2-Pack, so the pool may have moved. */
export function touchesPackPool(lines: ReadonlyArray<SkuLine>): boolean {
  return lines.some((l) => l.sku === SINGLE_SKU || l.sku === TWO_PACK_SKU);
}

/** The 2-Pack count the Singles support. Never negative. */
export function twoPackStockFor(singlesAvailable: number): number {
  return Math.max(0, Math.floor(singlesAvailable / unitsForSku(TWO_PACK_SKU)));
}

// ---------------------------------------------------------------------------
// Admin API
// ---------------------------------------------------------------------------

interface LevelNode {
  location: { id: string };
  quantities: Array<{ name: string; quantity: number }>;
}

interface VariantsQuery {
  productVariants: {
    nodes: Array<{
      sku: string | null;
      inventoryItem: { id: string; inventoryLevels: { nodes: LevelNode[] } };
    }>;
  };
}

const PACK_INVENTORY_QUERY = `
  query PackInventory($query: String!) {
    productVariants(first: 5, query: $query) {
      nodes {
        sku
        inventoryItem {
          id
          inventoryLevels(first: 10) {
            nodes {
              location { id }
              quantities(names: ["available"]) { name quantity }
            }
          }
        }
      }
    }
  }
`;

const ADJUST = `
  mutation AdjustSingles($input: InventoryAdjustQuantitiesInput!, $key: String!) {
    inventoryAdjustQuantities(input: $input) @idempotent(key: $key) {
      userErrors { field message }
    }
  }
`;

const SET = `
  mutation SetTwoPack($input: InventorySetQuantitiesInput!, $key: String!) {
    inventorySetQuantities(input: $input) @idempotent(key: $key) {
      userErrors { field message }
    }
  }
`;

interface PackInventory {
  locationId: string;
  single: { itemId: string; available: number };
  twoPack: { itemId: string; available: number } | null;
}

function availableAt(levels: LevelNode[], locationId: string): number | null {
  const level = levels.find((l) => l.location.id === locationId);
  return level?.quantities.find((q) => q.name === "available")?.quantity ?? null;
}

async function loadPackInventory(): Promise<PackInventory | null> {
  const data = await adminFetch<VariantsQuery>(PACK_INVENTORY_QUERY, {
    query: `sku:${SINGLE_SKU} OR sku:${TWO_PACK_SKU}`,
  });
  const single = data.productVariants.nodes.find((n) => n.sku === SINGLE_SKU);
  const twoPack = data.productVariants.nodes.find((n) => n.sku === TWO_PACK_SKU) ?? null;
  if (!single) return null;

  // The stocking location: the one holding the most Singles (Litsaber HQ;
  // the orphaned app location holds none). Reading whether a location is
  // active needs read_locations, which the app does not have.
  const levels = single.inventoryItem.inventoryLevels.nodes;
  const best = levels
    .map((l) => ({ id: l.location.id, available: availableAt([l], l.location.id) ?? 0 }))
    .sort((a, b) => b.available - a.available)[0];
  if (!best) return null;

  const twoPackAvailable = twoPack ? availableAt(twoPack.inventoryItem.inventoryLevels.nodes, best.id) : null;
  return {
    locationId: best.id,
    single: { itemId: single.inventoryItem.id, available: best.available },
    twoPack:
      twoPack && twoPackAvailable !== null
        ? { itemId: twoPack.inventoryItem.id, available: twoPackAvailable }
        : null,
  };
}

function assertNoUserErrors(payload: { userErrors: Array<{ message: string }> } | undefined, what: string) {
  if (payload?.userErrors.length) {
    throw new Error(`${what}: ${payload.userErrors.map((e) => e.message).join("; ")}`);
  }
}

async function adjustSingles(inv: PackInventory, delta: number, key: string, reference: string) {
  const data = await adminFetch<{ inventoryAdjustQuantities: { userErrors: Array<{ message: string }> } }>(ADJUST, {
    key,
    input: {
      name: "available",
      reason: "correction",
      referenceDocumentUri: reference,
      // Shopify requires changeFromQuantity to be sent (since 2026-04); null
      // opts out of the compare. Right for a delta: it stays correct if another
      // sale lands in between, and the idempotency key stops a double count.
      changes: [{ inventoryItemId: inv.single.itemId, locationId: inv.locationId, delta, changeFromQuantity: null }],
    },
  });
  assertNoUserErrors(data.inventoryAdjustQuantities, "inventoryAdjustQuantities");
}

/** Result of a sync, for logs and the resync route's response. */
export interface PackSyncResult {
  status: "synced" | "unchanged" | "skipped";
  reason?: string;
  singlesAdjusted?: number;
  singles?: number;
  twoPack?: { from: number; to: number };
}

/** Sets the 2-Pack to floor(Singles / 2) if it is not already. */
export async function resyncTwoPack(reference = "litsaber://inventory/resync"): Promise<PackSyncResult> {
  if (!adminConfigured()) return { status: "skipped", reason: "Shopify Admin API credentials not set" };
  const inv = await loadPackInventory();
  if (!inv) return { status: "skipped", reason: "Single variant or stocking location not found" };
  if (!inv.twoPack) return { status: "skipped", reason: "2-Pack variant not stocked at the location", singles: inv.single.available };

  const target = twoPackStockFor(inv.single.available);
  if (inv.twoPack.available === target) {
    return { status: "unchanged", singles: inv.single.available, twoPack: { from: target, to: target } };
  }
  const data = await adminFetch<{ inventorySetQuantities: { userErrors: Array<{ message: string }> } }>(SET, {
    // Same transition, same key: a retry of this exact change is a no-op.
    key: `twopack-${inv.twoPack.itemId.split("/").pop()}-${inv.twoPack.available}-to-${target}`,
    input: {
      name: "available",
      reason: "correction",
      referenceDocumentUri: reference,
      // Compare-and-set: if a sale moved the 2-Pack since the read, this fails
      // and the next order or the scheduled resync puts it right.
      quantities: [
        {
          inventoryItemId: inv.twoPack.itemId,
          locationId: inv.locationId,
          quantity: target,
          changeFromQuantity: inv.twoPack.available,
        },
      ],
    },
  });
  assertNoUserErrors(data.inventorySetQuantities, "inventorySetQuantities");
  return { status: "synced", singles: inv.single.available, twoPack: { from: inv.twoPack.available, to: target } };
}

/**
 * After an order: take 2 Singles per 2-Pack sold, then resync the 2-Pack.
 * Safe to call on every order; returns "skipped" when nothing to do.
 */
export async function syncPackInventoryForOrder(orderId: string, lines: ReadonlyArray<SkuLine>): Promise<PackSyncResult> {
  if (!touchesPackPool(lines)) return { status: "skipped", reason: "no Litsaber lines" };
  if (!adminConfigured()) return { status: "skipped", reason: "Shopify Admin API credentials not set" };

  const singles = singlesForTwoPackLines(lines);
  const reference = `litsaber://order/${orderId}`;
  if (singles > 0) {
    const inv = await loadPackInventory();
    if (!inv) return { status: "skipped", reason: "Single variant or stocking location not found" };
    await adjustSingles(inv, -singles, `order-${orderId}-twopack-singles`, reference);
  }
  const result = await resyncTwoPack(reference);
  return { ...result, singlesAdjusted: -singles };
}

/** After a refund that restocked 2-Packs: return their Singles, then resync. */
export async function syncPackInventoryForRestock(refundId: string, lines: ReadonlyArray<SkuLine>): Promise<PackSyncResult> {
  if (!touchesPackPool(lines)) return { status: "skipped", reason: "no restocked Litsaber lines" };
  if (!adminConfigured()) return { status: "skipped", reason: "Shopify Admin API credentials not set" };

  const singles = singlesForTwoPackLines(lines);
  const reference = `litsaber://refund/${refundId}`;
  if (singles > 0) {
    const inv = await loadPackInventory();
    if (!inv) return { status: "skipped", reason: "Single variant or stocking location not found" };
    await adjustSingles(inv, singles, `refund-${refundId}-twopack-singles`, reference);
  }
  const result = await resyncTwoPack(reference);
  return { ...result, singlesAdjusted: singles };
}
