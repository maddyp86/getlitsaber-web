"use client";

import { useState } from "react";
import GalleryBlock from "../GalleryBlock";
import { GALLERY_BY_FILTER, GALLERY_FILTERS, type GalleryFilter } from "./content";

/** The live gallery viewer over a shorter list, with a Photos / Videos filter on the rail. */
export default function GalleryV2() {
  const [filter, setFilter] = useState<GalleryFilter>("all");
  const [active, setActive] = useState(0);
  const images = GALLERY_BY_FILTER[filter];

  function changeFilter(next: GalleryFilter) {
    // Stay on the current item when the new view still has it.
    const kept = GALLERY_BY_FILTER[next].indexOf(images[active]);
    setFilter(next);
    setActive(Math.max(kept, 0));
  }

  return (
    <GalleryBlock
      activeThumb={active}
      onThumbClick={setActive}
      images={images}
      playOnThumbTap={false}
      railHeader={
        <div role="group" aria-label="Filter the gallery" className="flex flex-row gap-2 lg:flex-col lg:gap-1">
          {GALLERY_FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => changeFilter(id)}
              className={`h-11 lg:h-8 px-4 lg:px-0 lg:w-[60px] rounded-md border font-label text-[12px] lg:text-[11px] uppercase cursor-pointer touch-manipulation transition-colors ${
                filter === id
                  ? "border-accent-cyan bg-surface-tint-cyan text-accent-cyan"
                  : "border-border-pill text-text-secondary hover:border-accent-cyan-alpha-50"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    />
  );
}
