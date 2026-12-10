"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Cpu,
  Info,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { hasAccessToken } from "@/lib/auth";
import { getClientSubscriptionStatus } from "@/lib/client/service";

const WORKFLOW_STEPS = [
  {
    step: "01",
    icon: Camera,
    title: "Capture or upload your meal",
    description:
      "Take a photo on your phone or drop an image from your device. Supported formats include JPEG, PNG, and WebP up to 10 MB.",
  },
  {
    step: "02",
    icon: Cpu,
    title: "Automated food & macro recognition",
    description:
      "SVMB's vision pipeline identifies visible ingredients, estimates portion weights, and calculates approximate calories, protein, carbs, and fats.",
  },
  {
    step: "03",
    icon: SlidersHorizontal,
    title: "Review, adjust, and save",
    description:
      "Every detected food item stays editable before saving. Adjust gram weights to recalculate macros automatically, then log to your daily total.",
  },
];

const KEY_BENEFITS = [
  "Build day-to-day awareness of portions and macronutrient balance",
  "Log mixed meals faster than searching every single ingredient manually",
  "Combine photo scans with manual entries inside the same daily tracker",
  "Review historical intake trends from your SVMB client dashboard",
];

export function AiCalorieServiceContent() {
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      if (!hasAccessToken()) return;
      try {
        const status = await getClientSubscriptionStatus();
        if (active) setIsPremium(Boolean(status.is_premium));
      } catch {
        // Unauthenticated or non-client role; fall back to public CTA
      }
    }
    void checkStatus();
    return () => {
      active = false;
    };
  }, []);

  const primaryHref = isPremium
    ? "/client/calorie-tracker?tab=ai"
    : "/subscription";
  const primaryLabel = isPremium
    ? "Open AI Calorie Tracker"
    : "Unlock with SVMB Pro";

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 md:py-16 space-y-20">
      {/* Hero */}
      <section className="grid items-center gap-12 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent/60 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            SVMB Pro Feature
          </div>

          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            AI Calorie Estimation
          </h1>

          <p className="text-lg leading-relaxed text-muted-foreground max-w-2xl">
            Turn a single meal photo into a structured calorie and macronutrient
            estimate. Designed to make consistent tracking realistic outside of
            strict meal-prep routines.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button asChild size="lg">
              <Link href={primaryHref}>
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            {!isPremium && (
              <Button asChild variant="outline" size="lg">
                <Link href="/register">Create a Free Account</Link>
              </Button>
            )}
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <p>
              AI meal estimates are approximate and intended for everyday
              nutritional awareness, not medical diagnosis or clinical dosing.
            </p>
          </div>
        </div>

        {/* Visual preview card */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/branding/final-frame.jpeg"
                alt="Layered meal illustration demonstrating SVMB ingredient and macronutrient breakdown"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="space-y-4 p-6">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="text-sm font-semibold text-card-foreground">
                  Editable Scan Review
                </span>
                <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-brand">
                  Pro Workflow
                </span>
              </div>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Each detected item displays estimated grams, calories, protein,
                carbs, and fats. You confirm or adjust quantities before
                anything is written to your daily log.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Workflow */}
      <section aria-labelledby="ai-workflow-heading" className="space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            How It Works
          </p>
          <h2
            id="ai-workflow-heading"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
          >
            From meal photo to verified daily log in three steps
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {WORKFLOW_STEPS.map((item) => {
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

      {/* Benefits + Pairing Callout */}
      <section className="grid gap-8 rounded-2xl border border-border bg-card p-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <h2 className="font-display text-2xl font-bold tracking-tight text-card-foreground">
            Built for everyday consistency
          </h2>
          <ul className="space-y-3">
            {KEY_BENEFITS.map((benefit) => (
              <li key={benefit} className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="text-sm leading-relaxed text-card-foreground">
                  {benefit}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-6 lg:col-span-5">
          <h3 className="text-base font-semibold text-foreground">
            Ready to try AI meal tracking?
          </h3>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Manual calorie logging is included with every free SVMB client
            account. Upgrade to SVMB Pro whenever you want unlimited photo-based
            AI meal scans.
          </p>
          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            <Button asChild className="w-full">
              <Link href={primaryHref}>
                {primaryLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link href="/consultations">Need 1-on-1 Coaching Instead?</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
