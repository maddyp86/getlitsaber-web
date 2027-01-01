import type { Metadata } from "next";
import { getLitsaberOffers } from "@/lib/shopify/queries";
import ProductDisplay from "@/components/product/ProductDisplay";
import ComparisonTable from "@/components/product/ComparisonTable";
import SeeItWork from "@/components/product/SeeItWork";
import JudgemeReviewWidget from "@/components/reviews/JudgemeReviewWidget";
import { REVIEWS_ENABLED } from "@/lib/reviews";
{/*import WriteReviewButton from "@/components/reviews/WriteReviewButton";*/}
import { getActiveCampaign } from "@/lib/campaign/getActiveCampaign";

const PDP_DESCRIPTION =
  "Litsaber OG, the interactive LED light-up battery stick. 41 addressable LEDs, 10 selectable colors, 3 interactive modes, 800 mAh battery, aluminum and brass build, 6-month limited warranty. $39.99, MSRP $49.99. 2-Pack $69.99, MSRP $99.98, ships free.";

// The description names the shipping offer, which a campaign changes
// (lib/campaign), so metadata is resolved per request.
export async function generateMetadata(): Promise<Metadata> {
  const campaign = await getActiveCampaign();
  const description = campaign?.copy.pdpDescription ?? PDP_DESCRIPTION;
  return {
    title: "Litsaber OG · Interactive LED Light-Up Battery Stick",
    description,
    openGraph: {
      title: "Litsaber OG · Interactive LED Light-Up Battery Stick",
      description,
      url: "/shop/litsaber-og",
    },
  };
}

export default async function PDPPage() {
  const campaign = await getActiveCampaign();
  const { product, offers } = await getLitsaberOffers();
  const numericProductId = product?.id?.split("/").pop() ?? "";

  // Product structured data: one Offer per pack, at the floor-guarded live
  // Shopify price, with MSRP as the list price. Search results can never
  // advertise a pack below its regular price. Only packs that are their own
  // Shopify variant are listed: before the 2-Pack variant exists, the 2-Pack
  // card is two Singles (lineQty 2) and is not a separate offer.
  const listedOffers = offers.filter((offer) => offer.lineQty === 1);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Litsaber OG",
    description: campaign?.copy.pdpDescription ?? PDP_DESCRIPTION,
    sku: offers[0].sku,
    brand: { "@type": "Brand", name: "Litsaber" },
    offers: listedOffers.map((offer) => ({
      "@type": "Offer",
      name: offer.id === "two_pack" ? "Litsaber OG 2-Pack" : "Litsaber OG",
      sku: offer.sku,
      url: "https://getlitsaber.com/shop/litsaber-og",
      priceCurrency: "USD",
      price: offer.price.toFixed(2),
      availability: offer.available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        priceType: "https://schema.org/ListPrice",
        price: offer.msrp.toFixed(2),
        priceCurrency: "USD",
      },
    })),
  };

  return (
    <div className="pt-navbar py-xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="mx-auto w-full justify-center max-w-content pt-xl px-content pb-xl">
        <ProductDisplay offers={offers} surface="pdp" />
      </div>

      {/* Divider aligned to content edge */}
      <div className="mx-auto w-full max-w-content px-content">
        <hr className="w-full border-t border-border-divider" />
      </div>

      {/* Each mode shown working, before the comparison table. */}
      <div className="mx-auto w-full max-w-content px-content mt-24">
        <SeeItWork />
      </div>

      <div className="mx-auto w-full max-w-content px-content mt-24">
        <ComparisonTable />
      </div>

      {/* Hidden until reviews come from verified buyers (lib/reviews.ts). */}
      {REVIEWS_ENABLED && (
      <section className="mx-auto w-full max-w-content px-content mt-24">
        <h2
          className="font-display text-h3 lg:text-h1 text-text-primary text-center"
          style={{
            fontSize: "clamp(45px, 3.2vw, 75px)",
            fontStyle: "normal",
            fontWeight: "700",
          }}
        >
          Customer Reviews
        </h2>
        <div className="flex justify-center mb-6">
          {/* <WriteReviewButton /> */}
        </div>
        <JudgemeReviewWidget productId={numericProductId} productTitle="Litsaber OG" />
      </section>
      )}
    </div>
  );
}
