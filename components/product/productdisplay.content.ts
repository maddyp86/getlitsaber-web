import { mediaUrl, videoUrl } from "@/lib/media";
import type { PackId } from "@/lib/cart/catalog";

// mediaUrl still used for swatch SVGs below

export const PRODUCT_TITLE = "LITSABER OG";
export const PRODUCT_SUBTITLE = "Interactive LED Light-Up Battery Stick";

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
// percentage tags: both prices are regular prices. The 2-Pack shows what the
// same two units cost as Singles, struck through, with no label (ADR-014).

export interface OfferCopy {
  title: string;
  badge?: string;
}

export const OFFER_COPY: Record<PackId, OfferCopy> = {
  single: { title: "Single" },
  two_pack: { title: "2-Pack", badge: "Most popular" },
};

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
// Against "a typical light-up battery". Never name a competitor here.

export const COMPARISON = {
  heading: "Litsaber vs. a typical light-up battery",
  columns: ["Litsaber", "Typical light-up battery"] as const,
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
  // The photos follow the "Website" column of the TikTok Shop Images Figma
  // file, top to bottom (2026-12-29). Keep the two in the same order.
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-multi-handheld.jpg", alt: "Litsaber held in hand, lit in a rainbow of colors" },
  { src: "https://0ku6zb3bovdlowuq.public.blob.vercel-storage.com/images/product/litsaber-packaging-1.jpg", alt: "Litsaber OG packaging" },
  { src: mediaUrl("product/litsaber-overview-card.jpg"), alt: "Litsaber OG lit green, with its main features listed on either side" },
  { src: mediaUrl("product/litsaber-key-features-card.jpg"), alt: "Litsaber key features: threaded mount, one-button control, USB-C charging, 41 addressable LEDs and an 800 mAh battery" },
  { src: mediaUrl("product/litsaber-3-modes-card.jpg"), alt: "The three Litsaber modes side by side: Glowstick, Litsaber and Stealth" },
  { src: mediaUrl("product/litsaber-breath-performance-card.jpg"), alt: "Litsaber on its side, glowing cyan, with breath activation details" },
  { src: mediaUrl("product/litsaber-10-colors-card.jpg"), alt: "Ten Litsabers in a row, one in each color" },
  { src: mediaUrl("product/litsaber-light-effects.jpg"), alt: "Litsaber held close, glowing red, white and blue" },
  { src: mediaUrl("product/litsaber-510-compatible-card.jpg"), alt: "Litsaber with a cartridge threaded on top, and the sizes it fits" },
  { src: mediaUrl("product/voltage-card.jpg"), alt: "The three voltage settings: 2.4V green, 2.8V blue and 3.2V red" },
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
  // Clips. ProductGallery shows these behind its videos tile.
  { type: "video", src: videoUrl("pdp/lightshow-pdp.mp4"), alt: "Litsaber light show" },
  { type: "video", src: videoUrl("pdp/unbox-pdp.mp4"), alt: "Litsaber unboxing" },
  { type: "video", src: videoUrl("pdp/litsaber-pdp.mp4"), alt: "Litsaber in action" },
  { type: "video", src: videoUrl("pdp/glowstick-pdp.mp4"), alt: "Litsaber glowstick mode" },
];

// The description, Key Features, Specifications and box contents follow the
// Shopify product description (2027-01-01, Matt's call), with one change: the
// product page does not say "510". It says "standard thread" instead, so the
// fit is still stated.
export const DESCRIPTION_HEADING = "The LED battery people ask about.";
export const DESCRIPTION_BODY =
  "Light up your next night out with Litsaber OG, an interactive LED battery that glows end to end. Bring it to raves and festivals, and pair it with standard-thread aroma cartridges. Built around light, interaction and personal expression, Litsaber adds a playful touch to your festival look.";
