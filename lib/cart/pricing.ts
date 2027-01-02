// SINGLE SOURCE for storefront display pricing helpers (D2C only; wholesale
// and B2B pricing live elsewhere and are not governed by this file).
//
// Pricing model (ADR-013, 2026-12-17, supersedes the per-unit floor of
// ADR-009): two packs, each a Shopify variant with its own regular price.
//
//   Single  $39.99
//   2-Pack  $69.99  (vs $79.98 as two Singles, struck through; ADR-014)
//
// The pack definitions live in lib/cart/catalog.ts. Shopify is the source of
// truth for charged amounts; this file mirrors it so the storefront never
// quotes a price checkout does not honor. There are no quantity discounts:
// N of a pack cost N x the pack's price.
//
// Floor guard: no line may display below N x its pack's regular price. A lower
// Shopify total means a variant price or discount is misconfigured; it is
// shown at the floor and reported (price_floor_violation).

import { PACKS, SINGLE_SKU, packForSku } from "./catalog";

/** Most physical units the cart accepts per line (5 Singles, or 2 x 2-Pack). */
export const MAX_QTY = 5;

/** The Single's regular price. Fallback when no live Shopify price is passed in. */
export const BASE_UNIT_PRICE = PACKS.single.price;

/** Reference price for one unit: the Single's regular price (ADR-014). */
export const MSRP_UNIT_PRICE = PACKS.single.msrp;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Clamp a requested quantity to 1..max. */
export function clampQty(qty: number, max: number = MAX_QTY): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.max(1, Math.min(max, Math.round(qty)));
}

/** Most of a pack one cart line may hold: floor(MAX_QTY / units), at least 1. */
export function maxPacksPerLine(units: number): number {
  return Math.max(1, Math.floor(MAX_QTY / Math.max(1, units)));
}

/** Optimistic line total: pack price x quantity. Shopify's total replaces it. */
export function getLinePrice(qty: number, packPrice: number = BASE_UNIT_PRICE): number {
  return round2(packPrice * qty);
}

/** The lowest regular price, per pack, of a line with this SKU. */
function packFloor(sku: string): number {
  return (packForSku(sku) ?? PACKS.single).price;
}

/** Lowest total, in cents, the storefront will display for qty of sku. */
function floorCents(qty: number, sku: string): number {
  return Math.round(packFloor(sku) * 100) * qty;
}

/** True when a line total for qty of sku works out below the floor. */
export function isBelowFloor(total: number, qty: number, sku: string = SINGLE_SKU): boolean {
  if (qty <= 0) return false;
  // Compare in cents so float noise (79.97999…) cannot trip the guard.
  return Math.round(total * 100) < floorCents(qty, sku);
}

/**
 * Raise a line total to the floor if it falls below it. Used on Shopify cart
 * totals: the caller reports the violation so the Shopify config gets fixed.
 */
export function clampTotalToFloor(total: number, qty: number, sku: string = SINGLE_SKU): number {
  if (!isBelowFloor(total, qty, sku)) return round2(total);
  return round2(floorCents(qty, sku) / 100);
}

/** Format dollars for display: 39.99 -> "$39.99". */
export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/** "$10" for whole dollars, "$9.99" otherwise. */
export function formatAmountShort(amount: number): string {
  const cents = Math.round(amount * 100);
  return cents % 100 === 0 ? `$${cents / 100}` : formatPrice(cents / 100);
}
