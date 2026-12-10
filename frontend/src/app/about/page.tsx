import type { Metadata } from "next";
import AboutComponent from "@/components/About";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "About SVMB",
  description:
    "Learn about SVMB's mission to combine certified nutritionists, structured meal planning, and AI-assisted calorie tracking.",
};

export default function AboutPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <AboutComponent />
      </main>
      <FooterSection />
    </div>
  );
}
