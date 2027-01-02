// The sellable packs of Litsaber OG Silver (ADR-013). One Shopify product,
// options Color (Silver) and Pack (Single, 2-Pack), two variants:
//
//   Single  LTS-OG-SLV    $39.99                        + shipping under $50
//   2-Pack  LTS-OG-SLV-2  $69.99   vs $79.98 as Singles   ships free
//
// The 2-Pack is a real variant (not a cart discount) so TikTok Shop, the Meta
// catalog and creator links can sell it. Its stock is derived from the
// Single's: the orders webhook takes two Singles per 2-Pack sold and resets the
// 2-Pack to floor(Single / 2) (lib/inventory/packSync.ts).
//
// Pure data and helpers: no React, no browser globals, so the orders webhook
// and server components can import it.

export const SINGLE_SKU = "LTS-OG-SLV";
export const TWO_PACK_SKU = "LTS-OG-SLV-2";

export type PackId = "single" | "two_pack";

export interface PackSpec {
  id: PackId;
  sku: string;
  /** Physical Litsabers in one of this pack. */
  units: 1 | 2;
  /** Card and cart title. */
  title: string;
  /**
   * The regular price, and the lowest the storefront will ever display for
   * one pack. A live Shopify price below it is shown at this price and
   * reported (price_floor_violation).
   */
  price: number;
  /**
   * Reference price for the pack: units x the Single's regular price, what
   * the same units cost bought as Singles. Struck through next to the price
   * when higher than it (ADR-014); never a manufacturer's figure.
   */
  msrp: number;
}

export const PACKS: Record<PackId, PackSpec> = {
  single: { id: "single", sku: SINGLE_SKU, units: 1, title: "Single", price: 39.99, msrp: 39.99 },
  two_pack: { id: "two_pack", sku: TWO_PACK_SKU, units: 2, title: "2-Pack", price: 69.99, msrp: 79.98 },
};

/** Display order on the PDP. */
export const PACK_ORDER: readonly PackId[] = ["single", "two_pack"];

/** Single (LTS-OG-SLV) variant GID. Kept from before the 2-Pack, so URLs and pixel ids hold. */
export const SINGLE_VARIANT_ID = "gid://shopify/ProductVariant/45098118316239";

/**
 * 2-Pack (LTS-OG-SLV-2) variant GID, for surfaces with no product fetch (the
 * cart drawer's switch-to-2-Pack nudge). Created 2026-12-17. If it is ever
 * null, the nudge falls back to adding a second Single.
 */
export const TWO_PACK_VARIANT_ID: string | null = "gid://shopify/ProductVariant/46885289885903";

export function packForSku(sku: string | null | undefined): PackSpec | null {
  if (!sku) return null;
  return Object.values(PACKS).find((p) => p.sku === sku) ?? null;
}

/** Physical units in one of the given SKU. Unknown SKUs count as one. */
export function unitsForSku(sku: string | null | undefined): number {
  return packForSku(sku)?.units ?? 1;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

// ---------------------------------------------------------------------------
// Resolved offers: the packs as the live Shopify catalog sells them
// ---------------------------------------------------------------------------

/** One PDP offer, resolved against Shopify. Serializable: passed server -> client. */
export interface PackOffer {
  id: PackId;
  title: string;
  /** Variant added to the cart for this offer. */
  variantId: string;
  /** SKU of that variant. */
  sku: string;
  /** Cart quantity of `variantId` per pack: 1, or 2 on the legacy fallback. */
  lineQty: number;
  /** Physical units in one pack. */
  units: number;
  /** Price for one pack, floor-guarded. */
  price: number;
  msrp: number;
  available: boolean;
}

/** The subset of a Shopify variant this needs (Storefront API ProductVariant). */
export interface CatalogVariant {
  id: string;
  sku: string;
  availableForSale: boolean;
  price: { amount: string };
}

/** A live price for a pack, never below the pack's floor. */
export function guardPackPrice(live: number | null | undefined, pack: PackSpec): number {
  if (live === null || live === undefined || !Number.isFinite(live)) return pack.price;
  return round2(Math.max(live, pack.price));
}

/**
 * Turns the product's Shopify variants into the two PDP offers.
 *
 * If the 2-Pack variant does not exist yet (or Shopify is not configured), the
 * 2-Pack falls back to two Singles on one line, at 2 x the Single's price.
 * That keeps the storefront deployable ahead of the Shopify catalog change.
 */
export function resolvePackOffers(
  variants: ReadonlyArray<CatalogVariant>,
  { shopifyConfigured = true }: { shopifyConfigured?: boolean } = {}
): PackOffer[] {
  const single = variants.find((v) => v.sku === SINGLE_SKU) ?? null;
  const twoPack = variants.find((v) => v.sku === TWO_PACK_SKU) ?? null;

  const singlePrice = guardPackPrice(single ? parseFloat(single.price.amount) : null, PACKS.single);
  const singleAvailable = shopifyConfigured ? single?.availableForSale === true : true;

  const singleOffer: PackOffer = {
    id: "single",
    title: PACKS.single.title,
    variantId: single?.id ?? "",
    sku: SINGLE_SKU,
    lineQty: 1,
    units: 1,
    price: singlePrice,
    msrp: PACKS.single.msrp,
    available: singleAvailable,
  };

  const twoPackOffer: PackOffer = twoPack
    ? {
        id: "two_pack",
        title: PACKS.two_pack.title,
        variantId: twoPack.id,
        sku: TWO_PACK_SKU,
        lineQty: 1,
        units: 2,
        price: guardPackPrice(parseFloat(twoPack.price.amount), PACKS.two_pack),
        msrp: PACKS.two_pack.msrp,
        available: twoPack.availableForSale,
      }
    : {
        id: "two_pack",
        title: PACKS.two_pack.title,
        variantId: single?.id ?? "",
        sku: SINGLE_SKU,
        lineQty: 2,
        units: 2,
        price: round2(singlePrice * 2),
        msrp: PACKS.two_pack.msrp,
        available: singleAvailable,
      };

  return [singleOffer, twoPackOffer];
}
