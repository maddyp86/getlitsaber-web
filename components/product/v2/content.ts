// Copy and media for the product page prototype (/shop/litsaber-og-v2).
// Product numbers come from lib/productSpecs.ts; never type one here.
//
// TODO(copy review): the headlines and copy follow Matt's brief of 2026-12-28.
// Several words in it ("vape", "carts", "rosin", "vapor", "cloud") are banned
// from storefront copy by the 2026-11-15 ad-review sweep (CLAUDE.md), so this
// file is not in components/storefront-copy.test.ts yet. Settle the wording
// and add it there before this page replaces the live one.
import * as S from "@/lib/productSpecs";
import { mediaUrl } from "@/lib/media";
import tokens from "@/tokens.json";
import { ACCORDION_ITEMS, type AccordionItem } from "../accordion.content";
import { COMPARISON, GALLERY_IMAGES, type GalleryImage } from "../productdisplay.content";
import { SPEC_PILLS } from "../specs.content";

// ─── Visuals ─────────────────────────────────────────────────────────────────

export interface Visual {
  /** File name, shown on the placeholder until `src` is set. */
  file: string;
  alt: string;
  /** CSS aspect ratio, e.g. "3 / 2". Assumed for new assets: match it to the real file. */
  ratio: string;
  /** Leave unset to show a labelled placeholder. */
  src?: string;
  /** Transparent PNG with a glow: shown whole and never clipped. */
  glow?: boolean;
}

const existingPhoto = (file: string, alt: string, ratio = "1 / 1"): Visual => ({
  file,
  alt,
  ratio,
  src: mediaUrl(`product/${file}`),
});

/** To swap in a new asset: upload it to Blob, then add src: mediaUrl("product/<file>"). */
export const VISUALS = {
  keyFeatures: {
    file: "Litsaber-deck-scene-cyan-no-text.png",
    alt: "Litsaber OG glowing cyan on a dark deck",
    ratio: "3 / 2",
  },
  colors: existingPhoto("litsaber_multi.jpg", "Litsaber OG standing upright, lit in bands of red, green, blue, pink and yellow"),
  compatibility: {
    file: "Litsaber-stick-with-cart-cyan-transparent.png",
    alt: "Litsaber OG lit cyan with a cartridge attached",
    ratio: "4 / 5",
    glow: true,
  },
  controls: existingPhoto("litsaber-button.jpg", "The single control button on the Litsaber OG"),
  voltageGreen: { file: "Litsaber-stick-green-lit-transparent.png", alt: "Litsaber OG lit green", ratio: "2 / 3", glow: true },
  voltageBlue: { file: "Litsaber-stick-blue-lit-transparent.png", alt: "Litsaber OG lit blue", ratio: "2 / 3", glow: true },
  voltageRed: { file: "Litsaber-stick-red-lit-transparent.png", alt: "Litsaber OG lit red", ratio: "2 / 3", glow: true },
  performance: existingPhoto("litsaber-yellow-handheld.jpg", "Litsaber OG held in hand, lit yellow"),
  charging: {
    file: "Litsaber-charge-levels-row-transparent.png",
    alt: "Five Litsabers showing the red, orange, yellow, blue and green charge levels",
    ratio: "5 / 2",
    glow: true,
  },
  exploded: {
    file: "Litsaber-exploded-view-transparent.png",
    alt: "Exploded view of the Litsaber OG: outer tube, diffuser, LED core, cells and aluminum hilt",
    ratio: "16 / 9",
    glow: true,
  },
  ledCore: { file: "Litsaber-part-LED-core-transparent.png", alt: "The LED core", ratio: "3 / 2", glow: true },
  batteries: { file: "Litsaber-part-batteries-transparent.png", alt: "The battery cells", ratio: "3 / 2", glow: true },
  specs: existingPhoto("litsaber-white.jpg", "Litsaber OG lit white"),
  box: { file: "Litsaber-packaging-stick-on-box.jpg", alt: "Litsaber OG resting on its box", ratio: "3 / 2" },
} satisfies Record<string, Visual>;

// ─── Gallery ─────────────────────────────────────────────────────────────────

