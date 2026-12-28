import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/lib/analytics/events", () => ({ track: vi.fn(), EVENTS: new Proxy({}, { get: (_t, key) => key }) }));

import GalleryV2 from "./GalleryV2";
import { V2_ACCORDION_ITEMS, V2_COMPARISON_ROWS, V2_GALLERY, V2_PILLS } from "./content";
import { COMPARISON } from "../productdisplay.content";
import { CAPACITY, COLOR_COUNT } from "@/lib/productSpecs";

afterEach(cleanup);

const thumbs = () => Array.from(document.querySelectorAll<HTMLElement>("[data-thumb]"));

describe("product page prototype", () => {
  it("has a short gallery led by the handheld photo, with all 4 clips", () => {
    expect(V2_GALLERY.length).toBeGreaterThanOrEqual(8);
    expect(V2_GALLERY.length).toBeLessThanOrEqual(10);
    expect(V2_GALLERY[0].src).toContain("litsaber-multi-handheld");
    expect(V2_GALLERY.filter((i) => i.type === "video")).toHaveLength(4);
  });

  it("filters the rail, starting on everything", () => {
    render(<GalleryV2 />);
    expect(thumbs()).toHaveLength(V2_GALLERY.length);
    fireEvent.click(screen.getByRole("button", { name: "Videos" }));
    expect(thumbs()).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Photos" }));
    expect(thumbs()).toHaveLength(V2_GALLERY.length - 4);
  });

  it("selecting a video never plays it; the play button does", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<GalleryV2 />);
    fireEvent.click(screen.getByRole("button", { name: "Show video: Litsaber light show" }));
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Play video: Litsaber light show" }));
    expect(play).toHaveBeenCalledTimes(1);
    play.mockRestore();
  });

  it("feeds the shared pills and comparison table from lib/productSpecs", () => {
    expect(V2_PILLS).toContain(`${COLOR_COUNT} SELECTABLE COLORS`);
    expect(V2_PILLS).toContain(`${CAPACITY.toUpperCase()} BATTERY`);
    expect(V2_COMPARISON_ROWS.map((r) => r.label)).toEqual(COMPARISON.rows.map((r) => r.label));
    expect(V2_COMPARISON_ROWS.find((r) => r.label === "Battery")?.litsaber).toBe(CAPACITY);
  });

  it("keeps the policy panels, and the specs panel the pills open", () => {
    expect(V2_ACCORDION_ITEMS.map((i) => i.id)).toEqual(["specs", "returns", "shipping", "warranty"]);
    expect(JSON.stringify(V2_ACCORDION_ITEMS)).toContain("18+ only. Not for use with nicotine or e-liquid");
  });
});
