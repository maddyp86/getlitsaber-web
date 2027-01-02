/*
 * PHASE 4b — Shopify cart mutations
 *
 * This store is the single interface between the UI and the cart backend.
 *   addItem    → cartCreate (first item) + cartLinesAdd (subsequent)
 *   buyNow     → cartCreate for a one-off cart; the persisted cart is untouched
 *   removeItem → cartLinesRemove
 *   updateQty  → cartLinesUpdate
 *   clear      → cartLinesRemove all lines; cartId nulled on success only
 *   hydrate    → re-fetches cart from Shopify on app load via cartId in localStorage
 *
 * Components must NEVER import useCartStore or zustand directly.
 * They import the derived hooks exported at the bottom of this file.
 */

"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { detectDeviceType } from "@/lib/device";
import { getCartAnalyticsId } from "@/lib/analytics/identify";
import { shippingAttributeValue } from "@/lib/shipping";
import { getChannelAttribution } from "@/lib/analytics/channel";
import { isInternalBrowser } from "@/lib/analytics/attribution";
import { getLinePrice, clampTotalToFloor, isBelowFloor, maxPacksPerLine } from "@/lib/cart/pricing";
import { PACKS, SINGLE_SKU, packForSku } from "@/lib/cart/catalog";
import { track, EVENTS } from "@/lib/analytics/events";
import { mediaUrl } from "@/lib/media";
import { shopifyFetch } from "@/lib/shopify/client";
import type { ShopifyCart, ShopifyCartResponse, AttributeInput } from "@/lib/shopify/types";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CartLine = {
  id: string;           // Shopify cart line GID
  variantId: string;    // Shopify variant GID
  sku: string;          // LTS-OG-SLV (Single) or LTS-OG-SLV-2 (2-Pack)
  qty: number;          // packs of this variant on the line
  units: number;        // physical Litsabers in ONE of this pack (1 or 2)
  title: string;
  variantTitle: string; // "Single" / "2-Pack"
  price: number;        // regular price of one pack; for display and optimistic fallback only
  msrp: number;         // reference price of one pack (units as Singles), struck through when higher
  lineTotal: number;    // Shopify-provided discounted line total; seeded optimistically, overwritten on mutation response
  image: string;
};

/** What a caller adds: a variant, how many of it, and how to show it. */
export type CartLineInput = Omit<CartLine, "id" | "lineTotal">;

export type CartState = {
  items: CartLine[];
  cartId: string | null;
  checkoutUrl: string | null;
  capReached: boolean;  // transient — true when the last addItem was clamped at MAX_QTY
  // Shared promise while a cartCreate is in-flight.
  // A second concurrent addItem awaits this, then routes through cartLinesAdd.
  pendingCartCreate: Promise<void> | null;
  // Persisted alongside cartId. Attribution attributes are written at cartCreate
  // only, so a cart that predates them (or was created before posthog-js had
  // loaded) would reach the orders webhook bare and lose the purchase. False on
  // those carts, which makes hydrate() backfill once.
  attributesStamped: boolean;
};

/** Outcome of buyNow: a checkout for exactly the selected units, or why not. */
export type BuyNowResult =
  | { status: "ready"; checkoutUrl: string; qty: number; units: number; lineTotal: number }
  | { status: "failed"; reason: string };

/** Outcome of addItem, so callers can track and message honestly. */
export type AddResult =
  // quantity: units this action actually added (after the cap); value: what
  // those units cost, from the Shopify line total the mutation returned.
  | { status: "added"; quantity: number; value: number }
  | { status: "capped" }
  | { status: "failed"; reason: string };

type CartActions = {
  addItem(line: CartLineInput): Promise<AddResult>;
  buyNow(line: Pick<CartLineInput, "variantId" | "sku" | "qty" | "units">): Promise<BuyNowResult>;
  removeItem(lineId: string): Promise<void>;
  updateQty(lineId: string, qty: number): Promise<void>;
  /** Swap a line to another variant in one mutation (the switch-to-2-Pack nudge). */
  replaceLine(lineId: string, line: CartLineInput): Promise<void>;
  clear(): Promise<void>;
  hydrate(): Promise<void>;
};

type CartStore = CartState & CartActions;

// ---------------------------------------------------------------------------
// GraphQL
// ---------------------------------------------------------------------------

