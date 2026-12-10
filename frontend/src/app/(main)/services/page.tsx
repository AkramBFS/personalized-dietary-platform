import type { Metadata } from "next";
import ServicesHub from "@/components/services";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore SVMB nutrition services: AI calorie estimation, online 1-on-1 consultations, personalized dietary plans, the plan marketplace, and seasonal programs.",
};

export default function ServicesPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <ServicesHub />
      </main>
      <FooterSection />
    </div>
  );
}
