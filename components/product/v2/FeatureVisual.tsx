import Image from "next/image";
import type { Visual } from "./content";

/**
 * One section visual in a fixed-ratio box, so nothing shifts as it loads.
 * Without a `src` it is a labelled placeholder. Glow PNGs get no
 * overflow-hidden and are shown whole, so the glow is never cut off.
 */
export default function FeatureVisual({
  visual,
  sizes = "(min-width: 1024px) 560px, 100vw",
  className = "",
}: {
  visual: Visual;
  sizes?: string;
  className?: string;
}) {
  if (!visual.src) {
    return (
      <div
        role="img"
        aria-label={visual.alt}
        data-placeholder={visual.file}
        style={{ aspectRatio: visual.ratio }}
        className={`w-full min-w-0 flex flex-col items-center justify-center gap-1 rounded-card border border-dashed border-accent-cyan-alpha-50 bg-surface-tint-purple p-2 text-center font-label text-[11px] leading-snug ${className}`}
      >
        <span className="text-accent-cyan">PLACEHOLDER {visual.ratio.replace(/ /g, "").replace("/", ":")}</span>
        <span className="max-w-full text-text-secondary [overflow-wrap:anywhere]">{visual.file}</span>
      </div>
    );
  }
  return (
    <div
      style={{ aspectRatio: visual.ratio }}
      className={`relative w-full ${visual.glow ? "" : "overflow-hidden rounded-card"} ${className}`}
    >
      <Image src={visual.src} alt={visual.alt} fill sizes={sizes} className={visual.glow ? "object-contain" : "object-cover"} />
    </div>
  );
}
