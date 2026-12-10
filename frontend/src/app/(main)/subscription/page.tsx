import type { Metadata } from "next";
import { Suspense } from "react";
import SubscriptionPlans from "@/components/subscription/subscription";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Pricing & SVMB Pro",
  description:
    "Compare SVMB Free and SVMB Pro plans for AI-assisted meal calorie estimation and daily nutrition tracking.",
};

export default function SubscriptionPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[60vh] bg-background" />}>
          <SubscriptionPlans />
        </Suspense>
      </main>
      <FooterSection />
    </div>
  );
}
