import MsrpPrice from "@/components/primitives/MsrpPrice";
import { HERO_OFFERS } from "./hero.content";

/**
 * The two packs under the hero CTAs: price, MSRP (labeled, struck) and
 * shipping. Static copy from hero.content.ts; the PDP shows the live Shopify
 * prices. One row per pack; on phones the shipping note drops to its own line.
 */
export default function HeroOffers({ className = "" }: { className?: string }) {
  return (
    <ul data-testid="hero-offers" className={`flex flex-col items-center gap-2 sm:gap-1 ${className}`}>
      {HERO_OFFERS.map((offer) => (
        <li
          key={offer.id}
          className="flex flex-wrap items-baseline justify-center gap-x-2 font-label text-[13px] tracking-wider text-text-secondary"
        >
          <span className="uppercase text-text-primary">{offer.label}</span>
          <MsrpPrice
            price={offer.price}
            msrp={offer.msrp}
            priceClassName="font-bold text-text-primary"
            msrpClassName="text-text-muted"
          />
          {/* Own line on phones (the row is too wide for one), inline from sm. */}
          <span
            className={`basis-full text-center sm:basis-auto ${
              offer.shipping === "Free shipping" ? "text-accent-cyan" : "text-text-muted"
            }`}
          >
            <span className="hidden sm:inline" aria-hidden="true">
              ·{" "}
            </span>
            {offer.shipping}
          </span>
        </li>
      ))}
    </ul>
  );
}
