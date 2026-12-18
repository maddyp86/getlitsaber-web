// Shipping policy (ADR-013, 2026-12-17): orders under $50 pay the Standard
// rate, $6.99 (lower 48 and DC; $12.99 to Hawaii, Alaska and US
// territories). Orders of $50 or more ship free. With the current catalog
// that means a Single ($39.99) pays shipping, and the 2-Pack ($69.99) or two
// Singles ($79.98) ship free. Mirrors TikTok Shop's $50 free-shipping
// threshold, so every channel tells the same story.
//
// Shopify is the source of truth for the charge: the General profile offers
// Standard on every order and a $0 "Free Shipping" rate conditioned on an
// order subtotal of $50 or more. This file mirrors it so the UI never
// contradicts checkout. It must never drive a charge.
//
// The `_shipping_variant` cart stamp is now "threshold". The old
// shipping-surcharge-gate Function hid the free rate on any cart of one line
// unit when the stamp read "surcharge", which would charge shipping on a
// single 2-Pack; any other value makes it hide nothing, so Shopify's rate
// conditions alone decide.
//
// Campaign exception (ADR-012): a campaign with `freeShippingAll` ships every
// order free and stamps its own attribute value.

import { currentCampaign } from "@/lib/campaign/runtime";
import type { Campaign } from "@/lib/campaign/types";

/** Standard rate, lower 48 and DC. Raised a dollar on 2026-12-17. */
export const STANDARD_SHIPPING = 6.99;

/** Standard rate to Hawaii, Alaska and US territories. Copy only; checkout charges it. */
export const REMOTE_SHIPPING = 12.99;

/** Order subtotal (before shipping and tax) at which shipping is free, contiguous US and DC. Hawaii, Alaska and territories always pay REMOTE_SHIPPING. */
export const FREE_SHIPPING_THRESHOLD = 50;

/** @deprecated Name from the units-based policy; same value as STANDARD_SHIPPING. */
export const SINGLE_UNIT_SHIPPING = STANDARD_SHIPPING;

/** Value stamped on `_shipping_variant`: Shopify's rate conditions decide. */
export const SHIPPING_ATTRIBUTE_VALUE = "threshold";

/** The `_shipping_variant` value to stamp on carts right now. */
export function shippingAttributeValue(campaign: Campaign | null = currentCampaign()): string {
  return campaign?.pricing.freeShippingAll
    ? campaign.pricing.shippingAttribute
    : SHIPPING_ATTRIBUTE_VALUE;
}

/** True when an order of this subtotal ships free. */
export function qualifiesForFreeShipping(subtotal: number): boolean {
  // Cents, so 49.999… float noise cannot decide it.
  return Math.round(subtotal * 100) >= FREE_SHIPPING_THRESHOLD * 100;
}

// Returns the shipping cost to display for an order of this merchandise
// subtotal, or null when there is nothing to price yet (empty cart) so the
// caller can show "Calculated at checkout" rather than guessing.
export function getDisplayShipping(
  subtotal: number | undefined,
  campaign: Campaign | null = currentCampaign()
): number | null {
  if (subtotal === undefined || subtotal <= 0) return null;
  if (campaign?.pricing.freeShippingAll) return 0;
  return qualifiesForFreeShipping(subtotal) ? 0 : STANDARD_SHIPPING;
}

/** Dollars still to add before shipping is free. 0 once it is. */
export function amountToFreeShipping(subtotal: number): number {
  const cents = FREE_SHIPPING_THRESHOLD * 100 - Math.round(subtotal * 100);
  return cents > 0 ? cents / 100 : 0;
}

// Renders a getDisplayShipping result. 0 reads as "FREE"; null defers to checkout.
export function formatDisplayShipping(amount: number | null): string {
  if (amount === null) return "Calculated at checkout";
  if (amount === 0) return "FREE";
  return `$${amount.toFixed(2)}`;
}
