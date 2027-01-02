// The PDP offers (Single, 2-Pack) as the UI renders them and the analytics
// layer names them. Pure: no React, no browser globals, so the orders webhook
// can derive the same offer name server-side.

import { currentCampaign } from "@/lib/campaign/runtime";
import type { Campaign } from "@/lib/campaign/types";
import { getDisplayShipping } from "@/lib/shipping";
import { PACKS, SINGLE_SKU, TWO_PACK_SKU, unitsForSku, type PackId, type PackOffer } from "./catalog";

/**
 * Analytics name for what was bought or handed to checkout.
 *   single      exactly one Single
 *   two_pack    exactly one 2-Pack (LTS-OG-SLV-2)
 *   custom_qty  anything else (two Singles, 2 x 2-Pack, mixes). Until
 *               2026-12-17 "two_pack" meant two Singles; that order is now
 *               custom_qty.
 */
export type OfferId = PackId | "custom_qty";

export interface OfferLine {
  sku: string;
  quantity: number;
}

export function offerForLines(lines: ReadonlyArray<OfferLine>): OfferId {
  const live = lines.filter((l) => l.quantity > 0);
  if (live.length !== 1) return "custom_qty";
  const [{ sku, quantity }] = live;
  if (sku === SINGLE_SKU && quantity === 1) return "single";
  if (sku === TWO_PACK_SKU && quantity === 1) return "two_pack";
  return "custom_qty";
}

/** Physical Litsabers across the lines. A 2-Pack counts two. */
export function unitsForLines(lines: ReadonlyArray<OfferLine>): number {
  return lines.reduce((acc, l) => acc + l.quantity * unitsForSku(l.sku), 0);
}

/** Distinct SKUs across the lines, in order. */
export function skusForLines(lines: ReadonlyArray<OfferLine>): string[] {
  return Array.from(new Set(lines.filter((l) => l.quantity > 0).map((l) => l.sku)));
}

export interface OfferQuote {
  id: PackId;
  /** What the shopper pays for one of the pack, before shipping. */
  price: number;
  /** Reference price for the pack (units as Singles), the struck-through anchor. */
  msrp: number;
  /** Shipping for an order of just this pack. 0 means free. */
  shipping: number;
}

export function quoteOffer(offer: PackOffer, campaign: Campaign | null = currentCampaign()): OfferQuote {
  return {
    id: offer.id,
    price: offer.price,
    msrp: offer.msrp,
    // price is always > 0, so this is never null.
    shipping: getDisplayShipping(offer.price, campaign) ?? 0,
  };
}

/** Show the struck reference price only when it is actually higher than the price. */
export function showsMsrpAnchor(quote: OfferQuote): boolean {
  return quote.msrp > quote.price;
}

/** Offers for local dev and tests: catalog prices, no Shopify ids. */
export function fallbackOffers(): PackOffer[] {
  return [
    { id: "single", title: PACKS.single.title, variantId: "", sku: SINGLE_SKU, lineQty: 1, units: 1, price: PACKS.single.price, msrp: PACKS.single.msrp, available: true },
    { id: "two_pack", title: PACKS.two_pack.title, variantId: "", sku: TWO_PACK_SKU, lineQty: 1, units: 2, price: PACKS.two_pack.price, msrp: PACKS.two_pack.msrp, available: true },
  ];
}
