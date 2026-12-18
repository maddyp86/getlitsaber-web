import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import StatBar from "@/components/home/StatBar";
import StickyBuyBar from "@/components/product/StickyBuyBar";
import BeSeen from "@/components/home/BeSeen/BeSeen";
import ThreeModes from "@/components/home/ThreeModes/ThreeModes";
import PartyVideo from "@/components/home/PartyVideo/PartyVideo";
import UnderTheHood from "@/components/home/UnderTheHood/UnderTheHood";
import LightMeetsVapor from "@/components/home/LightMeetsVapor/LightMeetsVapor";
import WhereItLives from "@/components/home/WhereItLives/WhereItLives";
import CommonQuestions from "@/components/home/CommonQuestions/CommonQuestions";
import WhatWereShipping from "@/components/home/WhatWereShipping/WhatWereShipping";
import EditionsSection from "@/components/home/Editions/EditionsSection";
import ProductDisplay from "@/components/product/ProductDisplay";
import HomepageEngagementTracker from "@/components/home/HomepageEngagementTracker";
import WhatCustomersSay from "@/components/home/WhatCustomersSay/WhatCustomersSay";
import WholesaleCTABanner from "@/components/home/WholesaleCTABanner/WholesaleCTABanner";
import EmailSignupBanner from "@/components/global/EmailSignupBanner/EmailSignupBanner";
import { getLitsaberOffers } from "@/lib/shopify/queries";
import LazyMount from "@/components/primitives/LazyMount";
import HolidayHero from "@/components/home/HolidayHero/HolidayHero";
import { getActiveCampaign } from "@/lib/campaign/getActiveCampaign";

export const metadata: Metadata = {
  title: "Litsaber — The Interactive 510 Battery",
};

export default async function HomePage() {
  // Holiday hero or the regular hero: one switch (lib/campaign). The regular
  // <Hero /> is untouched and comes back the moment the campaign is off.
  const [campaign, { offers }] = await Promise.all([getActiveCampaign(), getLitsaberOffers()]);
  // Buy UI shows when Shopify says a pack can be sold (always in local dev).
  const single = offers.find((o) => o.id === "single") ?? offers[0];

  return (
    <>
      <HomepageEngagementTracker />
      {campaign ? <HolidayHero /> : <Hero />}
      <StatBar />
      {/* Below-the-fold sections are lazy-mounted: each renders only as it nears
          the viewport and unmounts once well past, so the full heavy DOM never
          exists at once. This keeps peak memory low and fixes the mobile OOM
          crash. */}
          <LazyMount minHeight="300vh">
            <BeSeen />
          </LazyMount>
          <LazyMount minHeight="1800px" id="three-modes">
            <ThreeModes />
          </LazyMount>
          <LazyMount minHeight="480px">
            <PartyVideo />
          </LazyMount>
          <LazyMount minHeight="900px">
            <UnderTheHood />
          </LazyMount>
          <LazyMount minHeight="600px">
            <LightMeetsVapor />
          </LazyMount>
          <LazyMount minHeight="850px">
            <WhereItLives />
          </LazyMount>
          <LazyMount minHeight="800px">
            <CommonQuestions />
          </LazyMount>
          <LazyMount minHeight="1200px">
            <WhatWereShipping>
              <EditionsSection />
              <ProductDisplay offers={offers} surface="homepage_buy" />
            </WhatWereShipping>
          </LazyMount>
          <LazyMount minHeight="800px">
            <WhatCustomersSay />
          </LazyMount>
          <LazyMount minHeight="400px">
            <EmailSignupBanner />
          </LazyMount>
          <LazyMount minHeight="400px">
            <WholesaleCTABanner />
          </LazyMount>
      {/* Mobile homepage buy bar: slides up once the hero's Get Yours scrolls
          away and hides again at the buy section. Replaced an inline strip under
          the stat bar that read as a bolted-on card in the hero band. */}
      {single.available && (
        <StickyBuyBar offer={single} source="home_strip" detailsHref="/shop/litsaber-og" />
      )}
    </>
  );
}
