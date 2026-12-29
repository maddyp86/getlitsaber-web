import type { Metadata } from "next";
import Link from "next/link";
import { getLitsaberOffers } from "@/lib/shopify/queries";
import ProductDisplay from "@/components/product/ProductDisplay";
import ComparisonTable from "@/components/product/ComparisonTable";
import ProductAccordion from "@/components/product/ProductAccordion";
import SeeItWork from "@/components/product/SeeItWork";
import ActionVideos from "@/components/product/v2/ActionVideos";
import GalleryV2 from "@/components/product/v2/GalleryV2";
import LifestyleStrip from "@/components/product/v2/LifestyleStrip";
import TechSpecs from "@/components/product/v2/TechSpecs";
import { ACTION_HEADING, POLICY_ITEMS, V2_COMPARISON_ROWS, V2_DESCRIPTION } from "@/components/product/v2/content";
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
  const { offers } = await getLitsaberOffers();

  return (
    <div className="pt-navbar pb-xl">
      <div className="mx-auto w-full max-w-content pt-xl px-content pb-xl">
        <ProductDisplay
          offers={offers}
          surface="pdp"
          showPills={false}
          gallery={<GalleryV2 />}
          details={
            <div className="flex flex-col items-start gap-5">
              <h3 className="font-body text-[25px] font-bold text-text-primary leading-normal">{DESCRIPTION_HEADING}</h3>
              <p className="font-body text-body-sm text-text-secondary">{V2_DESCRIPTION}</p>
              <p className="font-body text-body-sm text-text-secondary">
                {AGE_NOTICE}{" "}
                <Link href="/policies/age-policy" className="underline underline-offset-2 hover:text-accent-cyan">
                  Age policy
                </Link>
              </p>
            </div>
          }
        />
      </div>

      {/* The gallery carries the feature story. Nothing below repeats it. */}
      <div className="mx-auto mt-16 flex w-full max-w-content flex-col gap-24 px-content">
        <div className="flex flex-col gap-12 lg:gap-20">
          <SeeItWork heading={ACTION_HEADING} />
          <ActionVideos />
        </div>
        <LifestyleStrip />
        <ComparisonTable rows={V2_COMPARISON_ROWS} />
        <div className="mx-auto w-full max-w-[900px]">
          <TechSpecs />
          <ProductAccordion items={POLICY_ITEMS} />
        </div>
      </div>
    </div>
  );
}
