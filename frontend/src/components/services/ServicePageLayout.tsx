import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";
import { ServiceCrossNav } from "./ServiceCrossNav";
import type { ServiceSlug } from "./serviceData";

interface ServicePageLayoutProps {
  currentSlug: ServiceSlug;
  breadcrumbTitle: string;
  children: ReactNode;
}

export function ServicePageLayout({
  currentSlug,
  breadcrumbTitle,
  children,
}: ServicePageLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1 pt-24">
        <div className="mx-auto max-w-6xl px-6 pt-4">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
          >
            <Link
              href="/"
              className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <Link
              href="/services"
              className="transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
            >
              Services
            </Link>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="font-medium text-foreground" aria-current="page">
              {breadcrumbTitle}
            </span>
          </nav>
        </div>

        {children}

        <ServiceCrossNav currentSlug={currentSlug} />
      </main>
      <FooterSection />
    </div>
  );
}
