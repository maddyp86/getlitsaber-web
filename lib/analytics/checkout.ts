"use client";

import { track, EVENTS } from "./events";
import { offerForLines, unitsForLines, skusForLines } from "@/lib/cart/offers";
import { getDisplayShipping } from "@/lib/shipping";
import { initiateCheckout } from "@/lib/metaPixel";

export type CheckoutSource = "drawer" | "cart_page" | "buy_now";

/** One line handed to checkout. */
export interface HandoffLine {
  variantId: string;
  sku: string;
  /** Line quantity (packs of the variant). */
  quantity: number;
}

/**
 * The checkout handoff: fired by every button that sends a shopper to Shopify
 * checkout. `route` separates Buy Now from the cart (drawer or cart page);
 * offer, units, SKUs and shipping are derived from the lines handed off, by
 * the same rules the PDP and the orders webhook use. The same lines feed the
 * Meta InitiateCheckout event sent at the same moment.
 */
export function trackCheckoutHandoff(
  source: CheckoutSource,
  cartValue: number,
  lines: HandoffLine[]
): void {
  track(EVENTS.checkout_started, {
    route: source === "buy_now" ? "buy_now" : "cart",
    source,
    offer_selected: offerForLines(lines),
    item_count: unitsForLines(lines),
    skus: skusForLines(lines),
    cart_value: cartValue,
    shipping_amount: getDisplayShipping(cartValue) ?? 0,
    has_promo_code: false,
  });
  initiateCheckout({ lines, value: cartValue });
}
