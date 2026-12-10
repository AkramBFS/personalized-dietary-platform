import type { Metadata } from "next";
import PrivacyPolicy from "@/components/PrivacyPolicy";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How SVMB collects, processes, and protects personal and health data.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <PrivacyPolicy />
      </main>
      <FooterSection />
    </div>
  );
}
