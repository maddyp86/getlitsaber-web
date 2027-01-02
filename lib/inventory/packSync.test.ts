import { beforeEach, describe, expect, it, vi } from "vitest";

const adminFetch = vi.hoisted(() => vi.fn());
vi.mock("@/lib/shopify/admin", () => ({ adminConfigured: () => true, adminFetch }));

import {
  singlesForTwoPackLines,
  syncPackInventoryForOrder,
  syncPackInventoryForRestock,
  touchesPackPool,
  twoPackStockFor,
} from "./packSync";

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

describe("order and refund sync", () => {
  interface Change {
    delta: number;
    changeFromQuantity?: number | null;
  }
  let stock: { single: number; twoPack: number };
  let adjustKeys: string[];

  // A small stand-in for Shopify that enforces the rule the live API does:
  // changeFromQuantity must be present, and null opts out of the compare.
  beforeEach(() => {
    adjustKeys = [];
    adminFetch.mockReset();
    adminFetch.mockImplementation(async (query: string, variables: { key: string; input: { changes: Change[]; quantities: Array<{ quantity: number; changeFromQuantity: number }> } }) => {
      const node = (sku: string, id: string, quantity: number) => ({
        sku,
        inventoryItem: {
          id,
          inventoryLevels: { nodes: [{ location: { id: "hq" }, quantities: [{ name: "available", quantity }] }] },
        },
      });
      if (query.includes("query PackInventory")) {
        return { productVariants: { nodes: [node("LTS-OG-SLV", "single", stock.single), node("LTS-OG-SLV-2", "pack", stock.twoPack)] } };
      }
      if (query.includes("inventoryAdjustQuantities")) {
        const [change] = variables.input.changes;
        if (change.changeFromQuantity === undefined) {
          throw new Error("InventoryChangeInput must include the following argument: changeFromQuantity.");
        }
        adjustKeys.push(variables.key);
        stock.single += change.delta;
        return { inventoryAdjustQuantities: { userErrors: [] } };
      }
      const [set] = variables.input.quantities;
      expect(set.changeFromQuantity).toBe(stock.twoPack);
      stock.twoPack = set.quantity;
      return { inventorySetQuantities: { userErrors: [] } };
    });
  });

  it("takes two Singles for a 2-Pack order", async () => {
    stock = { single: 2825, twoPack: 1411 }; // Shopify already took the 2-Pack
    const result = await syncPackInventoryForOrder("1", [{ sku: "LTS-OG-SLV-2", quantity: 1 }]);
    expect(stock).toEqual({ single: 2823, twoPack: 1411 });
    expect(result.singlesAdjusted).toBe(-2);
    expect(adjustKeys).toEqual(["order-1-twopack-singles"]);
  });

  it("lowers the 2-Pack after a Single order without touching the Singles", async () => {
    stock = { single: 2823, twoPack: 1412 }; // Shopify already took two Singles
    await syncPackInventoryForOrder("2", [{ sku: "LTS-OG-SLV", quantity: 2 }]);
    expect(stock).toEqual({ single: 2823, twoPack: 1411 });
    expect(adjustKeys).toEqual([]);
  });

  it("gives two Singles back when a 2-Pack is restocked", async () => {
    stock = { single: 2823, twoPack: 1412 }; // Shopify already restocked the 2-Pack
    await syncPackInventoryForRestock("9", [{ sku: "LTS-OG-SLV-2", quantity: 1 }]);
    expect(stock).toEqual({ single: 2825, twoPack: 1412 });
    expect(adjustKeys).toEqual(["refund-9-twopack-singles"]);
  });
});
