import type { Metadata } from "next";
import { Suspense } from "react";
import RegistrationFlow from "@/components/auth/Registration-Flow";

export const metadata: Metadata = {
  title: "Create Client Account",
  description:
    "Complete your personalized health profile to create your SVMB client account.",
};

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegistrationFlow />
    </Suspense>
  );
}
