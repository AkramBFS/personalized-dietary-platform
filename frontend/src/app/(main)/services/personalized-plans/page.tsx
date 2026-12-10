import type { Metadata } from "next";
import { ServicePageLayout } from "@/components/services/ServicePageLayout";
import { PersonalizedPlansServiceContent } from "@/components/services/PersonalizedPlansServiceContent";

export const metadata: Metadata = {
  title: "Personalized Dietary Plans",
  description:
    "Custom multi-day nutrition programs authored by certified SVMB nutritionists around your medical history, lifestyle, and goals.",
};

export default function PersonalizedPlansPage() {
  return (
    <ServicePageLayout
      currentSlug="personalized-plans"
      breadcrumbTitle="Personalized Dietary Plans"
    >
      <PersonalizedPlansServiceContent />
    </ServicePageLayout>
  );
}
