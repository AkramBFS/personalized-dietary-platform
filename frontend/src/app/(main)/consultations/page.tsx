import type { Metadata } from "next";
import NutritionConsultations from "@/components/consultations";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Online Consultations",
  description:
    "Book 1-on-1 online nutrition consultations with certified SVMB practitioners — no subscription required.",
};

export default function ConsultationPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <NutritionConsultations />
      </main>
      <FooterSection />
    </div>
  );
}
