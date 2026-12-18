"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { OFFER_COPY, TRUST_LINE, FREE_SHIPPING_LABEL, ESTIMATED_TOTAL_LABEL, ESTIMATED_TOTAL_NOTE } from "./productdisplay.content";
import { formatPrice, formatAmountShort } from "@/lib/cart/pricing";
import { quoteOffer } from "@/lib/cart/offers";
import type { PackId, PackOffer } from "@/lib/cart/catalog";
import { formatDisplayShipping } from "@/lib/shipping";
import { useCartActions } from "@/lib/cart/store";
import { useAddToCart, ADD_FAILED_MESSAGE } from "@/lib/cart/useAddToCart";
import { useToastActions } from "@/lib/toast/store";
import { track, EVENTS } from "@/lib/analytics/events";
import { trackCheckoutHandoff } from "@/lib/analytics/checkout";
import WaitlistForm from "@/components/forms/WaitlistForm";
import MsrpPrice from "@/components/primitives/MsrpPrice";
import { WAITLIST_SOURCES } from "@/lib/forms/sources";
import { buildCheckoutHref } from "@/lib/cart/checkoutHref";
import { useCampaign } from "@/lib/campaign/CampaignProvider";

interface BundleAndCTAProps {
  /** The two packs, resolved against Shopify (lib/cart/catalog.ts). */
  offers: PackOffer[];
  selected: PackId;
  onSelect: (pack: PackId) => void;
  surface: "homepage_buy" | "pdp";
}

