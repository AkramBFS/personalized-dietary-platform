import type { Metadata } from "next";
import BlogPageComponent from "@/components/blogpage";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Nutrition, preventative care, and wellness articles published by the SVMB team.",
};

export default function BlogPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1">
        <BlogPageComponent />
      </main>
      <FooterSection />
    </div>
  );
}
