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
// No shipping or estimated total on the PDP (owner call 2026-12-17): the
// sitewide bar states free shipping on $50+ and the cart shows the charge.

// PDP section showing each mode working (components/product/SeeItWork.tsx).
export const SEE_IT_WORK_HEADING = "Three modes";

/** Rendered under the CTAs, joined with " · ". An href makes that item a link. */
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
  // The first 22 follow the "Website" column of the TikTok Shop Images Figma
  // file, top to bottom (2026-12-29). Keep the two in the same order.
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-multi-handheld.jpg", alt: "Litsaber held in hand, lit in a rainbow of colors" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-packaging-1.jpg", alt: "Litsaber OG packaging" },
  { src: mediaUrl("product/litsaber-overview-card.jpg"), alt: "Litsaber OG lit green, with its main features listed on either side" },
  { src: mediaUrl("product/litsaber-key-features-card.jpg"), alt: "Litsaber key features: threaded mount, one-button control, USB-C charging, 41 addressable LEDs and an 800 mAh battery" },
  { src: mediaUrl("product/litsaber-3-modes-card.jpg"), alt: "The three Litsaber modes side by side: Glowstick, Litsaber and Stealth" },
  { src: mediaUrl("product/litsaber-breath-performance-card.jpg"), alt: "Litsaber on its side, glowing cyan, with breath activation details" },
  { src: mediaUrl("product/litsaber-10-colors-card.jpg"), alt: "Ten Litsabers in a row, one in each color" },
  { src: mediaUrl("product/litsaber-light-effects.jpg"), alt: "Litsaber held close, glowing red, white and blue" },
  { src: mediaUrl("product/litsaber-510-compatible-card.jpg"), alt: "Litsaber with a 510 cartridge threaded on top, and the sizes it fits" },
  { src: mediaUrl("product/litsaber-voltage-card.jpg"), alt: "The three voltage settings, shown in green, blue and red" },
  { src: mediaUrl("product/litsaber-controls-card.jpg"), alt: "Litsaber button close-up with a list of what each click does" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-button.jpg", alt: "Litsaber button detail" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber_multi.jpg", alt: "Litsaber standing upright, lit in a rainbow of colors" },
  { src: mediaUrl("product/litsaber-be-seen-crowd.jpg"), alt: "Hand holding a glowing cyan Litsaber against blurred festival lights" },
  { src: mediaUrl("product/litsaber-party.jpg"), alt: "Three friends on a couch laughing, one holding a pink Litsaber" },
  { src: mediaUrl("product/litsaber-flow-mode.jpg"), alt: "Festival dancer spinning two Litsabers, leaving green and cyan light trails" },
  { src: mediaUrl("product/litsaber-lights-walk-card.jpg"), alt: "Litsaber lighting the ground on the walk back from a festival, with its dimensions" },
  { src: mediaUrl("product/litsaber-take-it-anywhere.jpg"), alt: "Litsaber at festivals, raves, parties and events" },
  { src: mediaUrl("product/litsaber-everyday.jpg"), alt: "Litsaber laid out with a phone, keys, wallet, sunglasses and earphones" },
  { src: mediaUrl("product/litsaber-charging-card.jpg"), alt: "Charge levels by color: red, orange, yellow, blue, then green when full" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-usbc.jpg", alt: "Litsaber USB-C charging port" },
  { src: mediaUrl("product/litsaber-specs-card.jpg"), alt: "Litsaber specs: 5.8 inches tall, 0.84 inches wide, 2 ounces, 800 mAh, USB-C" },
  // Clips play in place on tap.
  { type: "video", src: videoUrl("pdp/lightshow-pdp.mp4"), alt: "Litsaber light show" },
  { type: "video", src: videoUrl("pdp/unbox-pdp.mp4"), alt: "Litsaber unboxing" },
  { type: "video", src: videoUrl("pdp/litsaber-pdp.mp4"), alt: "Litsaber in action" },
  { type: "video", src: videoUrl("pdp/glowstick-pdp.mp4"), alt: "Litsaber glowstick mode" },
  // Earlier product photos, not in the Figma column.
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-packaging-2.jpg", alt: "Litsaber OG packaging detail" },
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
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-ubsc-2.jpg", alt: "Litsaber USB-C charging detail" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-thread.jpg", alt: "Litsaber 510-thread connection" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-button-3.jpg", alt: "Litsaber button close-up" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-button-2.jpg", alt: "Litsaber button side view" },
];

export const DESCRIPTION_HEADING = "The 510 battery people walk over to ask about.";
// TODO(copy review): rewrite pending approval. Replaces the Figma copy, which
// used banned words and an off-brand weapon reference.
export const DESCRIPTION_BODY =
  "Designed for the night and built to outlast it. Litsaber is an interactive 510 battery with 41 LEDs that run the full length of the body and respond to every breath. Three modes, ten colors, and an 800 mAh cell that keeps the show going long after the set ends. Made for festivals, nightlife, concerts, and every moment worth showing off. A glowstick dies by sunrise. This doesn't.";
