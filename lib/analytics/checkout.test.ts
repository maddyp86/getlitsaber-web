import { afterEach, describe, expect, it, vi } from "vitest";

const track = vi.fn();
vi.mock("./events", () => ({ track: (...a: unknown[]) => track(...a), EVENTS: { checkout_started: "checkout_started" } }));

import { trackCheckoutHandoff } from "./checkout";

describe("checkout handoff", () => {
  it("records the route, offer, units and estimated shipping for each route", () => {
    const single = { variantId: "v1", sku: "LTS-OG-SLV" };
    const twoPack = { variantId: "v2", sku: "LTS-OG-SLV-2" };
    trackCheckoutHandoff("buy_now", 39.99, [{ ...single, quantity: 1 }]);
    trackCheckoutHandoff("drawer", 69.99, [{ ...twoPack, quantity: 1 }]);
    trackCheckoutHandoff("cart_page", 109.98, [{ ...single, quantity: 1 }, { ...twoPack, quantity: 1 }]);
    expect(track.mock.calls.map((c) => c[1])).toEqual([
      { route: "buy_now", source: "buy_now", offer_selected: "single", item_count: 1, skus: ["LTS-OG-SLV"], cart_value: 39.99, shipping_amount: 6.99, has_promo_code: false },
      { route: "cart", source: "drawer", offer_selected: "two_pack", item_count: 2, skus: ["LTS-OG-SLV-2"], cart_value: 69.99, shipping_amount: 0, has_promo_code: false },
      { route: "cart", source: "cart_page", offer_selected: "custom_qty", item_count: 3, skus: ["LTS-OG-SLV", "LTS-OG-SLV-2"], cart_value: 109.98, shipping_amount: 0, has_promo_code: false },
    ]);
  });
});

describe("Meta InitiateCheckout", () => {
  afterEach(() => {
    delete window.fbq;
  });

  it("goes out with the handoff, carrying the lines handed off", () => {
    const fbq = vi.fn();
    window.fbq = fbq;
    trackCheckoutHandoff("drawer", 79.98, [{ variantId: "gid://shopify/ProductVariant/45098118316239", sku: "LTS-OG-SLV", quantity: 2 }]);
    expect(fbq).toHaveBeenCalledTimes(1);
    const [command, event, params, options] = fbq.mock.calls[0];
    expect(command).toBe("track");
    expect(event).toBe("InitiateCheckout");
    expect(params).toEqual({
      content_ids: ["45098118316239"],
      content_type: "product",
      contents: [{ id: "45098118316239", quantity: 2 }],
      num_items: 2,
      value: 79.98,
      currency: "USD",
      skus: ["LTS-OG-SLV"],
    });
    expect(options.eventID).toMatch(/^[0-9a-f-]{36}$/);
  });
});
