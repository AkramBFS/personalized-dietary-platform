import type { Metadata } from "next";
import { Suspense } from "react";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";
import PlanMarketplace from "@/components/PlanMarketplace";

export const metadata: Metadata = {
  title: "Plan Marketplace",
  description:
    "Browse nutritionist-authored meal plans and seasonal programs available for standalone purchase on SVMB.",
};

export default function MarketplacePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[60vh] bg-background" />}>
          <PlanMarketplace />
        </Suspense>
      </main>
      <FooterSection />
    </div>
  );
}
