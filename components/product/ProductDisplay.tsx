"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { trackWhenReady, EVENTS } from "@/lib/analytics/events";
import { PRODUCT_TITLE, PRODUCT_SUBTITLE, SPEC_PILLS } from "./productdisplay.content";
import { quoteOffer } from "@/lib/cart/offers";
import { PACK_ORDER, type PackId, type PackOffer } from "@/lib/cart/catalog";
import { viewContent, whenMetaPixelReady } from "@/lib/metaPixel";
import MsrpPrice from "@/components/primitives/MsrpPrice";
import { useCampaign } from "@/lib/campaign/CampaignProvider";
import GalleryBlock from "./GalleryBlock";
import GalleryErrorBoundary from "./GalleryErrorBoundary";
import StyleSelector from "./StyleSelector";
import BundleAndCTA from "./BundleAndCTA";
import WaitlistCard from "./WaitlistCard";
import StickyBuyBar from "./StickyBuyBar";
import DescriptionSection from "./DescriptionSection";
import ProductAccordion, { ACCORDION_OPEN_EVENT } from "./ProductAccordion";

const OFFER_STORAGE_KEY = "litsaber_offer_pack";

interface ProductDisplayProps {
  /** Single and 2-Pack, resolved against Shopify (lib/cart/catalog.ts). */
  offers: PackOffer[];
  surface: "homepage_buy" | "pdp";
  /** Replaces the regular gallery (the /shop/litsaber-og-v2 prototype). */
  gallery?: ReactNode;
  /** False hides the spec pills. */
  showPills?: boolean;
  /** Replaces the description and accordion under the buy box. */
  details?: ReactNode;
}

function isPackId(value: string | null): value is PackId {
  return value !== null && (PACK_ORDER as readonly string[]).includes(value);
}

