import { describe, expect, it } from "vitest";
import { fallbackOffers, offerForLines, quoteOffer, showsMsrpAnchor, skusForLines, unitsForLines } from "./offers";
import { SINGLE_SKU, TWO_PACK_SKU } from "./catalog";
import { HOLIDAY_2026 } from "@/lib/campaign/holiday2026";

const [SINGLE, TWO_PACK] = fallbackOffers();

describe("offerForLines", () => {
  it("names one Single and one 2-Pack", () => {
    expect(offerForLines([{ sku: SINGLE_SKU, quantity: 1 }])).toBe("single");
    expect(offerForLines([{ sku: TWO_PACK_SKU, quantity: 1 }])).toBe("two_pack");
  });

  it("calls two Singles custom_qty, not two_pack", () => {
    expect(offerForLines([{ sku: SINGLE_SKU, quantity: 2 }])).toBe("custom_qty");
  });

  it("calls mixes, multiples and empty carts custom_qty", () => {
    expect(offerForLines([{ sku: TWO_PACK_SKU, quantity: 2 }])).toBe("custom_qty");
    expect(
      offerForLines([
        { sku: SINGLE_SKU, quantity: 1 },
        { sku: TWO_PACK_SKU, quantity: 1 },
      ])
    ).toBe("custom_qty");
    expect(offerForLines([])).toBe("custom_qty");
  });

  it("ignores zero-quantity lines", () => {
    expect(
      offerForLines([
        { sku: TWO_PACK_SKU, quantity: 1 },
        { sku: SINGLE_SKU, quantity: 0 },
      ])
    ).toBe("two_pack");
  });
});

describe("unitsForLines and skusForLines", () => {
  it("counts a 2-Pack as two units", () => {
    expect(
      unitsForLines([
        { sku: SINGLE_SKU, quantity: 1 },
        { sku: TWO_PACK_SKU, quantity: 2 },
      ])
    ).toBe(5);
  });

  it("lists distinct SKUs in order", () => {
    expect(
      skusForLines([
        { sku: TWO_PACK_SKU, quantity: 1 },
        { sku: SINGLE_SKU, quantity: 1 },
        { sku: TWO_PACK_SKU, quantity: 1 },
      ])
    ).toEqual([TWO_PACK_SKU, SINGLE_SKU]);
  });
});

describe("quoteOffer", () => {
  it("quotes the Single at $39.99 with no reference price above it, plus $6.99 shipping", () => {
    expect(quoteOffer(SINGLE, null)).toEqual({ id: "single", price: 39.99, msrp: 39.99, shipping: 6.99 });
  });

  it("quotes the 2-Pack at $69.99 against $79.98 as Singles, shipping free", () => {
    expect(quoteOffer(TWO_PACK, null)).toEqual({ id: "two_pack", price: 69.99, msrp: 79.98, shipping: 0 });
  });

  it("shows the struck reference price only when it is above the price", () => {
    expect(showsMsrpAnchor(quoteOffer(TWO_PACK, null))).toBe(true);
    expect(showsMsrpAnchor(quoteOffer(SINGLE, null))).toBe(false);
  });

  it("ships a Single free while a free-shipping campaign is on, at the same price", () => {
    expect(quoteOffer(SINGLE, HOLIDAY_2026)).toEqual({ id: "single", price: 39.99, msrp: 39.99, shipping: 0 });
    expect(quoteOffer(TWO_PACK, HOLIDAY_2026).price).toBe(69.99);
  });
});
