import { describe, expect, it } from "vitest";
import { singlesForTwoPackLines, touchesPackPool, twoPackStockFor } from "./packSync";

describe("2-Pack inventory rules", () => {
  it("takes two Singles per 2-Pack sold and none for Singles", () => {
    expect(singlesForTwoPackLines([{ sku: "LTS-OG-SLV-2", quantity: 1 }])).toBe(2);
    expect(singlesForTwoPackLines([{ sku: "LTS-OG-SLV-2", quantity: 2 }, { sku: "LTS-OG-SLV", quantity: 3 }])).toBe(4);
    expect(singlesForTwoPackLines([{ sku: "LTS-OG-SLV", quantity: 2 }])).toBe(0);
  });

  it("ignores lines that are not Litsaber packs", () => {
    expect(touchesPackPool([{ sku: "GIFT-CARD", quantity: 1 }, { sku: null, quantity: 1 }])).toBe(false);
    expect(touchesPackPool([{ sku: "LTS-OG-SLV", quantity: 1 }])).toBe(true);
  });

  it("sets the 2-Pack to half the Singles, rounded down, never negative", () => {
    expect(twoPackStockFor(2825)).toBe(1412);
    expect(twoPackStockFor(1)).toBe(0);
    expect(twoPackStockFor(-3)).toBe(0);
  });
});
