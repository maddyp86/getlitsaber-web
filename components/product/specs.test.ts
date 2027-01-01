import { describe, expect, it } from "vitest";
import { SPEC_PILLS } from "./specs.content";
import { SPEC_PILLS as HERO_SPEC_PILLS } from "@/components/home/hero.content";
import { ACCORDION_ITEMS } from "./accordion.content";
import {
  COMPARISON,
  DESCRIPTION_BODY,
  DESCRIPTION_HEADING,
  GALLERY_IMAGES,
  PRODUCT_SUBTITLE,
} from "./productdisplay.content";

describe("spec pills", () => {
  it("are exactly the six locked pills, in order", () => {
    expect([...SPEC_PILLS]).toEqual([
      "41 ADDRESSABLE LEDS",
      "10 SELECTABLE COLORS",
      "3 INTERACTIVE MODES",
      "800 MAH BATTERY",
      "ALUMINUM + BRASS BUILD",
      "WARRANTY INCLUDED",
    ]);
  });

  it("are what the hero shows", () => {
    expect(HERO_SPEC_PILLS).toBe(SPEC_PILLS);
  });

  it("leave USB-C and thread fit to the Specifications, which still list them", () => {
    const pills = SPEC_PILLS.join(" ").toLowerCase();
    expect(pills).not.toContain("usb-c");
    expect(pills).not.toContain("510");

    const specs = JSON.stringify(ACCORDION_ITEMS.find((i) => i.id === "specs"));
    expect(specs).toContain("USB-C");
    expect(specs).toMatch(/standard thread/i);
  });
});

describe("product page copy", () => {
  it('never says "510" (asset file names aside)', () => {
    const copy = JSON.stringify([
      PRODUCT_SUBTITLE,
      DESCRIPTION_HEADING,
      DESCRIPTION_BODY,
      COMPARISON,
      ACCORDION_ITEMS,
      GALLERY_IMAGES.map((img) => img.alt),
    ]);
    expect(copy).not.toMatch(/\b510\b/);
  });
});
