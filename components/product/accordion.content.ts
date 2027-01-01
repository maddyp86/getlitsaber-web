import { STANDARD_SHIPPING, REMOTE_SHIPPING, formatDisplayShipping } from "@/lib/shipping";

export interface AccordionBullet {
  lead: string;
  text: string;
}

export interface AccordionSpecGroup {
  label: string;
  bullets: string[];
}

export type AccordionBody =
  | { type: "bullets"; items: AccordionBullet[] }
  | { type: "specs"; groups: AccordionSpecGroup[] }
  | { type: "prose"; blocks: AccordionProseBlock[] };

export interface AccordionProseBlock {
  lead?: string;
  text?: string;
  bullets?: string[];
}

export interface AccordionItem {
  id: string;
  title: string;
  body: AccordionBody;
}

export const ACCORDION_ITEMS: AccordionItem[] = [
  {
    id: "features",
    title: "Key Features",
    body: {
      type: "bullets",
      items: [
        {
          lead: "41 addressable LEDs.",
          text: "In Litsaber Mode the intensity builds with your breath in real time.",
        },
        {
          lead: "Three light modes.",
          text: "Glowstick for a steady glow, Litsaber for the cascading light effect, Stealth when you want none of it.",
        },
        {
          lead: "800mAh, USB-C, full charge in under 75 minutes.",
          text: "Aluminum body, brass internals, 5-color charge indicator.",
        },
        {
          lead: "Fits almost any standard-thread cartridge.",
          text: "4.0mm pin depth, tuned for 95 to 99% cartridge compatibility, 0.5g to 2g.",
        },
      ],
    },
  },
  {
    id: "specs",
    title: "Specifications",
    body: {
      type: "specs",
      groups: [
        {
          label: "LIGHTING",
          bullets: [
            "41 individually addressable LEDs",
            "10 color options, including white and rainbow modes",
            "3 lighting modes: Glowstick, Litsaber, Stealth",
          ],
        },
        {
          label: "POWER",
          bullets: [
            "800mAh cobalt cell (2 x 400mAh, 10500 format)",
            "1.48Wh energy capacity",
            "300+ recharge cycles",
            "300-second auto shut-off in Glowstick Mode",
          ],
        },
        {
          label: "TEMPERATURE",
          bullets: [
            "3 adjustable voltage settings, color-coded: 2.4V, 2.8V, 3.2V",
            "Pre-heat cycle for thicker formulas",
          ],
        },
        {
          // Not in the Shopify description. Kept because it is the only place
          // on this page a shopper can check that a cartridge fits.
          label: "CARTRIDGE COMPATIBILITY",
          bullets: [
            "Standard thread, 4.0mm center pin depth",
            "Fits 10.5 to 14.5mm cartridge diameter",
            "Fits 0.5g to 2g cartridge capacity",
          ],
        },
        {
          label: "CHARGING",
          bullets: [
            "USB-C input, any standard cable",
            "5V/1A or higher",
            "Full charge in under 75 minutes",
            "5-color charge progress indicator",
          ],
        },
        {
          label: "PHYSICAL",
          bullets: [
            "21.3 x 20.3 x 147mm",
            "56.5g device weight",
            "Aluminum body, brass internals, polycarbonate diffuser",
            "Dual activation: breath sensor + button",
          ],
        },
        {
          label: "SAFETY",
          bullets: [
            "Auto-cutoff, overcharge, over-discharge, short-circuit, vibration and drop protection",
            "18+ only. Not for use with nicotine or e-liquid",
          ],
        },
      ],
    },
  },
  {
    // Box contents confirmed by the owner 2026-10-13. No cable by design.
    id: "in-the-box",
    title: "What's in the Box",
    body: {
      type: "prose",
      blocks: [
        { bullets: ["Litsaber OG", "Quick start guide", "QR code to the activation page"] },
        { lead: "No charging cable.", text: "Any USB-C cable works. Aroma cartridges not included." },
      ],
    },
  },
  {
    id: "returns",
    title: "Returns & Refunds",
    body: {
      type: "prose",
      blocks: [
        {
          lead: "14-day return window for unopened devices.",
          text: "Original packaging required. For change-of-mind returns, you cover return shipping.",
        },
        {
          lead: "How to return?",
          text: 'Start your return at <a href="https://checkout.getlitsaber.com/apps/return_prime" class="underline">our returns portal</a>, or log into your account and open Order History. Follow the prompts and we send return instructions and a return label. We recommend a tracked service for items over $75.',
        },
        {
          lead: "Refund timing.",
          text: "Once we receive and inspect your return, you'll get a confirmation email. Approved refunds process to your original payment method within 7 to 10 business days.",
        },
        {
          lead: "What we can't accept",
          bullets: [
            "Opened or used devices (those go through warranty instead, see below)",
            "Sale items (final sale)",
          ],
        },
        {
          lead: "Arrived damaged, defective, or incorrect?",
          text: "That's not a standard return, it's covered separately. We send a return label at our cost and ship a free replacement. See the Warranty section.",
        },
      ],
    },
  },
  {
    id: "shipping",
    title: "Shipping",
    body: {
      type: "prose",
      blocks: [
        {
          lead: `The 2-Pack, and any order of $50 or more, ships free anywhere in the US. A Single ships for ${formatDisplayShipping(STANDARD_SHIPPING)} (${formatDisplayShipping(REMOTE_SHIPPING)} to Hawaii, Alaska and US territories).`,
          text: "Ships from California, Monday through Friday.",
        },
        {
          lead: "Orders ship within 2 business days.",
          text: "Once shipped, delivery typically takes 2–5 business days within the US via USPS Ground Advantage. You'll get tracking by email when your order ships.",
        },
        {
          text: "Tracking link is in your shipping confirmation email and your account at getlitsaber.com under Order History.",
        },
        {
          lead: "Canada and international orders coming soon.",
          text: 'Email <a href="mailto:order@getlitsaber.com" class="underline">order@getlitsaber.com</a> and let us know if you\'re interested.',
        },
      ],
    },
  },
  {
    id: "warranty",
    title: "Warranty",
    body: {
      type: "prose",
      blocks: [
        {
          lead: "6-month limited warranty against manufacturing defects.",
          text: 'From the date of purchase. Covers LED failure, charging faults, and battery failure under normal use. A defective device is replaced, not refunded. Read the full <a href="/policies/warranty" class="underline">warranty policy</a>.',
        },
        {
          lead: "How to claim:",
          text: 'Email <a href="mailto:order@getlitsaber.com" class="underline">order@getlitsaber.com</a> with your order number and a photo or video showing the issue.',
        },
        {
          lead: "We reply within 24 hours.",
          text: "If a return is needed, we send a return label at our cost. Most claims are processed within 4 business days of receiving the device.",
        },
        {
          lead: "What's covered",
          bullets: [
            "Manufacturing defects",
            "LEDs failing under normal use",
            "Battery not holding charge under normal use",
            "Charging port malfunctions",
          ],
        },
        {
          lead: "What's not covered",
          bullets: [
            "Drops, water damage, accidents",
            "Cosmetic wear (scratches, dents)",
            "Devices that have been opened or modified",
            "Normal battery degradation",
            "Counterfeits or unauthorized resellers (eBay, unverified Amazon, etc.)",
          ],
        },
        {
          lead: "Bought it somewhere else?",
          text: "The warranty applies only to Litsabers purchased through getlitsaber.com or an authorized retailer. If you bought from an unverified source, we can't honor the warranty, but we can confirm whether your seller is authorized. Email us with the details.",
        },
      ],
    },
  },
];