// Typed segments for rich-text paragraphs.
// The page component assembles JSX from these; no markup lives here.
export type Seg =
  | { t: "txt"; v: string }
  | { t: "b"; v: string }
  | { t: "link"; v: string; href: string }
  | { t: "email"; v: string }
  | { t: "mag"; v: string }
  | { t: "mag-b"; v: string };

export type Para = Seg[];

// ─── Quick Summary ────────────────────────────────────────────────────────────

export const QUICK_SUMMARY: Para = [
  { t: "b", v: "Quick summary:" },
  {
    t: "txt",
    v: " We ship Monday through Friday from our warehouse in California, within 2 business days of your order. US orders ship via USPS Ground Advantage and typically arrive 2–5 business days after shipment. Returns are accepted for unopened, unused products within 14 days of delivery. You cover return shipping for change-of-mind returns; we cover it when an item arrives damaged, defective, or incorrect. Defective devices are also covered under our 6-month limited warranty.",
  },
];

// ─── Section 01: Shipping ─────────────────────────────────────────────────────

export const S01_PARA1: Para = [
  { t: "txt", v: "Orders ship within " },
  { t: "b", v: "2 business days" },
  {
    t: "txt",
    v: ", Monday through Friday, excluding US holidays. We ship all US orders via USPS Ground Advantage. Delivery typically takes ",
  },
  { t: "b", v: "2–5 business days" },
  {
    t: "txt",
    v: " after shipment. Delivery times are estimates and are not guaranteed once your order is with the carrier.",
  },
];

// Shipping rates (ADR-013, 2026-12-17). Mirrors the Shopify General profile.
export const S01_PARA2: Para = [
  { t: "txt", v: "Orders of " },
  { t: "b", v: "$50 or more ship free" },
  { t: "txt", v: " anywhere in the US, which includes the 2-Pack and any order of two or more Litsabers. Orders under $50 ship for " },
  { t: "b", v: "$6.99" },
  { t: "txt", v: " within the contiguous US and DC, and " },
  { t: "b", v: "$12.99" },
  { t: "txt", v: " to Hawaii, Alaska and US territories." },
];

export const S01_PARA3: Para = [
  {
    t: "txt",
    v: "Once your order ships, you'll receive a confirmation email with a tracking link. Allow 1 to 2 days for the carrier to scan the package and update tracking status. You can also view tracking by logging into your account at ",
  },
  { t: "link", v: "getlitsaber.com", href: "/" },
  { t: "txt", v: " and clicking the tracking link in your Order History." },
];

export const S01_PARA4: Para = [
  {
    t: "txt",
    v: "For requests to reroute a package, or if your order is being held at a carrier facility, please contact the courier directly.",
  },
];

// ─── Section 02: Returns & Refunds ───────────────────────────────────────────

export const S02_PARA1: Para = [
  { t: "txt", v: "We accept returns only for " },
  { t: "b", v: "unopened and unused products" },
  { t: "txt", v: " purchased directly through " },
  { t: "link", v: "getlitsaber.com", href: "/" },
  { t: "txt", v: ". Damaged, defective, or incorrect items are handled separately below and are not subject to the unopened condition." },
];

export const S02_PARA2: Para = [
  { t: "txt", v: "You have " },
  { t: "b", v: "14 days from the date of delivery" },
  { t: "txt", v: " to request a refund. To qualify:" },
];

export const S02_QUALIFICATIONS: string[] = [
  "The product must be unused and in its original packaging.",
  "For change-of-mind returns, you are responsible for the return shipping cost.",
  "If your item arrived damaged, defective, or incorrect, we cover return shipping and send you a return label.",
];

export const S02_PARA3: Para = [
  { t: "txt", v: "To begin a return, visit " },
  { t: "link", v: "our returns portal", href: "https://checkout.getlitsaber.com/apps/return_prime" },
  { t: "txt", v: ", or log into your account and open Order History. Follow the prompts to start your return. You can also email " },
  { t: "email", v: "order@getlitsaber.com" },
  { t: "txt", v: " with your order number if you'd rather we guide you through it. Your refund is issued to your original payment method once we receive and inspect the item." },
];

export const S02_CALLOUT_LEADIN =
  "Do not ship any cartridge, its contents, or nicotine with any return.";

export const S02_CALLOUT_BODY =
  " We accept only the device. Returns received without prior contact may be delayed in processing.";

// ─── Section 03: Return Address ───────────────────────────────────────────────

export const S03_PARA1: Para = [
  {
    t: "txt",
    v: "If you're returning an item valued over $75, we recommend using a trackable shipping service or purchasing shipping insurance. We cannot guarantee receipt of returned items shipped without tracking.",
  },
];

// ─── Section 04: Refund Processing ───────────────────────────────────────────

export const S04_PARA1: Para = [
  {
    t: "txt",
    v: "Once your return is received and inspected, you'll receive an email confirming receipt and notifying you of approval or rejection. If approved, your refund will be processed to your original payment method within ",
  },
  { t: "b", v: "7 to 10 business days" },
  { t: "txt", v: "." },
];

export const S04_PARA2: Para = [
  {
    t: "txt",
    v: "For change-of-mind returns, the original outbound shipping cost is non-refundable and you cover return shipping. For items that arrived damaged, defective, or incorrect, you receive a full refund and we cover return shipping.",
  },
];

// ─── Section 05: Sale Items ───────────────────────────────────────────────────

export const S05_PARA1: Para = [
  {
    t: "txt",
    v: "All sale items are final and not eligible for refund. Price adjustments for full-priced purchases made within ",
  },
  { t: "b", v: "3 days of a sale" },
  { t: "txt", v: " will be processed upon inquiry. Contact " },
  { t: "email", v: "order@getlitsaber.com" },
  { t: "txt", v: " with your order number." },
];

export const S05_PARA2: Para = [
  {
    t: "txt",
    v: "Our prices are regular prices. Where the 2-Pack shows a higher struck-through figure, that is the cost of two Singles bought separately, not a former price. Purchases at our regular price are not sale purchases and are eligible for returns under the terms above.",
  },
];

// ─── Section 06: Defective Products ──────────────────────────────────────────

export const S06_PARA1: Para = [
  {
    t: "txt",
    v: "If your Litsaber arrives defective or stops working under normal use, you may be eligible for a free replacement under our 6-month limited warranty. See the ",
  },
  { t: "link", v: "Warranty", href: "/policies/warranty" },
  { t: "txt", v: " section for details." },
];

// ─── Section 07: Risk of Loss & Carrier Delays ────────────────────────────────

export const S07_PARA1: Para = [
  {
    t: "txt",
    v: "Risk of loss transfers to the customer upon shipment. We are not responsible for carrier delays, lost or stolen packages marked as delivered, or customs delays on international orders.",
  },
];

export const S07_PARA2: Para = [
  {
    t: "txt",
    v: "If a package is marked delivered but you have not received it, contact the carrier directly to file a claim. We can provide order documentation to support your claim.",
  },
];

// ─── Section 08: Questions ────────────────────────────────────────────────────

export const S08_PARA1: Para = [
  { t: "txt", v: "For any shipping or return question, contact us at " },
  { t: "email", v: "order@getlitsaber.com" },
  { t: "txt", v: " with your order number." },
];