function RadioIndicator({ checked }: { checked: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center border-2 transition-colors ${
        checked
          ? "border-accent-cyan bg-surface-card-deep"
          : "border-border-default bg-surface-card-deep"
      }`}
    >
      {checked && <div className="w-2.5 h-2.5 rounded-full bg-accent-cyan" />}
    </div>
  );
}

export default function BundleAndCTA({
  offers,
  selected,
  onSelect,
  surface,
}: BundleAndCTAProps) {
  // A sold-out pack cannot be selected; fall back to one that can be sold.
  const selectedOffer =
    offers.find((o) => o.id === selected && o.available) ?? offers.find((o) => o.available) ?? offers[0];
  // Buyable when the selected pack can be sold. Sold out on both packs shows
  // the waitlist instead of the selector.
  const available = selectedOffer.available;
  const anyAvailable = offers.some((o) => o.available);
  const { buyNow } = useCartActions();
  const addToCart = useAddToCart({ offer: selectedOffer, source: surface });
  const { addToast } = useToastActions();
  const [buyNowLoading, setBuyNowLoading] = useState(false);
  const campaign = useCampaign();
  const freeShippingLabel = campaign?.pricing.freeShippingAll
    ? campaign.copy.freeShippingLabel
    : FREE_SHIPPING_LABEL;
  // During a campaign the shipping promise is one line under Add to Cart, so
  // the trust line keeps only its linked item (the warranty).
  const trustLine = campaign ? TRUST_LINE.filter((item) => item.href) : TRUST_LINE;

  /** Campaign rows say what is in the box; multi-unit rows add the per-unit price. */
  function campaignSubline(offer: PackOffer): string | null {
    const contents = campaign?.copy.offerContents[offer.units];
    if (!contents) return null;
    if (offer.units < 2) return contents;
    // Whole dollars: $69.99 for two reads "$35 each".
    return `${contents} · ${formatAmountShort(Math.round(offer.price / offer.units))} each`;
  }

  function selectPack(next: PackOffer) {
    if (next.id === selected || !next.available) return;
    onSelect(next.id);
    track(EVENTS.product_offer_selected, {
      offer: next.id,
      sku: next.sku,
      quantity: next.units,
      line_price: next.price,
      surface,
    });
  }

  function handleAddToCart() {
    addToCart(1);
  }

  // Buy Now checks out exactly the selected offer in its own cart, so units
  // already in the shopper's cart never ride along, and the affiliate
  // ?discount= code and landing utm_* / fbclid travel with it as from the cart.
  async function handleBuyNow() {
    setBuyNowLoading(true);
    try {
      const result = await buyNow({
        variantId: selectedOffer.variantId,
        sku: selectedOffer.sku,
        qty: selectedOffer.lineQty,
        units: selectedOffer.units / selectedOffer.lineQty,
      });
      if (result.status === "failed") {
        addToast({ variant: "error", message: ADD_FAILED_MESSAGE });
        track(EVENTS.cart_add_failed, {
          variant: "silver",
          sku: selectedOffer.sku,
          quantity: selectedOffer.units,
          source: "buy_now",
          reason: result.reason,
        });
        return;
      }
      const handoff = [{ variantId: selectedOffer.variantId, sku: selectedOffer.sku, quantity: result.qty }];
      track(EVENTS.buy_now_clicked, {
        variant: "silver",
        sku: selectedOffer.sku,
        quantity: result.units,
        tier_price: result.lineTotal,
        offer: selectedOffer.id,
      });
      trackCheckoutHandoff("buy_now", result.lineTotal, handoff);
      window.location.href = buildCheckoutHref(result.checkoutUrl);
    } finally {
      setBuyNowLoading(false);
    }
  }

  const selectedQuote = quoteOffer(selectedOffer);
  const estimatedTotal = selectedQuote.price + selectedQuote.shipping;

  return (
    <div className="flex flex-col gap-4">
      {anyAvailable && (
        <>
          <p id="offer-label" className="font-body font-medium text-[14px] text-text-secondary uppercase">
            SELECT QUANTITY
          </p>

          {/* Two packs, two variants (ADR-013). No stepper: a shopper wanting
              more adds again (the cart caps at 5 units). */}
          <div role="radiogroup" aria-labelledby="offer-label" className="flex flex-col gap-3">
            {offers.map((offer) => {
              const isChecked = selected === offer.id;
              const quote = quoteOffer(offer);
              const subline = campaignSubline(offer);
              const copy = OFFER_COPY[offer.id];

              return (
                <div key={offer.id} data-testid={`offer-${offer.id}`}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={isChecked}
                    aria-disabled={!offer.available}
                    onClick={() => selectPack(offer)}
                    className={`relative bg-surface-card-deep p-3 flex flex-row items-center gap-4 cursor-pointer border text-left transition-colors touch-manipulation active:opacity-90 w-full rounded-selector ${
                      isChecked ? "border-accent-cyan" : "border-border-inactive"
                    }`}
                  >
                    {/* No sale tag on the rows: during a campaign the sale is
                        stated once, in the banner above. */}
                    <RadioIndicator checked={isChecked} />

                    <div className="flex flex-col gap-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-label font-bold text-[16px] text-text-primary leading-tight">
                          {copy.title}
                        </span>
                        {copy.badge && offer.available && (
                          <span className="font-label text-[10.5px] tracking-[0.5px] uppercase text-accent-cyan bg-surface-tint-cyan rounded-sm px-2 py-[3px]">
                            {copy.badge}
                          </span>
                        )}
                        {!offer.available && (
                          <span className="font-label text-[10.5px] tracking-[0.5px] uppercase text-text-muted">
                            Sold out
                          </span>
                        )}
                      </div>
                      {subline ? (
                        <span data-testid="offer-contents" className="font-body text-[13px] text-text-secondary">
                          {subline}
                        </span>
                      ) : (
                        <span
                          className={`font-label text-[12px] ${
                            quote.shipping === 0 ? "text-accent-cyan" : "text-text-muted"
                          }`}
                        >
                          {quote.shipping === 0
                            ? freeShippingLabel
                            : `+ ${formatDisplayShipping(quote.shipping)} shipping`}
                        </span>
                      )}
                    </div>

                    <MsrpPrice
                      price={quote.price}
                      msrp={quote.msrp}
                      className="flex-shrink-0 justify-end text-right"
                      msrpClassName="font-label text-[12px] text-text-muted"
                      priceClassName="font-body font-bold text-[16px] text-text-primary"
                    />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Names the selected offer: the line sits under the last card, so
              without the name it read as the Two Pack's total even while the
              Single was selected. */}
          <p
            data-testid="estimated-total"
            aria-live="polite"
            className="font-label text-[13px] text-text-secondary text-right border-t border-border-pill pt-3"
          >
            {ESTIMATED_TOTAL_LABEL}, {OFFER_COPY[selectedOffer.id].title}:{" "}
            <span className="font-bold text-text-primary">{formatPrice(estimatedTotal)}</span>{" "}
            {ESTIMATED_TOTAL_NOTE}
          </p>
        </>
      )}

      {/* CTAs — data-buy-cta tells StickyBuyBar to stay hidden while these are visible */}
      <div data-buy-cta className="flex flex-col gap-3">
        {available ? (
          <>
            <button
              type="button"
              onClick={handleAddToCart}
              className="w-full bg-cta font-label font-bold text-[16px] text-text-primary rounded-md py-4 px-4 cursor-pointer transition-opacity active:opacity-80"
              style={{ textShadow: "0 0 10px rgba(236, 87, 147, 0.7)" }}
            >
              {campaign ? `ADD TO CART · ${formatPrice(selectedQuote.price)}` : "+ ADD TO CART"}
            </button>
            {campaign && (
              <p data-testid="campaign-shipping-line" className="font-body text-[13px] text-text-secondary text-center">
                {campaign.copy.shippingLine}
              </p>
            )}

            <button
              type="button"
              onClick={handleBuyNow}
              disabled={buyNowLoading}
              className={`w-full bg-white font-label font-bold text-[16px] text-black rounded-md py-4 px-4 transition-opacity ${buyNowLoading ? "opacity-60 cursor-not-allowed" : "cursor-pointer hover:opacity-90 active:opacity-75"}`}
            >
              {buyNowLoading ? "REDIRECTING..." : "BUY NOW"}
            </button>


            {/* Trust line */}
            <p className="font-label text-eyebrow text-text-muted text-center tracking-wider">
              {trustLine.map((item, i) => (
                <Fragment key={item.label}>
                  {i > 0 && " · "}
                  {item.href ? (
                    <Link href={item.href} className="underline underline-offset-2 hover:text-text-secondary">
                      {item.label}
                    </Link>
                  ) : (
                    item.label
                  )}
                </Fragment>
              ))}
            </p>
          </>
        ) : (
          <WaitlistForm
            list="general"
            source={WAITLIST_SOURCES.pdpSoldOut}
            headline="Sold out — for now"
            copy="Drop your email and we'll let you know the moment Silver is back in stock."
            buttonLabel="NOTIFY ME"
          />
        )}
      </div>
    </div>
  );
}
