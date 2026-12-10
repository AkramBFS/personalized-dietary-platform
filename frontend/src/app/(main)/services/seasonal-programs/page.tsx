import type { Metadata } from "next";
import { ServicePageLayout } from "@/components/services/ServicePageLayout";
import { SeasonalProgramsServiceContent } from "@/components/services/SeasonalProgramsServiceContent";

export const metadata: Metadata = {
  title: "Seasonal Programs",
  description:
    "Standalone meal plans designed for Ramadan fasting, seasonal transitions, and short-term routine shifts on SVMB.",
};

export default function SeasonalProgramsPage() {
  return (
    <ServicePageLayout
      currentSlug="seasonal-programs"
      breadcrumbTitle="Seasonal Programs"
    >
      <SeasonalProgramsServiceContent />
    </ServicePageLayout>
  );
}
