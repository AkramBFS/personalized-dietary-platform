import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Heart,
  Sparkles,
  Stethoscope,
  Target,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";

const ASSESSMENT_FACTORS = [
  {
    icon: Stethoscope,
    title: "Medical & health history",
    description:
      "Accounts for documented conditions, intolerances, and dietary restrictions recorded in your profile.",
  },
  {
    icon: Target,
    title: "Metabolic & body-composition goals",
    description:
      "Calorie and macronutrient targets calibrated around your activity level, baseline metrics, and pace.",
  },
  {
    icon: Calendar,
    title: "Daily routine & preferences",
    description:
      "Meal timing, cooking simplicity, and food preferences structured to match your actual week.",
  },
  {
    icon: Heart,
    title: "Long-term sustainability",
    description:
      "Built for steady adherence rather than restrictive short-term crash templates.",
  },
];

const DELIVERY_STEPS = [
  {
    step: "01",
    icon: UserCheck,
    title: "Complete your SVMB health profile",
    description:
      "During client onboarding you capture your physical baseline, goals, eating preferences, allergies, and medical context once.",
  },
  {
    step: "02",
    icon: Stethoscope,
    title: "Meet your nutritionist 1-on-1",
    description:
      "Book an online consultation with a verified practitioner who reviews your profile and discusses your day-to-day constraints.",
  },
  {
    step: "03",
    icon: ClipboardCheck,
    title: "Follow your plan inside SVMB",
    description:
      "Your multi-day plan is published directly to your Client Meal Plans workspace with structured meals, ingredient lists, and daily check-offs.",
  },
];

export function PersonalizedPlansServiceContent() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16 space-y-20">
      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent/60 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Included with 1-on-1 Consultations
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Personalized Dietary Plans
          </h1>

          <p className="text-lg leading-relaxed text-muted-foreground max-w-2xl">
            Nutrition built around your health history, daily routine, and
            preferences. Created by a certified SVMB nutritionist following a
            consultation so every day feels achievable.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link href="/consultations">
                Book a Consultation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/register">Create Client Account</Link>
            </Button>
          </div>
        </div>

        {/* Workspace Preview Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h2 className="text-base font-semibold text-card-foreground">
                  Inside Your Plan Workspace
                </h2>
                <p className="text-xs text-muted-foreground">
                  Illustrative structure of a custom client plan
                </p>
              </div>
              <FileText className="h-5 w-5 text-brand" aria-hidden="true" />
            </div>

            <div className="space-y-3">
              {[
                {
                  slot: "Breakfast",
                  detail: "Tailored portion & protein balance for your morning schedule",
                },
                {
                  slot: "Lunch & Dinner",
                  detail: "Ingredient-level meals matched to your dietary preferences",
                },
                {
                  slot: "Snacks & Hydration",
                  detail: "Optional between-meal structure and daily completion tracking",
                },
              ].map((row) => (
                <div
                  key={row.slot}
                  className="rounded-xl border border-border bg-muted/40 p-4"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {row.slot}
                  </div>
                  <p className="mt-1.5 text-sm text-card-foreground">
                    {row.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What Personalized Plans Incorporate */}
      <section aria-labelledby="plan-factors-heading" className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Clinical & Lifestyle Inputs
          </p>
          <h2
            id="plan-factors-heading"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Built around more than a calorie number
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {ASSESSMENT_FACTORS.map((factor) => {
            const Icon = factor.icon;
            return (
              <div
                key={factor.title}
                className="flex items-start gap-4 rounded-xl border border-border bg-card p-6"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-brand">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-semibold text-card-foreground">
                    {factor.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {factor.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Step Process */}
      <section aria-labelledby="plan-process-heading" className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            How You Receive Your Plan
          </p>
          <h2
            id="plan-process-heading"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            Three steps from onboarding to daily execution
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {DELIVERY_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-border bg-card p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-brand">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    STEP {item.step}
                  </span>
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

      {/* CTA Banner */}
      <section className="rounded-2xl border border-border bg-card p-8 md:p-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2 max-w-xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-card-foreground">
            Start with a 1-on-1 nutrition consultation
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Compare verified SVMB nutritionists, review their specialties and
            languages, and schedule your initial session. Prefer a ready-made
            protocol first? Explore the Plan Marketplace.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Button asChild>
            <Link href="/consultations">
              Find a Nutritionist
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/marketplace">Browse Ready-Made Plans</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
