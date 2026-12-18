"use client";

import UnifiedHeroSection from "@/components/ai/aidetection";
import ContentSection from "@/components/content";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import SubscriptionCards from "@/components/landing-subscription";
import FAQsSection from "@/components/faqs";
import CallToAction from "@/components/calltoaction";
import FooterSection from "@/components/layout/footer";
import { HeroHeader } from "@/components/layout/navbar";
import HeroBleedBridge from "@/components/landing/HeroBleedBridge";
import HeroGlTransition from "@/components/landing/HeroGlTransition";

export default function HomePage() {
  return (
    <div className="selection:bg-primary/25 selection:text-foreground min-h-dvh overflow-x-clip bg-background">
      <HeroHeader isLanding />
      <HeroGlTransition />

      <main>
        {/* Section 1 (Kept & polished): Scroll-to-play AI meal video -> interactive layered burger */}
        <UnifiedHeroSection />

        {/* Fallback smootherstep fog bridge (automatically hidden when WebGL HeroGlTransition is ready) */}
        <HeroBleedBridge />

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
