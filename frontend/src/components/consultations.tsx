"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Activity,
  ArrowRight,
  CalendarCheck,
  Check,
  CheckSquare,
  ClipboardList,
  CreditCard,
  Droplets,
  ListChecks,
  MessageSquare,
  Scale,
  Stethoscope,
  Trophy,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ServiceCrossNav } from "@/components/services/ServiceCrossNav";

const INCLUDES_CARDS = [
  {
    icon: MessageSquare,
    title: "Private 1-on-1 Session",
    desc: "Confidential video conversation covering your lifestyle, health history, eating habits, and practical goals.",
  },
  {
    icon: ClipboardList,
    title: "Optional Custom Plan",
    desc: "Choose advice-only guidance or add a multi-day dietary roadmap tailored to your metrics and preferences.",
  },
  {
    icon: ListChecks,
    title: "Clear Next Steps",
    desc: "Leave every session with structured recommendations and clinical notes accessible inside your dashboard.",
  },
];

const HOW_IT_WORKS = [
  {
    num: "1",
    title: "Choose a Practitioner",
    desc: "Compare verified SVMB nutritionists by specialization, languages, ratings, and transparent session pricing.",
  },
  {
    num: "2",
    title: "Pick an Available Slot",
    desc: "Select an open date and time directly from your nutritionist's live availability calendar.",
  },
  {
    num: "3",
    title: "Meet Online",
    desc: "Join your private video call to discuss your history, challenges, and priorities.",
  },
  {
    num: "4",
    title: "Follow Your Roadmap",
    desc: "Review session notes and follow any assigned custom meal plan right inside your client workspace.",
  },
];

const WHO_FOR = [
  {
    icon: Scale,
    title: "Weight Management",
    desc: "Sustainable strategies built around real routines rather than short-term crash diets.",
  },
  {
    icon: Droplets,
    title: "Hormonal Balance",
    desc: "Nutritional support tailored for PCOS, thyroid considerations, and life transitions.",
  },
  {
    icon: Activity,
    title: "Metabolic Health",
    desc: "Meal structure designed to support steady energy and blood sugar balance.",
  },
  {
    icon: CheckSquare,
    title: "Ongoing Accountability",
    desc: "Direct human check-ins and adjustments as your goals or schedule evolve.",
  },
];

export default function NutritionConsultations() {
  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto max-w-6xl space-y-20 px-6 pt-28 pb-20">
        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
          <div className="space-y-6 md:order-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
              <Stethoscope className="h-3.5 w-3.5" aria-hidden="true" />
              SVMB Online Consultations
            </div>

            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              1-on-1 Nutrition Consultations
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Looking for a personalized meal plan or focused advice from a
              certified nutritionist? Book a private online session with zero
              subscription required.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/consultations/nutritionists"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-6 text-sm font-semibold text-brand-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Book a Consultation"
              >
                Book a Consultation
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Button asChild variant="outline" size="lg">
                <Link href="/services/personalized-plans">
                  About Custom Plans
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative h-[340px] overflow-hidden rounded-2xl border border-border bg-card shadow-sm md:order-1 md:h-[420px]">
            <Image
              alt="Online nutrition consultation session"
              className="object-cover"
              src="/branding/Expert-call.jpg"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
            />
          </div>
        </section>

        {/* What a Consultation Includes */}
        <section className="rounded-2xl border border-border bg-card p-8 sm:p-12 space-y-10">
          <div className="mx-auto max-w-2xl text-center space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-tight text-card-foreground sm:text-4xl">
              What a Consultation Includes
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              A focused, supportive approach to your nutritional health designed
              for steady adherence.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {INCLUDES_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="flex flex-col items-center space-y-3 text-center"
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent text-brand">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-card-foreground">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {card.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How It Works + Who This Is For */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="space-y-8">
            <h2 className="border-b border-border pb-4 font-display text-2xl font-bold text-foreground sm:text-3xl">
              How It Works
            </h2>
            <ol className="space-y-6">
              {HOW_IT_WORKS.map((step, idx) => (
                <li key={step.num} className="flex items-start gap-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ${
                      idx === HOW_IT_WORKS.length - 1
                        ? "bg-brand text-brand-foreground"
                        : "border border-border bg-card text-brand"
                    }`}
                  >
                    {step.num}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-foreground">
                      {step.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex flex-col justify-center rounded-2xl border border-border bg-card p-8 space-y-8">
            <h2 className="font-display text-2xl font-bold text-card-foreground sm:text-3xl">
              Who This Is For
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {WHO_FOR.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-start gap-3">
                    <Icon
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-card-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing & Package Details */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-7 space-y-6">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-brand">
                <CreditCard className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-card-foreground">
                Transparent Rates
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Each nutritionist sets their own consultation rate, displayed
                upfront before you choose a time slot.
              </p>
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link href="/consultations/nutritionists">
                View Nutritionists
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-7 space-y-4">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-brand">
                <CalendarCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-card-foreground">
                No Subscription Needed
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Pay only for the individual consultation you book. No recurring
                membership is required to work with a nutritionist.
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-brand/25 bg-card p-7 space-y-4">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-brand">
                <Trophy className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-bold text-card-foreground">
                Why 1-on-1 Sessions?
              </h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {[
                  "Tailored to your health context",
                  "Actionable, structured goals",
                  "Direct practitioner follow-up",
                ].map((point) => (
                  <li key={point} className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      <ServiceCrossNav currentSlug="online-consultation" />
    </div>
  );
}
