// Copy and media for the product page prototype (/shop/litsaber-og-v2).
// Product facts and alt text live in lib/productSpecs.ts.
//
// TODO(copy review): the specs follow Matt's brief of 2026-12-29. Some words
// in them ("vape", "carts", "rosin", "live resin", "distillate") are banned
// from storefront copy by the 2026-11-15 ad-review sweep (CLAUDE.md), so these
// files are not in components/storefront-copy.test.ts yet. Settle the wording
// and add them there before this page replaces the live one.
import * as S from "@/lib/productSpecs";
import { mediaUrl } from "@/lib/media";
import tokens from "@/tokens.json";
import { ACCORDION_ITEMS, type AccordionItem } from "../accordion.content";
import { COMPARISON, GALLERY_IMAGES, type GalleryImage } from "../productdisplay.content";

export interface Photo {
  src: string;
  alt: string;
}

/** Numbered stand-in, the size and shape of the photo it holds the place of. */
function placeholder(label: string, file: string, width: number, height: number): string {
  const { background, accent, text } = tokens.color;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${background.raised.value}"/><rect x="16" y="16" width="${width - 32}" height="${height - 32}" fill="none" stroke="${accent.cyan.value}" stroke-width="2" stroke-dasharray="10 8"/><g font-family="monospace" text-anchor="middle"><text x="${width / 2}" y="${height / 2 + 40}" font-size="180" fill="${accent.cyan.value}">${label}</text><text x="${width / 2}" y="${height / 2 + 100}" font-size="32" fill="${text.primary.value}">${file}</text></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const altOr = (alt: string, fallback: string) => (alt.startsWith("TODO") ? fallback : alt);
const twoDigits = (n: number) => String(n).padStart(2, "0");

/** 27 square images, in filename order. */
export const V2_GALLERY: Photo[] = S.GALLERY_ALT.map((alt, i) => {
  const n = twoDigits(i + 1);
  return {
    src: S.GALLERY_READY ? mediaUrl(`product/gallery/${n}.jpg`) : placeholder(n, `${n}.jpg`, 600, 600),
    alt: altOr(alt, `Litsaber OG, image ${i + 1} of ${S.GALLERY_ALT.length}`),
  };
});

export const ACTION_HEADING = "See it in action";

/** The product videos that used to sit in the gallery. */
export const ACTION_VIDEOS: GalleryImage[] = GALLERY_IMAGES.filter((item) => item.type === "video");

export const LIFESTYLE_HEADING = "Take it anywhere";

/** 7 portrait (9:16) photos. */
export const LIFESTYLE: Photo[] = S.LIFESTYLE_ALT.map((alt, i) => {
  const n = twoDigits(i + 1);
  return {
    src: S.LIFESTYLE_READY ? mediaUrl(`product/lifestyle/life-${n}.jpg`) : placeholder(n, `life-${n}.jpg`, 450, 800),
    alt: altOr(alt, `Litsaber OG lifestyle photo ${i + 1} of ${S.LIFESTYLE_ALT.length}`),
  };
});

export const SPECS_HEADING = "Full tech specs";

// ─── Carried over from the live page, with numbers from lib/productSpecs.ts ──

const COMPARISON_OVERRIDES: Record<string, string> = {
  "Addressable LEDs": String(S.LED_COUNT),
  "Selectable colors": String(S.COLOR_COUNT),
  "Interactive modes": String(S.MODE_COUNT),
  Battery: S.CAPACITY,
};
export const V2_COMPARISON_ROWS = COMPARISON.rows.map((row) => ({
  ...row,
  litsaber: COMPARISON_OVERRIDES[row.label] ?? row.litsaber,
}));

export const V2_DESCRIPTION = `Designed for the night and built to outlast it. Litsaber is an interactive 510 battery with ${S.LED_COUNT} LEDs that run the full length of the body and respond to every breath. ${S.MODE_COUNT} modes, ${S.COLOR_COUNT} colors, and an ${S.CAPACITY} battery that keeps the show going long after the set ends.`;

const POLICY_PANELS = ["returns", "shipping", "warranty"];
export const POLICY_ITEMS: AccordionItem[] = ACCORDION_ITEMS.filter((item) => POLICY_PANELS.includes(item.id));
