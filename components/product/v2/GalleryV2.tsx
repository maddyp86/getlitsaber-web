"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import ZoomView from "./ZoomView";
import { V2_GALLERY } from "./content";

/** Shared with the zoom view, which shows this size while the large one loads. */
export const SLIDE_SIZES = "(min-width: 1280px) 603px, (min-width: 1024px) 525px, 100vw";

const LAST = V2_GALLERY.length - 1;

const ARROW_CLASS =
  "absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 disabled:cursor-default disabled:opacity-30 lg:flex";

/**
 * Gallery cards in one scroll-snap track: a full-width swipe with dots below
 * lg, arrows and a thumbnail strip from lg. Every slide keeps its square
 * whether or not its image is mounted, so nothing shifts. Only the images
 * around the current one are mounted: 27 decoded 2000px photos at once is
 * what used to crash mobile Safari on the live gallery.
 */
export default function GalleryV2() {
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  // Phones show dots, so they never build the 27 thumbnail images.
  const [showThumbs, setShowThumbs] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  // While an arrow or thumbnail scrolls the track, the slides it passes are not selections.
  const jumping = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(settle.current), []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setShowThumbs(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const go = useCallback(
    (index: number) => {
      const track = trackRef.current;
      const i = Math.min(LAST, Math.max(0, index));
      if (!track || i === active) return;
      const smooth = Math.abs(i - active) === 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      jumping.current = true;
      setActive(i);
      track.scrollTo({ left: i * track.clientWidth, behavior: smooth ? "smooth" : "instant" });
    },
    [active]
  );

  function onScroll() {
    const track = trackRef.current;
    if (!track) return;
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      jumping.current = false;
    }, 120);
    if (!jumping.current) setActive(Math.min(LAST, Math.max(0, Math.round(track.scrollLeft / track.clientWidth))));
  }

  // Keep the current thumbnail in view without moving the page.
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    strip.scrollTo({ left: thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2, behavior: "smooth" });
  }, [active]);

  const closeZoom = useCallback(() => setZoomed(false), []);

  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Product images"
      className="flex w-[calc(100%+2*clamp(20px,6vw,90px))] -ml-[clamp(20px,6vw,90px)] flex-col gap-3 lg:ml-0 lg:w-full"
    >
      <div className="relative">
        <div
          ref={trackRef}
          data-testid="gallery-track"
          onScroll={onScroll}
          onPointerDown={() => {
            jumping.current = false;
          }}
          className="no-scrollbar flex aspect-square w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain bg-surface-card-deep lg:rounded-card"
        >
          {V2_GALLERY.map((photo, i) => (
            <button
              key={photo.src}
              type="button"
              tabIndex={i === active ? 0 : -1}
              aria-hidden={i !== active}
              aria-label={`Zoom image: ${photo.alt}`}
              onClick={() => setZoomed(true)}
              className="relative aspect-square w-full shrink-0 cursor-zoom-in snap-center snap-always"
            >
              {i >= active - 2 && i <= active + 1 && (
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes={SLIDE_SIZES}
                  priority={i === 0}
                  loading={i === 0 ? undefined : "eager"}
                  className="object-cover"
                />
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(active - 1)}
          disabled={active === 0}
          aria-label="Previous image"
          className={`${ARROW_CLASS} left-3`}
        >
          <Chevron points="15 18 9 12 15 6" />
        </button>
        <button
          type="button"
          onClick={() => go(active + 1)}
          disabled={active === LAST}
          aria-label="Next image"
          className={`${ARROW_CLASS} right-3`}
        >
          <Chevron points="9 18 15 12 9 6" />
        </button>
      </div>

      <p className="sr-only" aria-live="polite">
        Image {active + 1} of {V2_GALLERY.length}
      </p>

      <div aria-hidden="true" data-testid="gallery-dots" className="flex justify-center gap-[5px] lg:hidden">
        {V2_GALLERY.map((photo, i) => (
          <span
            key={photo.src}
            className={`h-[6px] w-[6px] rounded-full transition-colors ${i === active ? "bg-accent-cyan" : "bg-text-muted/50"}`}
          />
        ))}
      </div>

      <div
        ref={stripRef}
        data-testid="gallery-thumbs"
        className="relative hidden gap-2 overflow-x-auto pb-2 lg:flex"
        style={{ scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.2) transparent" }}
      >
        {V2_GALLERY.map((photo, i) => (
          <button
            key={photo.src}
            type="button"
            onClick={() => go(i)}
            aria-label={`Show image ${i + 1}`}
            aria-current={i === active ? "true" : undefined}
            className={`relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-md bg-surface-card-deep transition-opacity ${
              i === active ? "border-2 border-accent-cyan" : "opacity-60 hover:opacity-100"
            }`}
          >
            {showThumbs && <Image src={photo.src} alt="" fill sizes="72px" className="object-cover" />}
          </button>
        ))}
      </div>

      {zoomed && <ZoomView index={active} onIndex={go} onClose={closeZoom} />}
    </div>
  );
}

function Chevron({ points }: { points: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points={points} />
    </svg>
  );
}