/** Square stand-in for a gallery photo that has not been delivered yet. */
function placeholderImage(file: string): string {
  const { background, accent, text } = tokens.color;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="${background.raised.value}"/><rect x="20" y="20" width="560" height="560" fill="none" stroke="${accent.cyan.value}" stroke-width="2" stroke-dasharray="10 8"/><g font-family="monospace" text-anchor="middle"><text x="300" y="430" font-size="24" fill="${accent.cyan.value}">PLACEHOLDER 1:1</text><text x="300" y="470" font-size="19" fill="${text.primary.value}">${file}</text></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** An item of the live gallery, by file name, so sources and alt text match. */
function fromLive(file: string): GalleryImage {
  const item = GALLERY_IMAGES.find((img) => img.src.endsWith(`/${file}`));
  if (!item) throw new Error(`Not in the live gallery: ${file}`);
  return item;
}

export const V2_GALLERY: GalleryImage[] = [
  fromLive("litsaber-multi-handheld.jpg"),
  {
    // TODO: upload to Blob, then src: mediaUrl("product/Litsaber-upright-with-cart-steel-deck.png")
    src: placeholderImage("Litsaber-upright-with-cart-steel-deck.png"),
    alt: "Litsaber OG standing upright on a steel deck with a cartridge attached",
  },
  fromLive("lightshow-pdp.mp4"),
  fromLive("litsaber-pdp.mp4"),
  fromLive("glowstick-pdp.mp4"),
  fromLive("litsaber-turqoise.jpg"),
  fromLive("litsaber-fuschia-handheld.jpg"),
  fromLive("litsaber-thread.jpg"),
  fromLive("litsaber-packaging-1.jpg"),
  fromLive("unbox-pdp.mp4"),
];

export type GalleryFilter = "all" | "photos" | "videos";

export const GALLERY_FILTERS: ReadonlyArray<{ id: GalleryFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "photos", label: "Photos" },
  { id: "videos", label: "Videos" },
];

/** Built once: GalleryBlock needs a stable array for each filter. */
export const GALLERY_BY_FILTER: Record<GalleryFilter, GalleryImage[]> = {
  all: V2_GALLERY,
  photos: V2_GALLERY.filter((img) => img.type !== "video"),
  videos: V2_GALLERY.filter((img) => img.type === "video"),
};

// ─── Sections ────────────────────────────────────────────────────────────────

export const KEY_FEATURES = {
  heading: "The interactive 510 battery.",
  items: [
    { title: `${S.THREAD} thread`, body: `Takes standard ${S.THREAD}-thread cartridges.` },
    { title: "Dual activation", body: "Draw to vape. Use the button for lights and settings." },
    { title: "USB-C charging", body: "Works with any standard USB-C cable." },
    { title: `${S.LED_COUNT} addressable LEDs`, body: "Each one is controlled on its own, the full length of the body." },
  ],
};

export const COLORS = {
  heading: `One stick. ${S.COLOR_COUNT} colors.`,
  body: "One click changes color.",
};

export const COMPATIBILITY = {
  heading: "Fits your favorite carts.",
  items: [
    { title: S.CART_SIZES.join(" · "), body: "Cartridge sizes that fit." },
    { title: `${S.CART_WIDTH} wide`, body: "Cartridge width range." },
  ],
  note: "Cartridge not included.",
};

export const CONTROLS = {
  heading: "Draw to vape. Click to control.",
  rows: [
    { action: S.CLICKS.power, result: "Power on or off" },
    { action: S.CLICKS.color, result: "Next color" },
    { action: S.CLICKS.preheat, result: `Preheat (${S.PREHEAT_TIME})` },
    { action: S.CLICKS.voltage, result: "Change voltage" },
    { action: S.CLICKS.battery, result: "Battery check" },
    { action: S.HOLDS.swapMode, result: "Swap Glowstick and Litsaber" },
    { action: S.HOLDS.stealth, result: "Stealth" },
  ],
};

export const VOLTAGE = {
  heading: "Adjustable voltage",
  body: `${S.CLICKS.voltage} to change it. The light shows which one you are on.`,
  tiles: [
    { color: "green", label: "Green", volts: S.VOLTAGE.green, use: "Rosin, live resin", visual: VISUALS.voltageGreen },
    { color: "blue", label: "Blue", volts: S.VOLTAGE.blue, use: "Cured resin, hybrids", visual: VISUALS.voltageBlue },
    { color: "red", label: "Red", volts: S.VOLTAGE.red, use: "Distillate, diamonds", visual: VISUALS.voltageRed },
  ] as const,
};

