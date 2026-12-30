import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import ProductGallery from "./ProductGallery";
import { GALLERY_IMAGES } from "./productdisplay.content";

afterEach(cleanup);

const PHOTOS = GALLERY_IMAGES.filter((i) => i.type !== "video");
const VIDEOS = GALLERY_IMAGES.filter((i) => i.type === "video");
const thumbs = () => Array.from(document.querySelectorAll<HTMLElement>("[data-thumb]"));

describe("product gallery", () => {
  it("opens on the photos, and the last tile swaps to the videos and back", () => {
    render(<ProductGallery />);
    expect(thumbs()).toHaveLength(PHOTOS.length);
    fireEvent.click(thumbs()[2]);
    fireEvent.click(screen.getByRole("button", { name: `Show ${VIDEOS.length} videos` }));
    expect(thumbs()).toHaveLength(VIDEOS.length);
    fireEvent.click(screen.getByRole("button", { name: `Show ${PHOTOS.length} photos` }));
    expect(thumbs()).toHaveLength(PHOTOS.length);
    // Back on the photo the shopper left.
    expect(thumbs()[2].getAttribute("aria-current")).toBe("true");
  });

  it("opening or selecting a video never plays it; the play button does", () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    render(<ProductGallery />);
    fireEvent.click(screen.getByRole("button", { name: `Show ${VIDEOS.length} videos` }));
    fireEvent.click(thumbs()[1]);
    expect(play).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: `Play video: ${VIDEOS[1].alt}` }));
    expect(play).toHaveBeenCalledTimes(1);
    play.mockRestore();
  });
});
