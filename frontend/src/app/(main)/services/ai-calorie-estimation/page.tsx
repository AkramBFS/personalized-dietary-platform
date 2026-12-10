import type { Metadata } from "next";
import { ServicePageLayout } from "@/components/services/ServicePageLayout";
import { AiCalorieServiceContent } from "@/components/services/AiCalorieServiceContent";

export const metadata: Metadata = {
  title: "AI Calorie Estimation",
  description:
    "Upload a meal photo for an editable calorie and macronutrient estimate powered by SVMB Pro.",
};

export default function AiCalorieEstimationPage() {
  return (
    <ServicePageLayout
      currentSlug="ai-calorie-estimation"
      breadcrumbTitle="AI Calorie Estimation"
    >
      <AiCalorieServiceContent />
    </ServicePageLayout>
  );
}
