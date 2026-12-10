import type { Metadata } from "next";
import FAQPage from "@/components/FaqPage";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about SVMB nutrition consultations, meal plans, AI calorie tracking, and privacy.",
};

export default function FaqPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <FAQPage />
      </main>
      <FooterSection />
    </div>
  );
}