const CART_FRAGMENT = `
  id
  checkoutUrl
  attributes {
    key
    value
  }
  lines(first: 10) {
    edges {
      node {
        id
        quantity
        merchandise {
          ... on ProductVariant {
            id
            sku
          }
        }
        cost {
          totalAmount {
            amount
            currencyCode
          }
        }
      }
    }
  }
`;

const CART_CREATE = `
  mutation CartCreate($lines: [CartLineInput!]!, $attributes: [AttributeInput!]) {
    cartCreate(input: { lines: $lines, attributes: $attributes }) {
      cart { ${CART_FRAGMENT} }
    }
  }
`;

const CART_LINES_ADD = `
  mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
    cartLinesAdd(cartId: $cartId, lines: $lines) {
      cart { ${CART_FRAGMENT} }
    }
  }
`;

const CART_LINES_REMOVE = `
  mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart { ${CART_FRAGMENT} }
    }
  }
`;

const CART_LINES_UPDATE = `
  mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
    cartLinesUpdate(cartId: $cartId, lines: $lines) {
      cart { ${CART_FRAGMENT} }
    }
  }
`;

const CART_ATTRIBUTES_UPDATE = `
  mutation CartAttributesUpdate($cartId: ID!, $attributes: [AttributeInput!]!) {
    cartAttributesUpdate(cartId: $cartId, attributes: $attributes) {
      cart { ${CART_FRAGMENT} }
    }
  }
`;

const CART_QUERY = `
  query GetCart($cartId: ID!) {
    cart(id: $cartId) { ${CART_FRAGMENT} }
  }
`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

// Lines are described from the variant's SKU (lib/cart/catalog.ts). Line
// totals are Shopify's, with one guard: the storefront never displays a line
// below N x its pack's regular price. A sub-floor total means a Shopify
// discount or variant price is misconfigured, so it is shown at the floor and
// reported (price_floor_violation) for someone to fix in Shopify.
function transformShopifyCart(cart: ShopifyCart): CartLine[] {
  return cart.lines.edges.map(({ node }) => {
    const sku = node.merchandise.sku || SINGLE_SKU;
    const pack = packForSku(sku) ?? PACKS.single;
    const shopifyTotal = parseFloat(node.cost.totalAmount.amount);
    if (isBelowFloor(shopifyTotal, node.quantity, pack.sku)) {
      console.error("[cart] Shopify line total below the price floor:", sku, node.quantity, shopifyTotal);
      track(EVENTS.price_floor_violation, {
        sku: pack.sku,
        quantity: node.quantity,
        line_total: shopifyTotal,
        source: "shopify_cart",
      });
    }
    return {
      id: node.id,
      variantId: node.merchandise.id,
      sku: pack.sku,
      qty: node.quantity,
      units: pack.units,
      title: lineTitle(pack.id),
      variantTitle: pack.title,
      price: pack.price,
      msrp: pack.msrp,
      lineTotal: clampTotalToFloor(shopifyTotal, node.quantity, pack.sku),
      image: mediaUrl("product/litsaber-packaging-1.jpg"),
    };
  });
}

/** "Litsaber OG — Silver" for a Single, "Litsaber OG — Silver 2-Pack" for a 2-Pack. */
export function lineTitle(packId: keyof typeof PACKS): string {
  return packId === "two_pack" ? "Litsaber OG — Silver 2-Pack" : "Litsaber OG — Silver";
}

// cartAttributesUpdate takes the cart's whole attribute set, so a refresh
// built only from the current session would drop a visitor id stamped earlier
// (whenever posthog-js has not loaded yet) and overwrite first-touch channel
// with this session's. Keep what the cart already has; fresh values only fill
// gaps. The shipping stamp is the exception and always takes the current value.
export function mergeCartAttributes(
  existing: ReadonlyArray<{ key: string; value: string | null }>,
  fresh: AttributeInput[]
): AttributeInput[] {
  const merged = new Map<string, string>();
  for (const { key, value } of existing) {
    if (value) merged.set(key, value);
  }
  for (const { key, value } of fresh) {
    if (key === "_shipping_variant" || !merged.has(key)) merged.set(key, value);
  }
  return Array.from(merged, ([key, value]) => ({ key, value }));
}

function shopifyEnvPresent(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN);
}