export default function ProductDisplay({
  offers,
  surface,
  gallery,
  showPills = true,
  details,
}: ProductDisplayProps) {
  const campaign = useCampaign();
  const [activeThumb, setActiveThumb] = useState(0);
  const [activeStyle, setActiveStyle] = useState<"silver" | "gold">("silver");
  const [selectedPack, setSelectedPack] = useState<PackId>("single");
  const available = offers.some((o) => o.available);
  const single = offers.find((o) => o.id === "single") ?? offers[0];
  // The selected pack, or the first one that can be sold.
  const selectedOffer =
    offers.find((o) => o.id === selectedPack && o.available) ?? offers.find((o) => o.available) ?? single;

  // The selected pack survives a trip to checkout and back (same tab), so a
  // shopper who backs out of checkout sees the pack they picked.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(OFFER_STORAGE_KEY);
      if (isPackId(saved)) setSelectedPack(saved);
    } catch {
      // Storage unavailable: start on the default offer.
    }
  }, []);
  function selectPack(pack: PackId) {
    setSelectedPack(pack);
    try {
      sessionStorage.setItem(OFFER_STORAGE_KEY, pack);
    } catch {
      // Storage unavailable: the selection still works for this page.
    }
  }

  const productViewedFired = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Meta ViewContent: the product page only (the homepage buy section is the
  // same component, but not a product page view), once per page load, for
  // the Single (the default pack) at its live price. Queued until the pixel
  // snippet has run.
  const viewContentFired = useRef(false);
  useEffect(() => {
    if (surface !== "pdp" || !single.variantId || viewContentFired.current) return;
    viewContentFired.current = true;
    whenMetaPixelReady(() => {
      viewContent({ variantId: single.variantId, sku: single.sku, value: single.price });
    });
  }, [surface, single.variantId, single.sku, single.price]);

  useEffect(() => {
    if (productViewedFired.current) return;
    const el = rootRef.current;
    if (!el) return;

    // Fallback for browsers without IntersectionObserver: fire on mount.
    if (typeof IntersectionObserver === "undefined") {
      productViewedFired.current = true;
      trackWhenReady(EVENTS.product_viewed, { surface });
      return;
    }

    // threshold 0 because the block can be taller than the viewport (a high
    // threshold may never be reached). Bottom inset so it fires when the
    // section is genuinely on screen, not from a 1px clip.
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !productViewedFired.current) {
          productViewedFired.current = true;
          trackWhenReady(EVENTS.product_viewed, { surface });
          observer.disconnect();
        }
      },
      { threshold: 0, rootMargin: "0px 0px -15% 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [surface]);

  const quote = quoteOffer(selectedOffer);

  return (
    <div ref={rootRef} className="w-full flex flex-col lg:flex-row items-start justify-center gap-6 lg:gap-[50px]">
      {/* Left: image gallery */}
      <div
        // Sticky offset must clear the fixed navbar (h-navbar = 90px). At the
        // old 30px the top ~60px of the gallery sat under the navbar, which
        // swallowed clicks on the image, its zoom trigger, and the upper half
        // of the prev/next arrows.
        className="flex flex-col items-start w-full lg:w-[525px] lg:max-w-[525px] xl:w-[603px] xl:max-w-[603px] lg:flex-shrink-0 min-w-0 lg:sticky lg:self-start lg:top-[calc(110px+var(--announce-h))]"
        style={{ gap: "20px" }}
      >
        <GalleryErrorBoundary>
          {gallery ?? <GalleryBlock activeThumb={activeThumb} onThumbClick={setActiveThumb} />}
        </GalleryErrorBoundary>
      </div>

      {/* Right: product info */}
      <div
        className="w-full lg:flex-1 min-w-0 flex flex-col items-stretch gap-6 lg:gap-[30px]"
      >
          {/* Title + subtitle + price */}
          <div className="flex flex-col gap-2">
            <h1
              className="font-display text-h2 text-text-primary uppercase leading-tight"
              style={{ fontWeight: 700, lineHeight: "1.1" }}
            >
              {PRODUCT_TITLE}
            </h1>
            <p className="font-body text-[18px] text-text-secondary">
              {PRODUCT_SUBTITLE}
            </p>
            {campaign && (
              /* Sale banner: states the offer and the end date before the
                 price. Plain text in a box: not a link, no hover. */
              <div
                data-testid="pdp-sale-label"
                className="w-full my-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4 bg-holiday-sale-surface border border-cta rounded-md px-[18px] py-[14px] text-left"
              >
                <div className="flex flex-col gap-1">
                  <p className="font-label font-bold text-[15px] leading-tight tracking-[2px] uppercase text-white">
                    {campaign.saleName}
                  </p>
                  <p className="font-body text-[15px] leading-snug text-holiday-sale-text">
                    {campaign.copy.offerLine}
                  </p>
                </div>
                <p className="font-label text-[12px] tracking-[2px] uppercase text-holiday-sale-accent sm:flex-shrink-0">
                  {campaign.copy.endsLabel}
                </p>
              </div>
            )}
            <p data-testid="pdp-price" className="flex items-center flex-wrap gap-x-4 gap-y-1">
              {/* Regular prices, anchored on MSRP. No saving tag (ADR-013). */}
              <MsrpPrice
                price={quote.price}
                msrp={quote.msrp}
                msrpClassName="font-label text-[20px] text-text-muted"
                priceClassName="font-label font-bold text-h3 text-text-primary [text-shadow:0_0_10px_theme(colors.cta.DEFAULT)]"
              />
            </p>
          </div>

          {/* Spec pills — 2 rows × 3, rectangular (no border radius). The cyan
              border reads as interactive, and session review showed people
              tapping them expecting detail, so they now open the Tech Specs
              accordion instead of being dead. */}
          {showPills && (
            <div className="grid grid-cols-3 gap-2 w-full">
              {SPEC_PILLS.map((pill) => (
                <button
                  key={pill}
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent(ACCORDION_OPEN_EVENT, { detail: { id: "specs" } })
                    )
                  }
                  aria-label={`${pill} — see full tech specs`}
                  className="font-label text-label text-accent-cyan border border-accent-cyan/20 text-center px-3 flex items-center justify-center cursor-pointer touch-manipulation transition-colors hover:border-accent-cyan/50 active:opacity-80"
                  style={{ minHeight: "35px", fontSize: "12px" }}
                >
                  {pill}
                </button>
              ))}
            </div>
          )}

          {/* Available Styles */}
          <StyleSelector activeStyle={activeStyle} onStyleChange={setActiveStyle} />

          {activeStyle === "gold" ? (
            <div className="w-full">
              <WaitlistCard />
            </div>
          ) : (
            <div className="w-full">
              <BundleAndCTA
                offers={offers}
                selected={selectedOffer.id}
                onSelect={selectPack}
                surface={surface}
              />
            </div>
          )}
          {details ?? (
            <>
              <DescriptionSection />
              <ProductAccordion />
            </>
          )}
        </div>

      {surface === "pdp" && available && activeStyle === "silver" && (
        <StickyBuyBar offer={selectedOffer} source="pdp_sticky" />
      )}
    </div>
  );
}
