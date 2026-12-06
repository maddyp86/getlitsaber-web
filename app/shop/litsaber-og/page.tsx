import type { Metadata } from "next";
import { getProductByHandle } from "@/lib/shopify/queries";
import { BASE_UNIT_PRICE, MSRP_UNIT_PRICE, getDisplayUnitPrice } from "@/lib/cart/pricing";
import ProductDisplay from "@/components/product/ProductDisplay";
import ComparisonTable from "@/components/product/ComparisonTable";
import SeeItWork from "@/components/product/SeeItWork";
import JudgemeReviewWidget from "@/components/reviews/JudgemeReviewWidget";
import { REVIEWS_ENABLED } from "@/lib/reviews";
{/*import WriteReviewButton from "@/components/reviews/WriteReviewButton";*/}
import { getActiveCampaign } from "@/lib/campaign/getActiveCampaign";

const PDP_DESCRIPTION =
  "Litsaber OG, the interactive 510 battery. 41 addressable LEDs, 10 selectable colors, 3 interactive modes, 800 mAh battery, aluminum and brass build, 6-month limited warranty. $49.99. Free shipping on 2+.";

// The description names the shipping offer, which a campaign changes
// (lib/campaign), so metadata is resolved per request.
export async function generateMetadata(): Promise<Metadata> {
  const campaign = await getActiveCampaign();
  const description = campaign?.copy.pdpDescription ?? PDP_DESCRIPTION;
  return {
    title: "Litsaber OG — The Interactive 510 Battery",
    description,
    openGraph: {
      title: "Litsaber OG — The Interactive 510 Battery",
      description,
      url: "/shop/litsaber-og",
    },
  };
}

const SILVER_SKU = "LTS-OG-SLV";
const shopifyConfigured = Boolean(process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN);

export default async function PDPPage() {
  const campaign = await getActiveCampaign();
  const product = await getProductByHandle("litsaber-og");
  const silverVariant = product?.variants.edges
    .map((e) => e.node)
    .find((v) => v.sku === SILVER_SKU) ?? null;
  const available = shopifyConfigured ? silverVariant?.availableForSale === true : true;
  const numericProductId = product?.id?.split("/").pop() ?? "";
  const basePrice = silverVariant?.price?.amount
    ? parseFloat(silverVariant.price.amount)
    : BASE_UNIT_PRICE;

  // Product structured data. Price is the floor-guarded live Shopify price, so
  // search results can never advertise less than $39.99 (MAP). The MSRP list
  // price is only included while it is above the price.
  const offerPrice = getDisplayUnitPrice(basePrice);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: "Litsaber OG",
    description: campaign?.copy.pdpDescription ?? PDP_DESCRIPTION,
    sku: SILVER_SKU,
    brand: { "@type": "Brand", name: "Litsaber" },
    offers: {
      "@type": "Offer",
      url: "https://getlitsaber.com/shop/litsaber-og",
      priceCurrency: "USD",
      price: offerPrice.toFixed(2),
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      ...(MSRP_UNIT_PRICE > offerPrice
        ? {
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              priceType: "https://schema.org/ListPrice",
              price: MSRP_UNIT_PRICE.toFixed(2),
              priceCurrency: "USD",
            },
          }
        : {}),
    },
  };

  return (
    <div className="pt-navbar py-xl">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <div className="mx-auto w-full justify-center max-w-content pt-xl px-content pb-xl">
        <ProductDisplay
          variantId={silverVariant?.id ?? ""}
          available={available}
          surface="pdp"
          basePrice={basePrice}
        />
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
