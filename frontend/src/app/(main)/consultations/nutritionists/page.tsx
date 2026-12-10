import type { Metadata } from "next";
import ChooseNutritionist from "@/components/choosenutritionist";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Choose a Nutritionist",
  description:
    "Compare verified SVMB nutritionists by specialty, languages, ratings, and per-session pricing.",
};

export default function ChooseNutritionistPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <ChooseNutritionist />
      </main>
      <FooterSection />
    </div>
  );
}
