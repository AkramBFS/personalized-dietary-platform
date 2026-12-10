import type { Metadata } from "next";
import SingleBlogPostPageComponent from "@/components/SingleBlogPostPageComponent";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Article",
  description: "Read nutrition and wellness guidance on the SVMB Blog.",
};

export default async function SingleBlogPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <SingleBlogPostPageComponent slug={slug} />
      </main>
      <FooterSection />
    </div>
  );
}
