import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLitsaberOffers } from "@/lib/shopify/queries";
import ProductDisplay from "@/components/product/ProductDisplay";
import ComparisonTable from "@/components/product/ComparisonTable";
import ProductAccordion from "@/components/product/ProductAccordion";
import FeatureSections from "@/components/product/v2/FeatureSections";
import { V2_ACCORDION_ITEMS, V2_COMPARISON_ROWS, V2_DESCRIPTION, V2_GALLERY } from "@/components/product/v2/content";
import { DESCRIPTION_HEADING } from "@/components/product/productdisplay.content";
import { AGE_NOTICE } from "@/lib/productSpecs";

// Prototype of the redesigned product page. Not linked, not in the sitemap,
// not indexed, and without Product structured data. The live page is
// /shop/litsaber-og.
export const metadata: Metadata = {
  title: "Litsaber OG (redesign prototype)",
  robots: { index: false, follow: false },
};

export default async function PDPV2Page() {
  // Previews only: placeholders, unconfirmed specs and copy pending ad review.
  if (process.env.VERCEL_ENV === "production") notFound();

  const { offers } = await getLitsaberOffers();

  return (
    <div className="pt-navbar pb-xl">
      <div className="mx-auto w-full max-w-content pt-xl px-content pb-xl">
        <ProductDisplay
          offers={offers}
          surface="pdp"
          galleryItems={V2_GALLERY}
          details={
            <div className="flex flex-col items-start gap-5">
              <h3 className="font-body text-[25px] font-bold text-text-primary leading-normal">{DESCRIPTION_HEADING}</h3>
              <p className="font-body text-body-sm text-text-secondary">{V2_DESCRIPTION}</p>
              <p className="font-body text-body-sm text-text-secondary">{AGE_NOTICE}</p>
            </div>
          }
        />
      </div>

      <FeatureSections />

      <div className="mx-auto w-full max-w-content px-content mt-24">
        <ComparisonTable rows={V2_COMPARISON_ROWS} />
      </div>
      <div className="mx-auto w-full max-w-[900px] px-content mt-24">
        <ProductAccordion items={V2_ACCORDION_ITEMS} />
      </div>
    </div>
  );
}
