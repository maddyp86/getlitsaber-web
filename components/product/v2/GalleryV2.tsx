"use client";

import Image from "next/image";
import { useState } from "react";
import { useNearViewportAfterLoad } from "@/lib/useNearViewportAfterLoad";
import GalleryBlock from "../GalleryBlock";
import { V2_PHOTOS, V2_VIDEOS } from "./content";

const SETS = { photos: V2_PHOTOS, videos: V2_VIDEOS };
type SetId = keyof typeof SETS;

/**
 * The live gallery viewer over a shorter list. The rail shows the photos; its
 * last tile swaps them for the videos, and then swaps back.
 */
export default function GalleryV2() {
  const [shown, setShown] = useState<SetId>("photos");
  // Each set keeps its place, so coming back lands on the same item.
  const [active, setActive] = useState<Record<SetId, number>>({ photos: 0, videos: 0 });
  // The tile's preview frame waits for page load, so it never competes with the lead photo.
  const [tileRef, tileReady] = useNearViewportAfterLoad();
  const other: SetId = shown === "photos" ? "videos" : "photos";
  const preview = SETS[other][0];

  return (
    <GalleryBlock
      activeThumb={active[shown]}
      onThumbClick={(i) => setActive((prev) => ({ ...prev, [shown]: i }))}
      images={SETS[shown]}
      playOnThumbTap={false}
      railFooter={
        <button
          ref={tileRef}
          type="button"
          onClick={() => setShown(other)}
          aria-label={`Show ${SETS[other].length} ${other}`}
          className="group flex w-[60px] flex-col items-center gap-1 cursor-pointer touch-manipulation"
        >
          <span className="relative block h-[60px] w-[60px] overflow-hidden rounded-md border border-accent-cyan-alpha-50 bg-surface-card-deep transition-colors group-hover:border-accent-cyan">
            {other === "photos" ? (
              <Image src={preview.src} alt="" fill sizes="72px" className="object-cover" />
            ) : (
              tileReady && (
                <video
                  src={`${preview.src}#t=0.1`}
                  poster={preview.poster}
                  muted
                  playsInline
                  preload="metadata"
                  tabIndex={-1}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              )
            )}
            {other === "videos" && (
              <span className="absolute inset-0 flex items-center justify-center bg-black/20">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white bg-black/60 text-white">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <polygon points="8 5 19 12 8 19 8 5" />
                  </svg>
                </span>
              </span>
            )}
          </span>
          <span className="whitespace-nowrap font-label text-[11px] leading-tight uppercase text-text-secondary group-hover:text-accent-cyan">
            {SETS[other].length} {other}
          </span>
        </button>
      }
    />
  );
}
