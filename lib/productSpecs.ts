// Every product number the redesigned product page (/shop/litsaber-og-v2)
// shows. Change a value here and every section on that page follows. The live
// page still reads its own content files.

// ─── NOT CONFIRMED ───────────────────────────────────────────────────────────

/** TODO(confirm): sources disagree, 75 minutes vs about 4 hours. Reads as "Full charge in ___". */
export const CHARGE_TIME = "under 75 minutes";

/** TODO(confirm): sources say 9, 10 or 12. The live page says 10. */
export const COLOR_COUNT = 10;

/** TODO(confirm): 800 mAh is unverified. */
export const CAPACITY = "800 mAh";

// ─── Lighting and controls ───────────────────────────────────────────────────

export const LED_COUNT = 41;
export const MODE_COUNT = 3;
export const PREHEAT_TIME = "9 seconds";
export const MAX_DRAW = "12-second";

export const CLICKS = { power: "5 clicks", color: "1 click", preheat: "2 clicks", voltage: "3 clicks", battery: "4 clicks" };
export const HOLDS = { swapMode: "Hold 2s", stealth: "Hold 5s" };

export const VOLTAGE = { green: "2.4 V", blue: "2.8 V", red: "3.2 V" };

export const CHARGE_LEVELS = [
  { color: "red", label: "Red", range: "0–20%" },
  { color: "orange", label: "Orange", range: "20–40%" },
  { color: "yellow", label: "Yellow", range: "40–60%" },
  { color: "blue", label: "Blue", range: "60–80%" },
  { color: "green", label: "Green", range: "80–100%" },
] as const;

// ─── Cartridge fit ───────────────────────────────────────────────────────────

export const THREAD = "510";
export const CART_SIZES = ["0.5g", "1g", "2g"] as const;
export const CART_WIDTH = "10.5 to 14.5 mm";
export const PIN_DEPTH = "4.0 mm";

// ─── Body ────────────────────────────────────────────────────────────────────

export const LENGTH = "5.8 in / 147 mm";
export const DIAMETER = "0.84 in / 21 mm";
export const WEIGHT = "2 oz / 56.5 g";
export const MATERIALS = "Aluminum and polycarbonate";

// ─── Power detail ────────────────────────────────────────────────────────────

export const CELLS = "2 × 400 mAh, 10500 format";
export const ENERGY = "1.48 Wh";
export const RECHARGE_CYCLES = "300+";
export const AUTO_OFF = "300-second";
export const CHARGER_INPUT = "5V/1A or higher";

// ─── Policy ──────────────────────────────────────────────────────────────────

export const AGE_NOTICE = "18+ only. Not for use with nicotine or e-liquid.";
