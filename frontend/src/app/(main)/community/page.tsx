import type { Metadata } from "next";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";
import CommunityComponent from "@/components/communitypage";

export const metadata: Metadata = {
  title: "Community",
  description:
    "Connect with SVMB members, share progress, and join evidence-based nutrition discussions.",
};

export default function CommunityPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <CommunityComponent />
      </main>
      <FooterSection />
    </div>
  );
}
