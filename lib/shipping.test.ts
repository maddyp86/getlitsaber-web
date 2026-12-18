import { describe, expect, it } from "vitest";
import {
  STANDARD_SHIPPING,
  REMOTE_SHIPPING,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_ATTRIBUTE_VALUE,
  amountToFreeShipping,
  getDisplayShipping,
  formatDisplayShipping,
  qualifiesForFreeShipping,
  shippingAttributeValue,
} from "./shipping";
import { HOLIDAY_2026 } from "@/lib/campaign/holiday2026";

describe("shipping rules (ADR-013)", () => {
  it("charges $6.99 under $50, $12.99 shown for HI, AK and territories", () => {
    expect(STANDARD_SHIPPING).toBe(6.99);
    expect(REMOTE_SHIPPING).toBe(12.99);
    expect(FREE_SHIPPING_THRESHOLD).toBe(50);
    expect(getDisplayShipping(39.99, null)).toBe(6.99);
    expect(formatDisplayShipping(getDisplayShipping(39.99, null))).toBe("$6.99");
  });

  it.each([50, 69.99, 79.98, 199.95])("ships a $%s order free", (subtotal) => {
    expect(getDisplayShipping(subtotal, null)).toBe(0);
    expect(formatDisplayShipping(getDisplayShipping(subtotal, null))).toBe("FREE");
  });

  it("decides the threshold in cents", () => {
    expect(qualifiesForFreeShipping(49.99)).toBe(false);
    expect(qualifiesForFreeShipping(49.999999)).toBe(true);
    expect(qualifiesForFreeShipping(50)).toBe(true);
  });

  it("says how much is left to free shipping", () => {
    expect(amountToFreeShipping(39.99)).toBe(10.01);
    expect(amountToFreeShipping(69.99)).toBe(0);
  });

  it("defers to checkout with nothing to price", () => {
    expect(getDisplayShipping(undefined, null)).toBeNull();
    expect(getDisplayShipping(0, null)).toBeNull();
    expect(formatDisplayShipping(null)).toBe("Calculated at checkout");
  });

  it("stamps carts 'threshold', which the delivery Function leaves alone", () => {
    expect(SHIPPING_ATTRIBUTE_VALUE).toBe("threshold");
    expect(shippingAttributeValue(null)).toBe("threshold");
    // "surcharge" made the Function charge a lone 2-Pack (one line unit).
    expect(shippingAttributeValue(null)).not.toBe("surcharge");
  });
});

describe("shipping during a free-shipping campaign", () => {
  it.each([39.99, 69.99])("ships a $%s order free", (subtotal) => {
    expect(getDisplayShipping(subtotal, HOLIDAY_2026)).toBe(0);
  });

  it("stamps the campaign's own value", () => {
    expect(shippingAttributeValue(HOLIDAY_2026)).toBe("holiday-free");
  });
});
