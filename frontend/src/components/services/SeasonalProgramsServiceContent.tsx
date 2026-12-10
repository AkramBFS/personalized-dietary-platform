import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Moon,
  Sun,
  Target,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

const SEASONAL_SCENARIOS = [
  {
    icon: Moon,
    title: "Ramadan Fasting Protocols",
    description:
      "Structured suhoor, iftar, and post-tarawih meal spacing designed to support hydration, steady energy, and protein intake during fasting hours.",
  },
  {
    icon: Sun,
    title: "Summer & Winter Phases",
    description:
      "Seasonal adjustments reflecting changes in appetite, hydration needs, produce availability, and outdoor training schedules.",
  },
  {
    icon: Target,
    title: "Short-Term Routine Shifts",
    description:
      "Time-bounded programs for busy travel stretches, post-holiday resets, or focused multi-week consistency blocks.",
  },
];

const HOW_SEASONAL_WORKS = [
  "Published directly in the SVMB Plan Marketplace as standalone plans",
  "Authored and reviewed by verified nutrition professionals",
  "One-time purchase with no recurring subscription required",
  "Accessible day-by-day inside your Client Meal Plans workspace",
];

export function SeasonalProgramsServiceContent() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16 space-y-20">
      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent/60 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Standalone Marketplace Plans
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Seasonal Programs
          </h1>

          <p className="text-lg leading-relaxed text-muted-foreground max-w-2xl">
            Nutrition adapted to the moment. Time-specific meal plans designed
            to give you calm structure during periods when your daily schedule,
            fasting windows, or routines naturally shift.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link href="/marketplace?tab=seasonal">
                Explore Seasonal Plans
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/marketplace">Browse Full Marketplace</Link>
            </Button>
          </div>
        </div>

        {/* Visual Card */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
              <img
                src="/branding/marketplace.png"
                alt="SVMB seasonal and structured meal plan preview"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="space-y-3 p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
                <Clock className="h-4 w-4" aria-hidden="true" />
                Built for Real Schedule Shifts
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Every seasonal protocol organizes meal timing around the rhythm
                of that period — so you spend less energy improvising meals and
                more time staying consistent.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Scenarios */}
      <section aria-labelledby="seasonal-scenarios-heading" className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Designed Around
          </p>
          <h2
            id="seasonal-scenarios-heading"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Focused programs for key moments of the year
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {SEASONAL_SCENARIOS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-border bg-card p-6 space-y-4"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-brand">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-semibold text-card-foreground">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* What's Included + CTA */}
      <section className="grid gap-8 rounded-2xl border border-border bg-card p-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold tracking-tight text-card-foreground">
            Simple standalone access
          </h2>
          <ul className="space-y-3">
            {HOW_SEASONAL_WORKS.map((point) => (
              <li key={point} className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="text-sm leading-relaxed text-card-foreground">
                  {point}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-6 lg:col-span-5">
          <h3 className="text-base font-semibold text-foreground">
            Find a seasonal plan in the Marketplace
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Filter available plans for Ramadan, seasonal resets, or browse the
            entire nutritionist-authored library.
          </p>
          <div className="flex flex-col gap-2.5">
            <Button asChild className="w-full">
              <Link href="/marketplace?tab=seasonal">
                View Seasonal Plans
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/consultations">Want a Custom Fasting Plan?</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
