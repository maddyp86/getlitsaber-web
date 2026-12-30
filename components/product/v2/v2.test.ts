import { describe, expect, it } from "vitest";
import { V2_ACCORDION_ITEMS, V2_COMPARISON_ROWS, V2_GALLERY } from "./content";
import { COMPARISON } from "../productdisplay.content";
import { CAPACITY, COLOR_COUNT } from "@/lib/productSpecs";

describe("product page prototype", () => {
  it("has a short gallery led by the handheld photo, with all 4 clips", () => {
    expect(V2_GALLERY.length).toBeGreaterThanOrEqual(8);
    expect(V2_GALLERY.length).toBeLessThanOrEqual(10);
    expect(V2_GALLERY[0].src).toContain("litsaber-multi-handheld");
    expect(V2_GALLERY.filter((i) => i.type === "video")).toHaveLength(4);
  });

  it("feeds the comparison table from lib/productSpecs", () => {
    expect(V2_COMPARISON_ROWS.map((r) => r.label)).toEqual(COMPARISON.rows.map((r) => r.label));
    expect(V2_COMPARISON_ROWS.find((r) => r.label === "Battery")?.litsaber).toBe(CAPACITY);
    expect(V2_COMPARISON_ROWS.find((r) => r.label === "Selectable colors")?.litsaber).toBe(String(COLOR_COUNT));
  });

  it("keeps the full specs and the policy panels", () => {
    expect(V2_ACCORDION_ITEMS.map((i) => i.id)).toEqual(["specs", "returns", "shipping", "warranty"]);
    expect(JSON.stringify(V2_ACCORDION_ITEMS)).toContain("18+ only. Not for use with nicotine or e-liquid");
  });
});
