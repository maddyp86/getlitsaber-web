"use client";

import { whenPosthogReady } from "./posthogClient";
import type { OfferId } from "@/lib/cart/offers";
import type { PackId } from "@/lib/cart/catalog";

// ---------------------------------------------------------------------------
// Event name → payload type map (locked snake_case names)
// All funnel captures must route through track() — no inline posthog.capture
// ---------------------------------------------------------------------------

type FunnelEvents = {
  // React threw the server HTML away and re-rendered on the client
  // (lib/analytics/hydration.ts). `code` is the React error number, or "dev".
  hydration_failed: { code: string; message: string };
  homepage_engaged: { trigger: "scroll" | "dwell" | "cta_click" };
  product_viewed: { surface: "pdp" | "homepage_buy" };
  // The PDP "Three modes" section (mode clips) came into view, once per page.
  pdp_modes_viewed: Record<string, never>;
  // Fires when the shopper picks an offer card on the product page. `offer`
  // is the pack (ADR-013); `sku` is the variant it adds (LTS-OG-SLV or
  // LTS-OG-SLV-2); `quantity` is physical units in the pack.
  product_offer_selected: {
    offer: PackId;
    sku: string;
    quantity: number;
    line_price: number;
    surface: "pdp" | "homepage_buy";
  };
  // `tier_price` keeps its name for insight continuity: the price of what was
  // added. `quantity` is physical units (a 2-Pack is 2); `packs` how many of
  // the pack; `sku` the variant, so Single vs 2-Pack conversion is measurable.
  cart_add_to_cart: {
    variant: "silver";
    sku: string;
    offer: PackId;
    packs: number;
    quantity: number;
    tier_price: number;
    unit_price: number;
    source: AddSource;
  };
  cta_clicked: {
    cta: CtaId;
  };
  cart_add_failed: {
    variant: "silver";
    sku: string;
    quantity: number;
    source: AddSource | "buy_now";
    reason: string;
  };
  buy_now_clicked: {
    variant: "silver";
    sku: string;
    quantity: number;
    tier_price: number;
    offer: OfferId;
  };
  // The checkout handoff (lib/analytics/checkout.ts). `route` is "buy_now" or
  // "cart"; `source` keeps the finer drawer / cart_page split.
  checkout_started: {
    route: "buy_now" | "cart";
    source: "drawer" | "cart_page" | "buy_now";
    offer_selected: OfferId;
    /** Physical units handed off (a 2-Pack counts two). */
    item_count: number;
    /** Distinct variant SKUs handed off. */
    skus: string[];
    cart_value: number;
    /** Estimated shipping: the Standard rate under $50, 0 at $50 or more. */
    shipping_amount: number;
    has_promo_code: boolean;
  };
  cart_remove_item: {
    variant: "silver";
    sku: string;
    /** Physical units removed. */
    quantity: number;
  };
  promo_code_captured: {
    code: string;
  };
  // Shopify returned a cart line below N x its pack's regular price (an
  // automatic discount or variant price is misconfigured). The storefront
  // displays the floor instead; this event is the alarm to fix Shopify.
  price_floor_violation: {
    sku: string;
    quantity: number;
    line_total: number;
    source: "shopify_cart";
  };
  // Click on the sitewide campaign bar (lib/campaign). `phase` and
  // `message_id` are the ids from the campaign config.
  announcement_bar_click: {
    phase: string;
    message_id: string;
  };
  contact_form_submitted: {
    reason: string;
    source: string;
  };
  festival_droplist_signup: {
    source: string;
  };
  rebate_page_viewed: {
    source: string;
  };
  rebate_form_started: Record<string, never>;
  // Never names, email or the post link (personal data stays in HubSpot).
  rebate_form_submitted: {
    order_number: string;
    platform: string;
    source: string;
  };
  rebate_submit_error: {
    reason: string;
    source: string;
  };
  device_activated: {
    activation_source: "packaging_qr" | "insert_qr" | "direct";
    is_first_activation: boolean;
  };
};

/** Every surface that can add Silver to the cart. */
export type AddSource = "homepage_buy" | "pdp" | "home_strip" | "pdp_sticky";

/** Buy-path CTAs, tracked on click so homepage -> PDP reach is measurable. */
export type CtaId =
  | "hero_get_yours"
  | "hero_holiday_shop_now"
  | "hero_see_motion"
  | "hero_spec_pill"
  | "home_strip_details"
  | "nav_shop";

export type PayloadFor<E extends keyof FunnelEvents> = FunnelEvents[E];

// Locked event name constants — components reference EVENTS.x, never raw strings
export const EVENTS = {
  hydration_failed: "hydration_failed",
  homepage_engaged: "homepage_engaged",
  product_viewed: "product_viewed",
  pdp_modes_viewed: "pdp_modes_viewed",
  product_offer_selected: "product_offer_selected",
  cta_clicked: "cta_clicked",
  cart_add_failed: "cart_add_failed",
  cart_add_to_cart: "cart_add_to_cart",
  buy_now_clicked: "buy_now_clicked",
  checkout_started: "checkout_started",
  cart_remove_item: "cart_remove_item",
  promo_code_captured: "promo_code_captured",
  price_floor_violation: "price_floor_violation",
  announcement_bar_click: "announcement_bar_click",
  contact_form_submitted: "contact_form_submitted",
  festival_droplist_signup: "festival_droplist_signup",
  device_activated: "device_activated",
  rebate_page_viewed: "rebate_page_viewed",
  rebate_form_started: "rebate_form_started",
  rebate_form_submitted: "rebate_form_submitted",
  rebate_submit_error: "rebate_submit_error",
} as const satisfies Record<keyof FunnelEvents, string>;

// ---------------------------------------------------------------------------
// track() — the single capture path
// A wrong or missing payload property is a compile error.
// Queued until PostHog has initialized: it now starts after the first paint,
// so a click in the first second or so would otherwise be lost.
// ---------------------------------------------------------------------------

export function track<E extends keyof FunnelEvents>(
  event: E,
  properties: PayloadFor<E>
): void {
  if (typeof window === "undefined") return;
  whenPosthogReady((ph) => ph.capture(event, properties as Record<string, unknown>));
}

// ---------------------------------------------------------------------------
// trackWhenReady() — kept for existing call sites. track() queues the same
// way now, so the two are identical.
// ---------------------------------------------------------------------------

export function trackWhenReady<E extends keyof FunnelEvents>(
  event: E,
  properties: PayloadFor<E>
): void {
  track(event, properties);
}