export const PERFORMANCE = {
  heading: "Vapor performance",
  items: [
    { title: "Draw-activated", body: "No button to hold." },
    { title: `Up to ${S.MAX_DRAW} draw`, body: "The longest single draw." },
    { title: "Medium to high cloud density", body: "Depends on the cartridge." },
  ],
};

export const CHARGING = {
  heading: "Charge level, by color.",
  body: `Pulses while charging. Full charge in ${S.CHARGE_TIME} over USB-C.`,
};

export const INSIDE = {
  heading: "What's inside",
  parts: [
    { title: "Outer tube", body: "The body the light shines through." },
    { title: "Diffuser", body: "Spreads the light evenly along the tube." },
    { title: "LED core", body: `${S.LED_COUNT} addressable LEDs.`, visual: VISUALS.ledCore },
    { title: "Cells", body: `${S.CAPACITY} in total.`, visual: VISUALS.batteries },
    { title: "Aluminum hilt", body: "Holds the button and the USB-C port." },
  ] as ReadonlyArray<{ title: string; body: string; visual?: Visual }>,
};

export const SPECS = {
  heading: "Specs",
  rows: [
    { label: "Length", value: S.LENGTH },
    { label: "Diameter", value: S.DIAMETER },
    { label: "Weight", value: S.WEIGHT },
    { label: "Materials", value: S.MATERIALS },
  ],
};

export const IN_THE_BOX = {
  heading: "In the box",
  body: "1 Litsaber OG.",
  note: "USB-C cable and cartridge not included.",
};

// ─── Carried over from the live page, with numbers from lib/productSpecs.ts ──

const PILL_OVERRIDES: Record<string, string> = {
  "41 ADDRESSABLE LEDS": `${S.LED_COUNT} ADDRESSABLE LEDS`,
  "10 SELECTABLE COLORS": `${S.COLOR_COUNT} SELECTABLE COLORS`,
  "3 INTERACTIVE MODES": `${S.MODE_COUNT} INTERACTIVE MODES`,
  "800 MAH BATTERY": `${S.CAPACITY.toUpperCase()} BATTERY`,
};
export const V2_PILLS: string[] = SPEC_PILLS.map((pill) => PILL_OVERRIDES[pill] ?? pill);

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

/**
 * Tech Specs keeps its panel id, so the buy box's spec pills open it as they
 * do today. It holds the details no section covers, safety notices included.
 */
const TECH_SPECS: AccordionItem = {
  id: "specs",
  title: "Full Tech Specs",
  body: {
    type: "specs",
    groups: [
      {
        label: "Power",
        bullets: [
          `${S.CAPACITY} (${S.CELLS})`,
          `${S.ENERGY} energy capacity`,
          `${S.RECHARGE_CYCLES} recharge cycles`,
          `Full charge in ${S.CHARGE_TIME}`,
          `USB-C input, ${S.CHARGER_INPUT}`,
          `${S.AUTO_OFF} auto shut-off (Glowstick Mode)`,
        ],
      },
      {
        label: "Lighting",
        bullets: [
          `${S.LED_COUNT} individually addressable LEDs`,
          `${S.COLOR_COUNT} color options including white and rainbow`,
          `${S.MODE_COUNT} modes: Glowstick, Litsaber, Stealth`,
        ],
      },
      {
        label: "Cartridge fit",
        bullets: [
          `${S.THREAD}-thread connection, ${S.PIN_DEPTH} center pin depth`,
          `${S.CART_SIZES.join(", ")} cartridges, ${S.CART_WIDTH} wide`,
          `${S.VOLTAGE.green}, ${S.VOLTAGE.blue} and ${S.VOLTAGE.red} settings`,
        ],
      },
      { label: "Body", bullets: [S.LENGTH, `${S.DIAMETER} diameter`, S.WEIGHT, S.MATERIALS] },
      {
        label: "Safety",
        bullets: [
          "Overcharge, over-discharge, short-circuit, vibration, and drop protection",
          "Auto-cutoff on a sustained breath, with a rainbow strobe finale",
          S.AGE_NOTICE,
        ],
      },
    ],
  },
};

const POLICY_PANELS = ["returns", "shipping", "warranty"];
export const V2_ACCORDION_ITEMS: AccordionItem[] = [
  TECH_SPECS,
  ...ACCORDION_ITEMS.filter((item) => POLICY_PANELS.includes(item.id)),
];
