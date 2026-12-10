"use client";

import UnifiedHeroSection from "@/components/ai/aidetection";
import ContentSection from "@/components/content";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import SubscriptionCards from "@/components/landing-subscription";
import FAQsSection from "@/components/faqs";
import CallToAction from "@/components/calltoaction";
import FooterSection from "@/components/layout/footer";
import { HeroHeader } from "@/components/layout/navbar";
import ScrollProgressIndicator from "@/components/layout/ScrollProgressIndicator";

export default function HomePage() {
  return (
    <div className="selection:bg-primary/25 selection:text-foreground min-h-dvh overflow-x-clip bg-background">
      <HeroHeader isLanding />
      <ScrollProgressIndicator />

      <main>
        {/* Section 1 (Kept & polished): Scroll-to-play AI meal video -> interactive layered burger */}
        <UnifiedHeroSection />

        {/* Clean CSS gradient transition bridging Hero canvas into Section 2 (zero empty void) */}
        <div
          aria-hidden="true"
          className="relative z-20 h-20 -mt-20 w-full pointer-events-none bg-gradient-to-b from-transparent to-background"
        />

        {/* Section 2 (Kept & polished): 3-panel right-to-left Services + Certified Nutritionist Staff showcase */}
        <ContentSection />

        {/* Sections 3–6 (Redone): Clean, deliberate vertical editorial flow with zero chaotic overlaps */}
        <HowItWorksSection />
        <SubscriptionCards />
        <FAQsSection />
        <CallToAction />
      </main>

      <FooterSection />
    </div>
  );
}