// `_fulfillment_sku` names the box by the physical units in it: LTS-OG-SLV
// for one, LTS-OG-SLV-<n> for n. A 2-Pack line of 1 is LTS-OG-SLV-2, the
// same as the 2-Pack's own SKU.
export function fulfillmentSku(units: number): string {
  return units <= 1 ? "LTS-OG-SLV" : `LTS-OG-SLV-${units}`;
}

function lineAttributes(qty: number, units: number): AttributeInput[] {
  return [{ key: "_fulfillment_sku", value: fulfillmentSku(qty * units) }];
}

// Attribution attributes the orders webhook reads back off the order (who the
// visitor is, where they came from) plus the shipping stamp the delivery
// Function reads. Shared by cartCreate and the hydrate() backfill so the two
// cannot drift.
function buildCartAttributes(): AttributeInput[] {
  const attributes: AttributeInput[] = [];

  const phId = getCartAnalyticsId();
  if (phId) attributes.push({ key: "posthog_distinct_id", value: phId });

  const storedDiscount = sessionStorage.getItem("litsaber_discount");
  if (storedDiscount) attributes.push({ key: "discount_code", value: storedDiscount });

  attributes.push({ key: "device_type", value: detectDeviceType() });

  const channel = getChannelAttribution();
  attributes.push({ key: "channel_type", value: channel.channel_type });
  attributes.push({ key: "utm_source", value: channel.utm_source });
  attributes.push({ key: "utm_medium", value: channel.utm_medium });
  attributes.push({ key: "utm_campaign", value: channel.utm_campaign });
  attributes.push({ key: "referrer", value: channel.referrer });

  // Internal or test browser (preview/dev host, or ?internal=<token>). The
  // orders webhook marks the purchase and its person internal.
  if (isInternalBrowser(window.location.hostname)) {
    attributes.push({ key: "_internal", value: "true" });
  }

  // Shipping stamp. Underscore-prefixed so it is suppressed from the checkout
  // UI while visible to the Function and the Order API. "threshold" leaves the
  // shipping-surcharge-gate Function hiding nothing, so Shopify's own rate
  // conditions (free at $50+) decide (lib/shipping.ts).
  attributes.push({ key: "_shipping_variant", value: shippingAttributeValue() });

  return attributes;
}

