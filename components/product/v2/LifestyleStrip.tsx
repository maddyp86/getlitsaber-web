import Image from "next/image";
import { LIFESTYLE, LIFESTYLE_HEADING } from "./content";

/** Seven 9:16 photos, no text on them: scrolls sideways on phones, one row from lg. */
export default function LifestyleStrip() {
  return (
    <section aria-labelledby="lifestyle-heading" className="flex flex-col gap-8 lg:gap-12">
      <h2
        id="lifestyle-heading"
        className="font-display text-text-primary text-center text-[clamp(32px,3.2vw,56px)] font-bold"
      >
        {LIFESTYLE_HEADING}
      </h2>
      <ul
        aria-labelledby="lifestyle-heading"
        tabIndex={0}
        className="no-scrollbar -mx-[clamp(20px,6vw,90px)] flex snap-x gap-3 overflow-x-auto px-content scroll-px-[clamp(20px,6vw,90px)] lg:mx-0 lg:grid lg:grid-cols-7 lg:px-0"
      >
        {LIFESTYLE.map((photo) => (
          <li
            key={photo.src}
            className="relative aspect-[9/16] w-[56vw] max-w-[260px] shrink-0 snap-start overflow-hidden rounded-card bg-surface-card-deep lg:w-auto lg:max-w-none"
          >
            <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1024px) 14vw, 56vw" className="object-cover" />
          </li>
        ))}
      </ul>
    </section>
  );
}
