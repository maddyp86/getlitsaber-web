"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { usePinch, type PinchView } from "@/lib/usePinch";
import { DRAG_SLOP_PX, dragOrigin } from "@/lib/zoomPan";
import { classifySwipe } from "@/lib/useSwipe";
import { SLIDE_SIZES } from "./GalleryV2";
import { V2_GALLERY } from "./content";

// 1920w on a 3x phone: near the 2000px original, so text stays sharp when pinched.
const ZOOM_SIZES = "(min-width: 1024px) 1200px, 170vw";
const BUTTON_ZOOM = 2.5;
/** A pinch released below this returns to fit. */
const FIT_BELOW = 1.05;
const SWIPE_DOWN_PX = 60;
const FIT: PinchView = { scale: 1, origin: { x: 50, y: 50 } };

const CONTROL_CLASS =
  "absolute flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-black/80 disabled:opacity-30";

/**
 * Full-screen view of the current gallery image. At fit, a tap or click, a
 * swipe down or Escape closes it, and a sideways swipe or the arrows change
 * image. Pinch (or the zoom button) magnifies; then a drag pans and a tap
 * returns to fit. The whole screen is the zoom frame, so a magnified text
 * card can use all of it. Mount it to open, unmount to close.
 */
export default function ZoomView({
  index,
  onIndex,
  onClose,
}: {
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const photo = V2_GALLERY[index];
  const last = V2_GALLERY.length - 1;
  const [view, setView] = useState<PinchView>(FIT);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const zoomedIn = view.scale > 1;
  const dialogRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: number; x: number; y: number; now: PinchView; moved: boolean } | null>(null);
  // The click that ends a drag or swipe is not a tap.
  const dragged = useRef(false);

  // Every image opens at fit.
  useEffect(() => setView(FIT), [index]);

  // Lock the page and move focus in, once per opening; give focus back on close.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    document.body.classList.add("scroll-locked");
    dialogRef.current?.querySelector<HTMLElement>("[data-close]")?.focus({ preventScroll: true });
    return () => {
      document.body.classList.remove("scroll-locked");
      opener?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onIndex(index + 1);
      else if (e.key === "ArrowLeft") onIndex(index - 1);
      else if (e.key === "Tab" && dialogRef.current) {
        const f = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button:not(:disabled)"));
        const i = f.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [index, onIndex, onClose]);

  /** Moves write straight to the layer; the result commits to state on lift. */
  function paint(v: PinchView, animate: boolean) {
    const el = layerRef.current;
    if (!el) return;
    el.style.transition = animate ? "" : "none";
    el.style.transform = `scale(${v.scale})`;
    el.style.transformOrigin = `${v.origin.x}% ${v.origin.y}%`;
  }

  const pinch = usePinch({
    current: () => view,
    onStart: () => {
      press.current = null;
    },
    onPinch: (v) => paint(v, false),
    onEnd: (v) => {
      const next = v.scale < FIT_BELOW ? FIT : v;
      paint(next, true);
      setView(next);
    },
  });

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    dragged.current = false;
    pinch.handlers.onPointerDown(e);
    if (pinch.isPinching() || !e.isPrimary) return;
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, now: view, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    pinch.handlers.onPointerMove(e);
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.moved && Math.hypot(dx, dy) < DRAG_SLOP_PX) return;
    p.moved = true;
    if (!zoomedIn) return;
    const { width, height } = e.currentTarget.getBoundingClientRect();
    p.now = { scale: view.scale, origin: dragOrigin(view.origin, dx, dy, width, height, view.scale) };
    paint(p.now, false);
  }

  function onPointerUp(e: PointerEvent<HTMLDivElement>) {
    pinch.handlers.onPointerUp(e);
    const p = press.current;
    press.current = null;
    if (!p || p.id !== e.pointerId || !p.moved) return;
    dragged.current = true;
    if (zoomedIn) {
      setView(p.now);
      return;
    }
    if (e.pointerType === "mouse") return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    const side = classifySwipe(dx, dy);
    if (side) onIndex(index + (side === "left" ? 1 : -1));
    else if (dy > SWIPE_DOWN_PX && dy > Math.abs(dx)) onClose();
  }

  function onPointerCancel(e: PointerEvent<HTMLDivElement>) {
    pinch.handlers.onPointerCancel(e);
    press.current = null;
  }

  function onClick() {
    if (dragged.current) {
      dragged.current = false;
      return;
    }
    if (zoomedIn) setView(FIT);
    else onClose();
  }

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Zoomed image: ${photo.alt}`}
      className="fixed inset-0 z-age-gate overflow-hidden bg-black"
    >
      <div
        ref={pinch.ref}
        data-testid="zoom-frame"
        className={`absolute inset-0 select-none ${zoomedIn ? "cursor-grab" : "cursor-zoom-out"}`}
        style={{ touchAction: "none" }}
        onClick={onClick}
        onClickCapture={pinch.handlers.onClickCapture}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
      >
        <div
          ref={layerRef}
          className="absolute inset-0 transition-transform duration-200 ease-out motion-reduce:transition-none"
          style={{ transform: `scale(${view.scale})`, transformOrigin: `${view.origin.x}% ${view.origin.y}%` }}
        >
          {/* The gallery-size copy is already cached: show it until the large one arrives. */}
          {loadedSrc !== photo.src && (
            <Image key={`${photo.src}-small`} src={photo.src} alt="" fill sizes={SLIDE_SIZES} loading="eager" draggable={false} className="object-contain" />
          )}
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.alt}
            fill
            sizes={ZOOM_SIZES}
            loading="eager"
            draggable={false}
            onLoad={() => setLoadedSrc(photo.src)}
            className="object-contain"
          />
        </div>
      </div>

      <button type="button" data-close onClick={onClose} aria-label="Close zoom" className={`${CONTROL_CLASS} right-4 top-4`}>
        <Icon>
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </Icon>
      </button>
      <button
        type="button"
        onClick={() => setView(zoomedIn ? FIT : { ...FIT, scale: BUTTON_ZOOM })}
        aria-label={zoomedIn ? "Zoom out" : "Zoom in"}
        className={`${CONTROL_CLASS} right-[72px] top-4`}
      >
        <Icon>
          <line x1="5" y1="12" x2="19" y2="12" />
          {!zoomedIn && <line x1="12" y1="5" x2="12" y2="19" />}
        </Icon>
      </button>
      <button type="button" onClick={() => onIndex(index - 1)} disabled={index === 0} aria-label="Previous photo" className={`${CONTROL_CLASS} bottom-6 left-4 lg:bottom-auto lg:top-1/2`}>
        <Icon>
          <polyline points="15 18 9 12 15 6" />
        </Icon>
      </button>
      <button type="button" onClick={() => onIndex(index + 1)} disabled={index === last} aria-label="Next photo" className={`${CONTROL_CLASS} bottom-6 right-4 lg:bottom-auto lg:top-1/2`}>
        <Icon>
          <polyline points="9 18 15 12 9 6" />
        </Icon>
      </button>
    </div>,
    document.body
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}
