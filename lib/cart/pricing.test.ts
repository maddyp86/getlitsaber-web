import { describe, expect, it } from "vitest";
import {
  MAX_QTY,
  BASE_UNIT_PRICE,
  MSRP_UNIT_PRICE,
  clampQty,
  maxPacksPerLine,
  getLinePrice,
  isBelowFloor,
  clampTotalToFloor,
  formatPrice,
  formatAmountShort,
} from "./pricing";
import { SINGLE_SKU, TWO_PACK_SKU } from "./catalog";

describe("pack prices (ADR-013)", () => {
  it("prices a Single at $39.99, the reference price being the same", () => {
    expect(BASE_UNIT_PRICE).toBe(39.99);
    expect(MSRP_UNIT_PRICE).toBe(39.99);
  });

  it("has no quantity discount: N of a pack cost N x its price", () => {
    expect(getLinePrice(1)).toBe(39.99);
    expect(getLinePrice(2)).toBe(79.98);
    expect(getLinePrice(5)).toBe(199.95);
    expect(getLinePrice(1, 69.99)).toBe(69.99);
    expect(getLinePrice(2, 69.99)).toBe(139.98);
  });
});

describe("cart caps", () => {
  it("clamps out-of-range quantities into 1..MAX_QTY", () => {
    expect(MAX_QTY).toBe(5);
    expect(clampQty(0)).toBe(1);
    expect(clampQty(-3)).toBe(1);
    expect(clampQty(9)).toBe(5);
    expect(clampQty(Number.NaN)).toBe(1);
    expect(clampQty(3, 2)).toBe(2);
  });

  it("caps a line at 5 physical units: 5 Singles or 2 x 2-Pack", () => {
    expect(maxPacksPerLine(1)).toBe(5);
    expect(maxPacksPerLine(2)).toBe(2);
    expect(maxPacksPerLine(0)).toBe(5);
  });
});

describe("price floor, per pack", () => {
  it.each([0, 9.99, 29.99, 35, 39.98])("flags and clamps a Single line at $%s", (live) => {
    expect(isBelowFloor(live, 1, SINGLE_SKU)).toBe(true);
    expect(clampTotalToFloor(live, 1, SINGLE_SKU)).toBe(39.99);
  });

  it("passes a Single at or above the floor through unchanged", () => {
    expect(isBelowFloor(39.99, 1, SINGLE_SKU)).toBe(false);
    expect(clampTotalToFloor(79.98, 2, SINGLE_SKU)).toBe(79.98);
  });

  it("holds the 2-Pack to $69.99 a pack, not 2 x $39.99", () => {
    expect(isBelowFloor(69.99, 1, TWO_PACK_SKU)).toBe(false);
    expect(isBelowFloor(59.99, 1, TWO_PACK_SKU)).toBe(true);
    expect(clampTotalToFloor(59.99, 1, TWO_PACK_SKU)).toBe(69.99);
    expect(clampTotalToFloor(129.98, 2, TWO_PACK_SKU)).toBe(139.98);
  });

  it("is not tripped by float noise", () => {
    expect(isBelowFloor(79.97999999, 2, SINGLE_SKU)).toBe(false);
  });

  it("treats an unknown SKU like a Single", () => {
    expect(clampTotalToFloor(20, 1, "SOMETHING-ELSE")).toBe(39.99);
  });

  it("never flags an empty line", () => {
    expect(isBelowFloor(0, 0, SINGLE_SKU)).toBe(false);
  });
});

describe("formatting", () => {
  it("formats dollars", () => {
    expect(formatPrice(39.99)).toBe("$39.99");
    expect(formatPrice(70)).toBe("$70.00");
    expect(formatAmountShort(35)).toBe("$35");
    expect(formatAmountShort(9.99)).toBe("$9.99");
  });
});
