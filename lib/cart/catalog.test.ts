import { describe, expect, it } from "vitest";
import {
  PACKS,
  SINGLE_SKU,
  TWO_PACK_SKU,
  guardPackPrice,
  packForSku,
  resolvePackOffers,
  unitsForSku,
  type CatalogVariant,
} from "./catalog";

const single: CatalogVariant = { id: "gid://shopify/ProductVariant/1", sku: SINGLE_SKU, availableForSale: true, price: { amount: "39.99" } };
const twoPack: CatalogVariant = { id: "gid://shopify/ProductVariant/2", sku: TWO_PACK_SKU, availableForSale: true, price: { amount: "69.99" } };

describe("packs", () => {
  it("defines the Single and the 2-Pack with the reference price at units x $39.99", () => {
    expect(PACKS.single).toMatchObject({ sku: "LTS-OG-SLV", units: 1, price: 39.99, msrp: 39.99 });
    expect(PACKS.two_pack).toMatchObject({ sku: "LTS-OG-SLV-2", units: 2, price: 69.99, msrp: 79.98 });
  });

  it("looks packs up by SKU", () => {
    expect(packForSku(TWO_PACK_SKU)?.id).toBe("two_pack");
    expect(packForSku(null)).toBeNull();
    expect(unitsForSku(TWO_PACK_SKU)).toBe(2);
    expect(unitsForSku("UNKNOWN")).toBe(1);
  });

  it("never lets a live price undercut a pack", () => {
    expect(guardPackPrice(59.99, PACKS.two_pack)).toBe(69.99);
    expect(guardPackPrice(74.99, PACKS.two_pack)).toBe(74.99);
    expect(guardPackPrice(Number.NaN, PACKS.single)).toBe(39.99);
    expect(guardPackPrice(null, PACKS.single)).toBe(39.99);
  });
});

describe("resolvePackOffers", () => {
  it("maps each pack to its own variant, one per line", () => {
    const [s, t] = resolvePackOffers([single, twoPack]);
    expect(s).toMatchObject({ id: "single", variantId: single.id, sku: SINGLE_SKU, lineQty: 1, units: 1, price: 39.99, available: true });
    expect(t).toMatchObject({ id: "two_pack", variantId: twoPack.id, sku: TWO_PACK_SKU, lineQty: 1, units: 2, price: 69.99, msrp: 79.98, available: true });
  });

  it("falls back to two Singles on one line before the 2-Pack variant exists", () => {
    const [, t] = resolvePackOffers([single]);
    expect(t).toMatchObject({ id: "two_pack", variantId: single.id, sku: SINGLE_SKU, lineQty: 2, units: 2, price: 79.98, msrp: 79.98 });
  });

  it("carries each variant's own availability", () => {
    const [s, t] = resolvePackOffers([single, { ...twoPack, availableForSale: false }]);
    expect(s.available).toBe(true);
    expect(t.available).toBe(false);
  });

  it("treats a missing Single as sold out once Shopify is configured, buyable in local dev", () => {
    expect(resolvePackOffers([])[0].available).toBe(false);
    expect(resolvePackOffers([], { shopifyConfigured: false })[0].available).toBe(true);
  });
});
