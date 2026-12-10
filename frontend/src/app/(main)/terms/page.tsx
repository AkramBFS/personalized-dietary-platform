import type { Metadata } from "next";
import Link from "next/link";
import { HeroHeader } from "@/components/layout/navbar";
import FooterSection from "@/components/layout/footer";
import { BRAND_NAME, PRIVACY_EMAIL } from "@/lib/brand";
import { ShieldCheck, FileText, Scale, HelpCircle } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms of Service governing the use of ${BRAND_NAME}.`,
};

const SECTIONS = [
  {
    id: "acceptance",
    title: "1. Acceptance of Terms",
    body: `By accessing or creating an account on ${BRAND_NAME}, you agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree to these terms, please do not use the platform.`,
  },
  {
    id: "wellness-notice",
    title: "2. Informational & Nutritional Guidance",
    body: `${BRAND_NAME} provides AI-assisted calorie estimation, structured meal plans, and access to certified nutritionists. AI meal estimates are approximate and intended for nutritional awareness, not medical diagnosis or emergency care. Always consult a licensed physician regarding medical conditions.`,
  },
  {
    id: "accounts",
    title: "3. Accounts & Practitioner Verification",
    body: `You are responsible for keeping your account credentials secure and providing accurate profile details. Practitioners applying to join ${BRAND_NAME} must submit authentic credentials subject to administrative verification prior to offering consultations or publishing plans.`,
  },
  {
    id: "payments",
    title: "4. Payments, Subscriptions & Consultations",
    body: `Purchases of meal plans, consultations, and ${BRAND_NAME} Pro subscriptions are processed securely through Stripe. Prices are shown clearly prior to confirmation. Please contact support for billing inquiries or scheduling assistance.`,
  },
  {
    id: "community",
    title: "5. Community Standards",
    body: `Community posts and comments are subject to moderation. Users must not post misleading medical claims, harassment, spam, or content that violates applicable laws. ${BRAND_NAME} reserves the right to remove content or suspend accounts that violate these guidelines.`,
  },
  {
    id: "privacy",
    title: "6. Data & Privacy",
    body: `Your personal health inputs, meal logs, and session records are handled in accordance with our Privacy Policy. You may reach out regarding privacy or legal inquiries at ${PRIVACY_EMAIL}.`,
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-background text-foreground">
      <HeroHeader />
      <main className="flex-1 pt-24 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-4 border-b border-border pb-8">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
              <Scale className="size-3.5" aria-hidden="true" />
              Legal
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
              Terms of Service
            </h1>
            <p className="text-base text-muted-foreground max-w-2xl">
              Clear rules covering how {BRAND_NAME} works for clients and certified nutritionists.
            </p>
          </div>

          <div className="grid gap-6">
            {SECTIONS.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="rounded-xl border border-border bg-card p-6 shadow-xs space-y-2.5"
              >
                <h2 className="text-lg font-semibold text-foreground">{section.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{section.body}</p>
              </section>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/40 p-6">
            <div className="flex items-center gap-3">
              <FileText className="size-5 text-primary shrink-0" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                Looking for how we protect your health data or have questions?
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/privacypolicy"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                Privacy Policy
              </Link>
              <Link
                href="/faq"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                <HelpCircle className="size-4" aria-hidden="true" />
                Help &amp; FAQ
              </Link>
            </div>
          </div>
        </div>
      </main>
      <FooterSection />
    </div>
  );
}
