import { MotionProvider } from "@/components/marketing/motion-provider";
import { Hero } from "@/components/marketing/hero";
import { Features } from "@/components/marketing/features";
import { GuidedTour } from "@/components/marketing/guided-tour";
import { BilingualCallout } from "@/components/marketing/bilingual-callout";
import { Pricing } from "@/components/marketing/pricing";
import { Faq } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";

export default function MarketingHome() {
  return (
    <MotionProvider>
      <Hero />
      <Features />
      <GuidedTour />
      <BilingualCallout />
      <Pricing />
      <Faq />
      <FinalCta />
    </MotionProvider>
  );
}
