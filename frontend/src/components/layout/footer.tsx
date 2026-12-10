"use client";

import Link from "next/link";
import React from "react";
import { ArrowRight } from "lucide-react";
import { Logo } from "./logo";
import { Button } from "@/components/ui/Button";
import { BRAND_NAME } from "@/lib/brand";

const footerLinks = {
  services: [
    { title: "All Services", href: "/services" },
    { title: "AI Calorie Estimation", href: "/services/ai-calorie-estimation" },
    { title: "Online Consultations", href: "/consultations" },
    { title: "Personalized Plans", href: "/services/personalized-plans" },
    { title: "Plan Marketplace", href: "/marketplace" },
    { title: "Seasonal Programs", href: "/services/seasonal-programs" },
  ],
  resources: [
    { title: "Pricing & Plans", href: "/subscription" },
    { title: "Nutrition Blog", href: "/blog" },
    { title: "Community", href: "/community" },
    { title: "Help & FAQ", href: "/faq" },
  ],
  company: [
    { title: "About SVMB", href: "/about" },
    { title: "Privacy Policy", href: "/privacypolicy" },
    { title: "Terms of Service", href: "/terms" },
    { title: "Join as a Nutritionist", href: "/register/nutritionist" },
  ],
};

export default function FooterSection() {
  return (
    <footer className="relative z-10 w-full border-t border-border bg-card/50 text-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              href="/"
              aria-label={`${BRAND_NAME} home`}
              className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Logo />
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
              {BRAND_NAME} combines AI-assisted meal tracking with certified nutritionist
              consultations and structured dietary plans built for real-life consistency.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button asChild size="sm">
                <Link href="/register">
                  Get Started
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/subscription">View Pricing</Link>
              </Button>
            </div>
          </div>

          {/* Services */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">
              Services
            </h3>
            <ul className="space-y-2.5 text-sm">
              {footerLinks.services.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources */}
          <div className="lg:col-span-2">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">
              Resources
            </h3>
            <ul className="space-y-2.5 text-sm">
              {footerLinks.resources.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="lg:col-span-3">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground">
              Company
            </h3>
            <ul className="space-y-2.5 text-sm">
              {footerLinks.company.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-primary"
                  >
                    {link.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            © {new Date().getFullYear()} {BRAND_NAME}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/privacypolicy" className="hover:text-primary transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-primary transition-colors">
              Terms of Service
            </Link>
            <Link href="/faq" className="hover:text-primary transition-colors">
              Help &amp; FAQ
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