// ---------------------------------------------------------------------------
// Store
// ---------------------------------------------------------------------------

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      cartId: null,
      checkoutUrl: null,
      capReached: false,
      pendingCartCreate: null,
      attributesStamped: false,

      async addItem(line) {
        // Compute clamped quantities before touching state.
        const existingLine = get().items.find((i) => i.variantId === line.variantId);
        const existingQty = existingLine?.qty ?? 0;
        const lineCap = maxPacksPerLine(line.units);
        const resultQty = Math.min(existingQty + line.qty, lineCap);
        const effectiveAddQty = resultQty - existingQty;
        const clamped = resultQty < existingQty + line.qty;

        // Already at cap — nothing to add.
        if (effectiveAddQty <= 0) {
          set({ capReached: true });
          return { status: "capped" };
        }

        // Snapshot BEFORE the optimistic update so a failure can restore it.
        // (This used to restore the post-update items, which left a line in
        // the drawer that Shopify never received.)
        const prevItems = get().items;
        const prevCapReached = get().capReached;

        // Optimistic update — lineTotal seeded from local pricing; overwritten on Shopify response.
        set((state) => {
          const existing = state.items.find((i) => i.variantId === line.variantId);
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.variantId === line.variantId
                  ? { ...i, qty: resultQty, lineTotal: getLinePrice(resultQty, i.price) }
                  : i
              ),
              capReached: clamped,
            };
          }
          return {
            items: [...state.items, { ...line, qty: resultQty, lineTotal: getLinePrice(resultQty, line.price), id: crypto.randomUUID() }],
            capReached: clamped,
          };
        });

        const lines = (qty: number) => [
          { merchandiseId: line.variantId, quantity: qty, attributes: lineAttributes(qty, line.units) },
        ];

        async function createCart(): Promise<void> {
          let resolveCreate!: () => void;
          const createPromise = new Promise<void>((res) => {
            resolveCreate = res;
          });
          set({ pendingCartCreate: createPromise });

          try {
            const attributes = buildCartAttributes();
            if (process.env.NODE_ENV !== "production") {
              console.log("[cart] cart attributes =", attributes);
            }
            const data = await shopifyFetch<ShopifyCartResponse>(CART_CREATE, {
              lines: lines(resultQty),
              attributes,
            });
            const cart = data.cartCreate!.cart;
            set({
              cartId: cart.id,
              items: transformShopifyCart(cart),
              checkoutUrl: cart.checkoutUrl,
              pendingCartCreate: null,
              // Only "stamped" once identity actually made it on. posthog-js
              // may still have been loading here, and without the visitor id
              // the purchase cannot be joined back to an exposure — leave the
              // flag false so hydrate() retries on the next visit.
              attributesStamped: attributes.some((a) => a.key === "posthog_distinct_id"),
            });
          } finally {
            resolveCreate();
          }
        }

        async function addToExistingCart(cartId: string): Promise<void> {
          if (existingLine) {
            // Variant already in cart — set to the absolute clamped total (idempotent on retry).
            const data = await shopifyFetch<ShopifyCartResponse>(CART_LINES_UPDATE, {
              cartId,
              lines: [{ id: existingLine.id, quantity: resultQty, attributes: lineAttributes(resultQty, line.units) }],
            });
            set({
              items: transformShopifyCart(data.cartLinesUpdate!.cart),
              checkoutUrl: data.cartLinesUpdate!.cart.checkoutUrl,
            });
          } else {
            // New variant — add line.
            const data = await shopifyFetch<ShopifyCartResponse>(CART_LINES_ADD, {
              cartId,
              lines: lines(resultQty),
            });
            set({
              items: transformShopifyCart(data.cartLinesAdd!.cart),
              checkoutUrl: data.cartLinesAdd!.cart.checkoutUrl,
            });
          }
        }

        try {
          // If a cartCreate is already in-flight, wait for it so we have a cartId.
          const pending = get().pendingCartCreate;
          if (pending) {
            await pending;
          }

          const { cartId } = get();

          if (!cartId) {
            await createCart();
          } else {
            try {
              await addToExistingCart(cartId);
            } catch (err) {
              // The persisted cart can be dead (checkout completed, or expired
              // between hydrate and this tap); Shopify then returns a null cart.
              // Start a fresh cart once with what the shopper sees, rather than
              // failing the add.
              console.warn("[cart] add to existing cart failed, starting a new cart:", err);
              set({ cartId: null, checkoutUrl: null, attributesStamped: false });
              await createCart();
            }
          }
          const added = get().items.find((i) => i.variantId === line.variantId);
          const packPrice = added && added.qty > 0 ? added.lineTotal / added.qty : line.price;
          return { status: "added", quantity: effectiveAddQty, value: Math.round(packPrice * effectiveAddQty * 100) / 100 };
        } catch (err) {
          console.error("[cart] addItem failed:", err);
          set({ items: prevItems, capReached: prevCapReached, pendingCartCreate: null });
          const reason = err instanceof Error ? err.message : String(err);
          return { status: "failed", reason: reason.slice(0, 200) };
        }
      },

      // Buy Now checks out exactly the selected offer. It builds its own
      // one-off Shopify cart (same attribution and shipping stamp) and never
      // touches the persisted cart: adding to that cart sent a shopper who
      // picked Single, with one already in their cart, to checkout with two.
      async buyNow({ variantId, qty, units }) {
        const clampedQty = Math.min(Math.max(1, Math.round(qty)), maxPacksPerLine(units));
        try {
          const data = await shopifyFetch<ShopifyCartResponse>(CART_CREATE, {
            lines: [
              {
                merchandiseId: variantId,
                quantity: clampedQty,
                attributes: lineAttributes(clampedQty, units),
              },
            ],
            attributes: buildCartAttributes(),
          });
          const cart = data.cartCreate?.cart;
          if (!cart?.checkoutUrl) throw new Error("cartCreate returned no checkout URL");
          const lines = transformShopifyCart(cart);
          return {
            status: "ready",
            checkoutUrl: cart.checkoutUrl,
            qty: lines.reduce((acc, l) => acc + l.qty, 0),
            units: lines.reduce((acc, l) => acc + l.qty * l.units, 0),
            lineTotal: lines.reduce((acc, l) => acc + l.lineTotal, 0),
          };
        } catch (err) {
          console.error("[cart] buyNow failed:", err);
          const reason = err instanceof Error ? err.message : String(err);
          return { status: "failed", reason: reason.slice(0, 200) };
        }
      },

      async removeItem(lineId) {
        const { cartId, items } = get();

        // Optimistic update — clearing capReached since qty will drop below MAX_QTY.
        set((state) => ({
          items: state.items.filter((i) => i.id !== lineId),
          capReached: false,
        }));

        if (!cartId) return;

        try {
          const data = await shopifyFetch<ShopifyCartResponse>(CART_LINES_REMOVE, {
            cartId,
            lineIds: [lineId],
          });
          set({
            items: transformShopifyCart(data.cartLinesRemove!.cart),
            checkoutUrl: data.cartLinesRemove!.cart.checkoutUrl,
          });
        } catch (err) {
          console.error("[cart] removeItem failed:", err);
          // TODO: wire toast — "Failed to remove item. Please try again."
          set({ items });
        }
      },

      async updateQty(lineId, qty) {
        if (qty <= 0) {
          return get().removeItem(lineId);
        }

        const { cartId, items } = get();
        const current = items.find((i) => i.id === lineId);
        const units = current?.units ?? 1;
        const clampedQty = Math.min(qty, maxPacksPerLine(units));
        const originalQty = current?.qty ?? clampedQty;

        // Optimistic update — lineTotal reseeded from local pricing; overwritten on Shopify response.
        set((state) => ({
          items: state.items.map((i) =>
            i.id === lineId ? { ...i, qty: clampedQty, lineTotal: getLinePrice(clampedQty, i.price) } : i
          ),
        }));

        if (!cartId) return;

        try {
          const data = await shopifyFetch<ShopifyCartResponse>(CART_LINES_UPDATE, {
            cartId,
            lines: [{ id: lineId, quantity: clampedQty, attributes: lineAttributes(clampedQty, units) }],
          });
          set({
            items: transformShopifyCart(data.cartLinesUpdate!.cart),
            checkoutUrl: data.cartLinesUpdate!.cart.checkoutUrl,
          });
        } catch (err) {
          console.error("[cart] updateQty failed:", err);
          // TODO: wire toast — "Failed to update quantity. Please try again."
          set((state) => ({
            items: state.items.map((i) =>
              i.id === lineId ? { ...i, qty: originalQty } : i
            ),
          }));
        }
      },

      async replaceLine(lineId, line) {
        const { cartId, items } = get();
        const qty = Math.min(Math.max(1, line.qty), maxPacksPerLine(line.units));

        // Optimistic: the new line takes the old one's place.
        set((state) => ({
          items: state.items.map((i) =>
            i.id === lineId ? { ...line, id: lineId, qty, lineTotal: getLinePrice(qty, line.price) } : i
          ),
        }));

        if (!cartId) return;

        try {
          // cartLinesUpdate can change a line's merchandise, so the swap is one
          // mutation and the cart is never briefly empty or doubled.
          const data = await shopifyFetch<ShopifyCartResponse>(CART_LINES_UPDATE, {
            cartId,
            lines: [{ id: lineId, merchandiseId: line.variantId, quantity: qty, attributes: lineAttributes(qty, line.units) }],
          });
          set({
            items: transformShopifyCart(data.cartLinesUpdate!.cart),
            checkoutUrl: data.cartLinesUpdate!.cart.checkoutUrl,
          });
        } catch (err) {
          console.error("[cart] replaceLine failed:", err);
          set({ items });
        }
      },

      async clear() {
        const { cartId, items } = get();

        // Optimistic wipe of items only; keep cartId during the Shopify call.
        set({ items: [] });

        if (!cartId) return;

        try {
          const lineIds = items.map((i) => i.id);
          await shopifyFetch<ShopifyCartResponse>(CART_LINES_REMOVE, {
            cartId,
            lineIds,
          });
          // Null cartId only on confirmed success. Next addItem triggers a fresh cartCreate.
          set({ cartId: null, checkoutUrl: null, attributesStamped: false });
        } catch (err) {
          console.error("[cart] clear failed:", err);
          // TODO: wire toast — "Failed to clear cart. Please try again."
          set({ items });
        }
      },

      async hydrate() {
        if (!shopifyEnvPresent()) return;

        const { cartId } = get();
        if (!cartId) return;

        try {
          const data = await shopifyFetch<ShopifyCartResponse>(CART_QUERY, { cartId });
          const cart = data.cart;
          if (!cart) {
            // Cart expired or invalid — clean up stale localStorage reference.
            set({ cartId: null, items: [], checkoutUrl: null, attributesStamped: false });
            return;
          }
          set({ items: transformShopifyCart(cart), checkoutUrl: cart.checkoutUrl });

          // Carts stamped under an older rule ("surcharge", "control", a
          // campaign value) are re-stamped to the current one. "surcharge" in
          // particular must go: the old delivery Function would hide the free
          // rate on a cart holding one 2-Pack.
          const needsShippingRestamp =
            cart.attributes?.find((a) => a.key === "_shipping_variant")?.value !==
            shippingAttributeValue();

          // Backfill attribution onto a cart that never got it. Carts are only
          // stamped at cartCreate, so one created before this shipped (or before
          // posthog-js had loaded) reaches the orders webhook with no visitor id
          // and the purchase falls back to a synthetic `order_<id>` that can
          // never join an experiment exposure. Channel here is the current
          // session's rather than first touch, which is still strictly better
          // than the "unknown" those orders carry today.
          if (!get().attributesStamped || needsShippingRestamp) {
            const attributes = mergeCartAttributes(cart.attributes ?? [], buildCartAttributes());
            const hasVisitorId = attributes.some((a) => a.key === "posthog_distinct_id" && a.value);
            if (hasVisitorId || needsShippingRestamp) {
              await shopifyFetch<ShopifyCartResponse>(CART_ATTRIBUTES_UPDATE, {
                cartId,
                attributes,
              });
              if (hasVisitorId) set({ attributesStamped: true });
            }
          }
        } catch (err) {
          console.error("[cart] hydrate failed:", err);
          // Silently fail — user sees stale local state; next action will surface any real error.
        }
      },
    }),
    {
      name: "litsaber-cart",
      // Only persist cartId and whether its attribution attributes landed. Items
      // and checkoutUrl are re-fetched from Shopify on hydration.
      partialize: (state) => ({
        cartId: state.cartId,
        attributesStamped: state.attributesStamped,
      }),
    }
  )
);

