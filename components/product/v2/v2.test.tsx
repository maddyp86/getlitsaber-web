import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import GalleryV2 from "./GalleryV2";
import TechSpecs from "./TechSpecs";
import { ACTION_VIDEOS, LIFESTYLE, POLICY_ITEMS, V2_COMPARISON_ROWS, V2_DESCRIPTION, V2_GALLERY } from "./content";
import { COMPARISON } from "../productdisplay.content";
import { CAPACITY, COLOR_COUNT } from "@/lib/productSpecs";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
  Element.prototype.scrollTo = vi.fn() as unknown as typeof Element.prototype.scrollTo;
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const openZoom = () => fireEvent.click(screen.getByRole("button", { name: `Zoom image: ${V2_GALLERY[0].alt}` }));
const swipe = (dx: number, dy: number) => {
  const frame = screen.getByTestId("zoom-frame");
  const at = (x: number, y: number) => ({ pointerId: 1, isPrimary: true, pointerType: "touch", clientX: x, clientY: y });
  fireEvent(frame, pointer("pointerdown", at(100, 100)));
  fireEvent(frame, pointer("pointermove", at(100 + dx, 100 + dy)));
  fireEvent(frame, pointer("pointerup", at(100 + dx, 100 + dy)));
};
// jsdom has no PointerEvent.
const pointer = (type: string, init: Record<string, unknown>) =>
  Object.defineProperties(
    new Event(type, { bubbles: true }),
    Object.fromEntries(Object.entries(init).map(([k, value]) => [k, { value }]))
  );

describe("product page prototype", () => {
  it("has 27 gallery images and 7 lifestyle photos, and no TODO in any alt text", () => {
    expect(V2_GALLERY).toHaveLength(27);
    expect(LIFESTYLE).toHaveLength(7);
    [...V2_GALLERY, ...LIFESTYLE].forEach((photo) => expect(photo.alt).not.toMatch(/TODO/));
  });

  it("mounts only the first two slides until the shopper moves", () => {
    render(<GalleryV2 />);
    const loaded = () => screen.getByTestId("gallery-track").querySelectorAll("img").length;
    expect(loaded()).toBe(2);
    fireEvent.click(screen.getByRole("button", { name: "Next image" }));
    expect(loaded()).toBe(3);
    expect(screen.getByText("Image 2 of 27")).toBeTruthy();
  });

  it("closes the zoom view by click, Escape and swipe down", () => {
    render(<GalleryV2 />);
    openZoom();
    fireEvent.click(screen.getByTestId("zoom-frame"));
    expect(screen.queryByRole("dialog")).toBeNull();
    openZoom();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    openZoom();
    swipe(5, 120);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body.classList.contains("scroll-locked")).toBe(false);
  });

  it("changes image on a sideways swipe, and stays open", () => {
    render(<GalleryV2 />);
    openZoom();
    swipe(-120, 5);
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe(`Zoomed image: ${V2_GALLERY[1].alt}`);
  });

  it("keeps the four gallery videos, the comparison table and the policy panels", () => {
    expect(ACTION_VIDEOS).toHaveLength(4);
    expect(V2_COMPARISON_ROWS.map((r) => r.label)).toEqual(COMPARISON.rows.map((r) => r.label));
    expect(V2_COMPARISON_ROWS.find((r) => r.label === "Battery")?.litsaber).toBe(CAPACITY);
    expect(V2_COMPARISON_ROWS.find((r) => r.label === "Selectable colors")?.litsaber).toBe(String(COLOR_COUNT));
    expect(POLICY_ITEMS.map((i) => i.id)).toEqual(["returns", "shipping", "warranty"]);
  });

  it("renders the specs collapsed with real headings, the age notice and no charge time", () => {
    const { container } = render(<TechSpecs />);
    expect(container.querySelector("details")?.open).toBe(false);
    expect(Array.from(container.querySelectorAll("h3"), (h) => h.textContent)).toEqual([
      "Controls",
      "Voltage",
      "Charge level by color",
      "Cartridge fit",
      "Body",
      "Lighting",
      "Safety",
      "In the box",
    ]);
    expect(container.textContent).toContain("18+ only. Not for use with nicotine or e-liquid");
    expect(container.textContent + V2_DESCRIPTION).not.toMatch(/minutes|hours/i);
  });
});
