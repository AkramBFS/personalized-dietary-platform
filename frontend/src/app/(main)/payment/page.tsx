import type { Metadata } from "next";
import { Suspense } from "react";
import PaymentSection from "@/components/payment";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Secure Payment",
  description: "Complete your SVMB order securely via Stripe Checkout.",
};

export default function PaymentPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="min-h-[60vh] bg-background" />}>
          <PaymentSection />
        </Suspense>
      </main>
      <FooterSection />
    </div>
  );
}