// ---------------------------------------------------------------------------
// Derived selector hooks — components import ONLY these
// ---------------------------------------------------------------------------

export function useCartItems(): CartLine[] {
  return useCartStore((s) => s.items);
}

export function useCartId(): string | null {
  return useCartStore((s) => s.cartId);
}

/** Packs in the cart (a 2-Pack counts once): the cart badge. */
export function useItemCount(): number {
  return useCartStore((s) => s.items.reduce((acc, i) => acc + i.qty, 0));
}

/** Physical Litsabers in the cart (a 2-Pack counts two): analytics and the cap. */
export function useUnitCount(): number {
  return useCartStore((s) => s.items.reduce((acc, i) => acc + i.qty * i.units, 0));
}

export function useSubtotal(): number {
  // Sum Shopify's discounted line totals. Line-level summing is correct for
  // the current single-SKU setup; cart.cost.totalAmount is the more
  // future-proof source once order-level discounts or multiple SKUs exist.
  return useCartStore(
    (s) => s.items.reduce((acc, i) => acc + i.lineTotal, 0)
  );
}

export function useCartLineTotal(lineId: string): number {
  return useCartStore((s) => {
    const line = s.items.find((i) => i.id === lineId);
    return line ? line.lineTotal : 0;
  });
}

export function useCartActions(): Pick<CartActions, "addItem" | "buyNow" | "removeItem" | "updateQty" | "replaceLine" | "clear"> {
  const addItem = useCartStore((s) => s.addItem);
  const buyNow = useCartStore((s) => s.buyNow);
  const removeItem = useCartStore((s) => s.removeItem);
  const updateQty = useCartStore((s) => s.updateQty);
  const replaceLine = useCartStore((s) => s.replaceLine);
  const clear = useCartStore((s) => s.clear);
  return { addItem, buyNow, removeItem, updateQty, replaceLine, clear };
}

export function useCartHydrate(): () => Promise<void> {
  return useCartStore((s) => s.hydrate);
}

export function useCheckoutUrl(): string | null {
  return useCartStore((s) => s.checkoutUrl);
}

export function useCapReached(): boolean {
  return useCartStore((s) => s.capReached);
}
