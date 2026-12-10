import type { Metadata } from "next";
import NutritionistRegistrationForm from "@/components/auth/NutritionistRegistrationForm";

export const metadata: Metadata = {
  title: "Nutritionist Application",
  description:
    "Apply as a certified nutritionist to offer 1-on-1 consultations and meal plans on SVMB.",
};

export default function NutritionistRegisterPage() {
  return <NutritionistRegistrationForm />;
}
