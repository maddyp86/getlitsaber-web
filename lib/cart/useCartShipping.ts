"use client";

// Shipping for the cart drawer and cart page, plus the free-shipping nudge,
// in one place so the two surfaces cannot drift (ADR-013).
//
// Orders under $50 pay the Standard rate. With this catalog that is only ever
// one Single, so the nudge offers the cheapest way past $50: switch that
// Single to the 2-Pack ($69.99, ships free) in one cart mutation. Before the
// 2-Pack variant exists (TWO_PACK_VARIANT_ID null) it adds a second Single.

import { useCartItems, useSubtotal, useCartActions, lineTitle } from "./store";
import { PACKS, SINGLE_SKU, TWO_PACK_SKU, TWO_PACK_VARIANT_ID } from "./catalog";
import { getDisplayShipping, formatDisplayShipping, FREE_SHIPPING_THRESHOLD } from "@/lib/shipping";
import { useCampaign } from "@/lib/campaign/CampaignProvider";
import { formatPrice } from "./pricing";

export interface ShippingNudge {
  /** 0..100, how far the subtotal is toward free shipping. */
  progress: number;
  /** Visible label, uppercase. */
  label: string;
  /** Screen-reader label for the whole control. */
  ariaLabel: string;
  unlock: () => void;
}

export function useCartShipping() {
  const items = useCartItems();
  const subtotal = useSubtotal();
  const campaign = useCampaign();
  const { replaceLine, updateQty } = useCartActions();

  const shippingCost = getDisplayShipping(items.length > 0 ? subtotal : undefined, campaign);

  const loneSingle =
    items.length === 1 && items[0].sku === SINGLE_SKU && items[0].qty === 1 ? items[0] : null;

  let nudge: ShippingNudge | null = null;
  if (loneSingle && shippingCost !== null && shippingCost > 0) {
    const progress = Math.max(0, Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100));
    if (TWO_PACK_VARIANT_ID) {
      const twoPackVariantId = TWO_PACK_VARIANT_ID;
      const pack = PACKS.two_pack;
      nudge = {
        progress,
        label: `Make it a 2-Pack for ${formatPrice(pack.price)}. Shipping's free.`,
        ariaLabel: `Switch to the 2-Pack for ${formatPrice(pack.price)} and shipping is free`,
        unlock: () =>
          void replaceLine(loneSingle.id, {
            variantId: twoPackVariantId,
            sku: TWO_PACK_SKU,
            qty: 1,
            units: pack.units,
            title: lineTitle("two_pack"),
            variantTitle: pack.title,
            price: pack.price,
            msrp: pack.msrp,
            image: loneSingle.image,
          }),
      };
    } else {
      nudge = {
        progress,
        label: "Add a second and shipping's free",
        ariaLabel: "Add a second Litsaber and shipping is free",
        unlock: () => void updateQty(loneSingle.id, 2),
      };
    }
  }

  return {
    shippingCost,
    shippingDisplay: formatDisplayShipping(shippingCost),
    shippingCalcPending: shippingCost === null,
    displayTotal: subtotal + (shippingCost ?? 0),
    nudge,
  };
}
