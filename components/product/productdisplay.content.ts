import { mediaUrl, videoUrl } from "@/lib/media";
import type { PackId } from "@/lib/cart/catalog";

// mediaUrl still used for swatch SVGs below

export const PRODUCT_TITLE = "LITSABER OG";
export const PRODUCT_SUBTITLE = "The Interactive 510 Battery";

export { SPEC_PILLS } from "./specs.content";

export interface StyleOption {
  id: "silver" | "gold";
  label: string;
  status: string;
  swatchSrc: string;
  swatchAlt: string;
}

export const STYLE_OPTIONS: StyleOption[] = [
  {
    id: "silver",
    label: "SILVER",
    status: "In Stock. Ships within 2 business days.",
    swatchSrc: mediaUrl("product/litsaber-silver.svg"),
    swatchAlt: "Silver Litsaber",
  },
  {
    id: "gold",
    label: "GOLD",
    status: "Coming Soon",
    swatchSrc: mediaUrl("product/litsaber-gold.svg"),
    swatchAlt: "Gold Litsaber",
  },
];

// ─── Offers ──────────────────────────────────────────────────────────────────
// Two packs, each its own Shopify variant (ADR-013). Prices come from Shopify
// through lib/cart/catalog.ts; only copy lives here. No savings or
// percentage tags: both prices are regular prices, anchored on MSRP.

export interface OfferCopy {
  title: string;
  badge?: string;
}

export const OFFER_COPY: Record<PackId, OfferCopy> = {
  single: { title: "Single" },
  two_pack: { title: "2-Pack", badge: "Most popular" },
};

export const MSRP_LABEL = "MSRP";
export const FREE_SHIPPING_LABEL = "Free shipping";

/** Rendered under the CTAs, joined with " · ". An href makes that item a link. */
// Under the offers: product plus shipping for the selected offer. Tax is
// added at checkout, so the line says so.
export const ESTIMATED_TOTAL_LABEL = "Est. total";
export const ESTIMATED_TOTAL_NOTE = "before tax";

// PDP section showing each mode working (components/product/SeeItWork.tsx).
export const SEE_IT_WORK_HEADING = "Three modes";

export const TRUST_LINE: ReadonlyArray<{ label: string; href?: string }> = [
  { label: "SHIPS WITHIN 2 BUSINESS DAYS" },
  { label: "FREE SHIPPING ON $50+" },
  { label: "6-MONTH LIMITED WARRANTY", href: "/policies/warranty" },
];

// ─── Comparison table ────────────────────────────────────────────────────────
// Against "a typical light-up 510 battery". Never name a competitor here.

export const COMPARISON = {
  heading: "Litsaber vs. a typical light-up 510",
  columns: ["Litsaber", "Typical light-up 510"] as const,
  rows: [
    { label: "Illumination", litsaber: "Full body, end to end", typical: "Single light ring" },
    { label: "Addressable LEDs", litsaber: "41", typical: "1 ring" },
    { label: "Selectable colors", litsaber: "10", typical: "1" },
    { label: "Interactive modes", litsaber: "3", typical: "On/off" },
    { label: "Build", litsaber: "Aluminum + brass", typical: "Plastic" },
    { label: "Battery", litsaber: "800 mAh", typical: "Often unlisted" },
    { label: "Warranty", litsaber: "Included", typical: "Varies" },
  ],
  warrantyLink: { label: "See the warranty policy", href: "/policies/warranty" },
} as const;

export interface GalleryImage {
  /** Defaults to "image" when omitted. */
  type?: "image" | "video";
  src: string;
  alt: string;
  /** Video only: still frame shown before playback. Falls back to the clip's own first frame. */
  poster?: string;
}

export const GALLERY_IMAGES: GalleryImage[] = [
  // Lead with the device lit up: the packaging shots that used to open the
  // gallery never showed that it glows, which is the whole point.
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-multi-handheld.jpg", alt: "Litsaber held in hand, lit in a rainbow of colors" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-packaging-2.jpg", alt: "Litsaber OG packaging detail" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-packaging-1.jpg", alt: "Litsaber OG packaging" },
  // The 7.6s light-show demo, plays in place on tap (roadmap phase 8). Moved
  // behind the packaging shots 2026-11-28 (Matt's call).
  { type: "video", src: videoUrl("pdp/lightshow-pdp.mp4"), alt: "Litsaber light show" },
  { type: "video", src: videoUrl("pdp/unbox-pdp.mp4"), alt: "Litsaber unboxing" },
  { type: "video", src: videoUrl("pdp/litsaber-pdp.mp4"), alt: "Litsaber in action" },
  { type: "video", src: videoUrl("pdp/glowstick-pdp.mp4"), alt: "Litsaber glowstick mode" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-hand-turqoise.jpg", alt: "Litsaber in turquoise handheld" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-rwb-handheld.jpg", alt: "Litsaber in red, white and blue handheld" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-yellow-handheld.jpg", alt: "Litsaber in yellow handheld" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-fuschia-handheld.jpg", alt: "Litsaber in fuchsia handheld" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber_blue_packaging.jpg", alt: "Litsaber blue packaging" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-red.jpg", alt: "Litsaber in red" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-green.jpg", alt: "Litsaber in green" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-blue.jpg", alt: "Litsaber in blue" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-fuschia.jpg", alt: "Litsaber in fuchsia" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-orange.jpg", alt: "Litsaber in orange" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-rwb.jpg", alt: "Litsaber in red, white and blue" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-turqoise.jpg", alt: "Litsaber in turquoise" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-white.jpg", alt: "Litsaber in white" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-yellow.jpg", alt: "Litsaber in yellow" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber_multi.jpg", alt: "Multiple Litsabers" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-usbc.jpg", alt: "Litsaber USB-C charging port" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-ubsc-2.jpg", alt: "Litsaber USB-C charging detail" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-thread.jpg", alt: "Litsaber 510-thread connection" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-button.jpg", alt: "Litsaber button detail" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-button-3.jpg", alt: "Litsaber button close-up" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-button-2.jpg", alt: "Litsaber button side view" },
];

export const DESCRIPTION_HEADING = "The 510 battery people walk over to ask about.";
// TODO(copy review): rewrite pending approval. Replaces the Figma copy, which
// used banned words and an off-brand weapon reference.
export const DESCRIPTION_BODY =
  "Designed for the night and built to outlast it. Litsaber is an interactive 510 battery with 41 LEDs that run the full length of the body and respond to every breath. Three modes, ten colors, and an 800 mAh cell that keeps the show going long after the set ends. Made for festivals, nightlife, concerts, and every moment worth showing off. A glowstick dies by sunrise. This doesn't.";
