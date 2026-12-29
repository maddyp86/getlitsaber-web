// Every product fact the redesigned product page (/shop/litsaber-og-v2)
// shows, plus its gallery alt text. Change a value here and the page follows.
// The live page still reads its own content files.

// ─── NOT CONFIRMED ───────────────────────────────────────────────────────────

/**
 * TODO(confirm): sources disagree, 75 minutes vs about 4 hours. The page
 * renders nothing for charge time until this is settled.
 */
export const CHARGE_TIME: string | null = null;

/** TODO(confirm): sources say 9, 10 or 12. The live page says 10. */
export const COLOR_COUNT = 10;

/** TODO(confirm): 800 mAh is unverified. */
export const CAPACITY = "800 mAh";

// ─── Gallery ─────────────────────────────────────────────────────────────────

/** TODO: set to true once 01.jpg to 27.jpg are in Blob under images/product/gallery/. */
export const GALLERY_READY = false;

/** TODO: set to true once life-01.jpg to life-07.jpg are in Blob under images/product/lifestyle/. */
export const LIFESTYLE_READY = false;

/**
 * Alt text, one entry per gallery image, in order. For a text card, write out
 * the words on the card. An entry left as TODO falls back to "Litsaber OG,
 * image N of 27", so a TODO never reaches the page.
 */
export const GALLERY_ALT: readonly string[] = [
  "TODO: 01.jpg",
  "TODO: 02.jpg",
  "TODO: 03.jpg",
  "TODO: 04.jpg",
  "TODO: 05.jpg",
  "TODO: 06.jpg",
  "TODO: 07.jpg",
  "TODO: 08.jpg",
  "TODO: 09.jpg",
  "TODO: 10.jpg",
  "TODO: 11.jpg",
  "TODO: 12.jpg",
  "TODO: 13.jpg",
  "TODO: 14.jpg",
  "TODO: 15.jpg",
  "TODO: 16.jpg",
  "TODO: 17.jpg",
  "TODO: 18.jpg",
  "TODO: 19.jpg",
  "TODO: 20.jpg",
  "TODO: 21.jpg",
  "TODO: 22.jpg",
  "TODO: 23.jpg",
  "TODO: 24.jpg",
  "TODO: 25.jpg",
  "TODO: 26.jpg",
  "TODO: 27.jpg",
];

/** Alt text for the lifestyle strip. Same TODO rule as GALLERY_ALT. */
export const LIFESTYLE_ALT: readonly string[] = [
  "TODO: life-01.jpg",
  "TODO: life-02.jpg",
  "TODO: life-03.jpg",
  "TODO: life-04.jpg",
  "TODO: life-05.jpg",
  "TODO: life-06.jpg",
  "TODO: life-07.jpg",
];

// ─── Counts ──────────────────────────────────────────────────────────────────

export const LED_COUNT = 41;
export const MODE_COUNT = 3;

// ─── Full tech specs ─────────────────────────────────────────────────────────

export const AGE_NOTICE = "18+ only. Not for use with nicotine or e-liquid.";

export interface SpecGroup {
  heading: string;
  /** Label and value pairs. */
  rows?: ReadonlyArray<readonly [label: string, value: string]>;
  bullets?: readonly string[];
}

export const TECH_SPECS: readonly SpecGroup[] = [
  {
    heading: "Controls",
    rows: [
      ["5 clicks", "Power on/off"],
      ["1 click", "Next color"],
      ["2 clicks", "Preheat (9 seconds)"],
      ["3 clicks", "Change voltage"],
      ["4 clicks", "Charge check"],
      ["Hold 2 seconds", "Swap Glowstick and Litsaber mode"],
      ["Hold 5 seconds", "Stealth. Hold again to exit"],
    ],
    bullets: ["Draw to vape. The button runs lights and settings."],
  },
  {
    heading: "Voltage",
    rows: [
      ["2.4 V green", "Rosin, live resin"],
      ["2.8 V blue", "Cured resin, hybrids"],
      ["3.2 V red", "Distillate, diamonds"],
    ],
  },
  {
    heading: "Charge level by color",
    rows: [
      ["Red", "0–20%"],
      ["Orange", "20–40%"],
      ["Yellow", "40–60%"],
      ["Blue", "60–80%"],
      ["Green", "80–100%"],
    ],
    bullets: ["Pulses while charging, dims when full."],
  },
  {
    heading: "Cartridge fit",
    bullets: ["510 thread", "0.5 g, 1 g and 2 g carts", "10.5 to 14.5 mm wide"],
  },
  {
    heading: "Body",
    bullets: ["147 mm long, 21 mm diameter, 56.5 g", "Aluminum and polycarbonate", `${LED_COUNT} LEDs`, "USB-C"],
  },
  {
    heading: "Lighting",
    bullets: [
      `${LED_COUNT} individually addressable LEDs`,
      `${COLOR_COUNT} color options including white and rainbow`,
      `${MODE_COUNT} modes: Glowstick, Litsaber, Stealth`,
    ],
  },
  {
    heading: "Safety",
    bullets: [
      "Overcharge, over-discharge, short-circuit, vibration, and drop protection",
      "Auto-cutoff on a sustained breath, with a rainbow strobe finale",
      AGE_NOTICE,
    ],
  },
  {
    heading: "In the box",
    bullets: ["One Litsaber OG", "USB-C cable and cartridge not included"],
  },
];
