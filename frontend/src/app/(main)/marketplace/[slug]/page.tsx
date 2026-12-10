import type { Metadata } from "next";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";
import SingleMarketPlacePlanComponent from "@/components/SingleMarketPlacePlanComponent";

export const metadata: Metadata = {
  title: "Meal Plan Details",
  description:
    "Preview schedule details, nutritionist credentials, and pricing for an SVMB meal plan.",
};

export default async function SingleMarketplacePlanPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <SingleMarketPlacePlanComponent slug={slug} />
      </main>
      <FooterSection />
    </div>
  );
}
