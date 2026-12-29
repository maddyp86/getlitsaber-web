import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/lib/analytics/events", () => ({ track: vi.fn(), EVENTS: new Proxy({}, { get: (_t, key) => key }) }));

import GalleryV2 from "./GalleryV2";
import { V2_ACCORDION_ITEMS, V2_COMPARISON_ROWS, V2_GALLERY, V2_PHOTOS, V2_VIDEOS } from "./content";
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

  it("opens on the photos, and the last tile swaps to the videos and back", () => {
    render(<GalleryV2 />);
    expect(thumbs()).toHaveLength(V2_PHOTOS.length);
    fireEvent.click(thumbs()[2]);
    fireEvent.click(screen.getByRole("button", { name: `Show ${V2_VIDEOS.length} videos` }));
    expect(thumbs()).toHaveLength(V2_VIDEOS.length);
    fireEvent.click(screen.getByRole("button", { name: `Show ${V2_PHOTOS.length} photos` }));
    expect(thumbs()).toHaveLength(V2_PHOTOS.length);
    // Back on the photo the shopper left.
    expect(thumbs()[2].getAttribute("aria-current")).toBe("true");
  });

  it("opening or selecting a video never plays it; the play button does", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<GalleryV2 />);
    fireEvent.click(screen.getByRole("button", { name: `Show ${V2_VIDEOS.length} videos` }));
    fireEvent.click(thumbs()[1]);
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: `Play video: ${V2_VIDEOS[1].alt}` }));
    expect(play).toHaveBeenCalledTimes(1);
    play.mockRestore();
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
