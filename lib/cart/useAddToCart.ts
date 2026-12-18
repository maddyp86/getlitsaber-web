"use client";

import { getLinePrice } from "@/lib/cart/pricing";
import type { PackOffer } from "@/lib/cart/catalog";
import { useCartActions, lineTitle } from "@/lib/cart/store";
import { useCartUIActions } from "@/lib/ui/store";
import { useToastActions } from "@/lib/toast/store";
import { track, EVENTS, type AddSource } from "@/lib/analytics/events";
import { mediaUrl } from "@/lib/media";
import { addToCart as metaAddToCart } from "@/lib/metaPixel";

interface UseAddToCartOptions {
  offer: PackOffer;
  source: AddSource;
}

export const ADD_FAILED_MESSAGE = "Couldn't add to cart. Check your connection and try again.";

/**
 * Shared add-to-cart used by every buy surface (PDP selector, homepage buy
 * section, sticky bar), so they all open the drawer and track identically.
 * Adds `packs` of the offer: the 2-Pack variant, or the Single.
 */
export function useAddToCart({ offer, source }: UseAddToCartOptions) {
  const { addItem } = useCartActions();
  const { openCart, closeCart } = useCartUIActions();
  const { addToast } = useToastActions();

  return function addToCart(packs: number = 1) {
    // The legacy 2-Pack fallback (no 2-Pack variant yet) is two Singles on one
    // line, so the line quantity is packs x lineQty and each "pack" on the
    // line is one unit.
    const lineQty = packs * offer.lineQty;
    const lineUnits = offer.units / offer.lineQty;
    const linePackPrice = offer.price / offer.lineQty;
    const isTwoPackVariant = offer.id === "two_pack" && offer.lineQty === 1;
    const unitsAdded = packs * offer.units;

    // Open the drawer synchronously so the tap has an instant, visible response.
    // addItem applies its optimistic update synchronously (before it awaits the
    // Shopify mutation), so the drawer shows the added line immediately.
    const done = addItem({
      variantId: offer.variantId,
      sku: offer.sku,
      qty: lineQty,
      units: lineUnits,
      title: lineTitle(isTwoPackVariant ? "two_pack" : "single"),
      variantTitle: isTwoPackVariant ? offer.title : "Single",
      price: linePackPrice,
      msrp: offer.msrp / offer.lineQty,
      image: mediaUrl("product/litsaber-packaging-1.jpg"),
    });
    openCart();
    void done.then((result) => {
      if (result.status === "added") {
        // Meta AddToCart: once per confirmed add (inside the action, never on
        // render), valued at what the added units cost per Shopify. The content
        // id is the variant's, so a 2-Pack is its own catalog item.
        metaAddToCart({ variantId: offer.variantId, sku: offer.sku, quantity: result.quantity, value: result.value });
        track(EVENTS.cart_add_to_cart, {
          variant: "silver",
          sku: offer.sku,
          offer: offer.id,
          packs,
          quantity: unitsAdded,
          tier_price: getLinePrice(packs, offer.price),
          unit_price: Math.round((offer.price / offer.units) * 100) / 100,
          source,
        });
      } else if (result.status === "failed") {
        // The store has already rolled the line back; close the drawer so the
        // shopper isn't left looking at a cart that didn't change.
        closeCart();
        addToast({ variant: "error", message: ADD_FAILED_MESSAGE });
        track(EVENTS.cart_add_failed, { variant: "silver", sku: offer.sku, quantity: unitsAdded, source, reason: result.reason });
      }
    });
  };
}
