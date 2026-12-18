// The regular site's announcement bar (owner call 2026-12-17): one line,
// free shipping on $50+, so a shopper knows the rule before the cart. The PDP
// offer rows carry no shipping; the cart shows the charge.
//
// A campaign (ADR-012) replaces this bar with its own phases.

import type { BarPhase } from "@/lib/campaign/types";
import { FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";

export const REGULAR_BAR_HREF = "/shop/litsaber-og";

export const REGULAR_BAR: BarPhase = {
  id: "free-shipping-50",
  start: "2026-12-17T00:00:00-08:00",
  end: "2100-01-01T00:00:00-08:00",
  messages: [
    {
      id: "free-shipping-50",
      desktop: [{ text: `Free US shipping on orders of $${FREE_SHIPPING_THRESHOLD} or more` }],
      mobile: [{ text: `Free shipping on $${FREE_SHIPPING_THRESHOLD}+` }],
    },
  ],
};
