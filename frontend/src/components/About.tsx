"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BRAND_NAME } from "@/lib/brand";

const CHALLENGE_AREAS = [
  "Hormonal factors such as thyroid conditions, insulin resistance, and PCOS",
  "Metabolic conditions and chronic dietary constraints",
  "Postpartum nutrition and recovery transitions",
  "High-stress schedules, burnout, and inconsistent routines",
  "Lack of accessible, evidence-based dietary guidance",
];

const CORE_PILLARS = [
  {
    index: "01",
    title: "Online Consultations",
    desc: "Book private 1-on-1 sessions with certified nutritionists worldwide — tailored to your medical history, lifestyle, and goals.",
    href: "/consultations",
  },
  {
    index: "02",
    title: "AI-Assisted Calorie Tracking",
    desc: "Upload a photo of your meal for automated ingredient recognition and approximate macro estimation to build lasting food awareness.",
    href: "/services/ai-calorie-estimation",
  },
  {
    index: "03",
    title: "Structured & Seasonal Plans",
    desc: "Follow nutritionist-authored protocols, custom plans, and seasonal programs such as Ramadan fasting with clear day-by-day structure.",
    href: "/marketplace",
  },
  {
    index: "04",
    title: "Education & Community",
    desc: "Learn through nutrition articles and connect with peers in a moderated, evidence-based community space.",
    href: "/community",
  },
];

const AUDIENCE_TAGS = [
  "Weight management support",
  "Diabetes & insulin resistance",
  "PCOS & thyroid nutrition",
  "Postpartum recovery",
  "Busy professionals",
  "Hormonal health",
  "Sustainable habit builders",
];

const PLATFORM_ROLES = [
  {
    num: "01",
    role: "Clients",
    desc: "Track daily intake, follow structured meal plans, manage health profiles, and collaborate with verified nutritionists.",
  },
  {
    num: "02",
    role: "Certified Nutritionists",
    desc: "Manage schedules, conduct 1-on-1 video consultations, author custom client plans, and publish protocols to the marketplace.",
  },
  {
    num: "03",
    role: "AI Vision Pipeline",
    desc: "Assists with everyday meal estimation from photos while keeping every ingredient and gram quantity editable before saving.",
  },
];

export default function AboutComponent() {
  return (
    <div className="bg-background pt-28 pb-24 text-foreground">
      <div className="mx-auto max-w-6xl space-y-24 px-6">
        {/* Hero */}
        <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
          <div className="space-y-5 lg:col-span-7">
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand">
              <Circle className="h-2 w-2 fill-brand" aria-hidden="true" />
              About {BRAND_NAME}
            </p>
            <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Redefining <span className="text-brand">Personalized</span>{" "}
              Nutrition.
            </h1>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              {BRAND_NAME} brings certified nutritionists, structured meal
              planning, and AI-assisted calorie tracking into one cohesive
              workspace.
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              We focus on sustainable, realistic lifestyle habits by recognizing
              that nutrition is shaped by metabolic health, hormones, culture,
              and everyday schedules — never one-size-fits-all templates.
            </p>
          </div>
        </section>

        {/* Why SVMB Exists */}
        <section className="grid grid-cols-1 gap-10 border-t border-border pt-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-bold leading-tight text-foreground sm:text-4xl lg:sticky lg:top-28">
              Why <span className="text-brand">{BRAND_NAME}</span> Exists
            </h2>
          </div>
          <div className="space-y-8 lg:col-span-7">
            <p className="text-lg leading-relaxed text-foreground">
              Lasting nutrition progress is rarely solved by willpower alone.
              Many people struggle despite repeated efforts because generic
              trackers ignore real physiological and lifestyle factors.
            </p>
            <ul className="divide-y divide-border rounded-xl border border-border bg-card">
              {CHALLENGE_AREAS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3.5 px-5 py-4 text-sm text-card-foreground sm:text-base"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Core Pillars */}
        <section className="space-y-8 border-t border-border pt-16">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-brand">
                What We Offer
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-foreground sm:text-4xl">
                Core Pillars
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              Combining human clinical supervision with practical digital tools
              so every user can choose the level of support they need.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {CORE_PILLARS.map((offer) => (
              <Link
                key={offer.index}
                href={offer.href}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-7 transition-colors hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs font-semibold tracking-widest text-brand">
                    {offer.index}
                  </span>
                  <h3 className="font-display text-2xl font-bold text-card-foreground group-hover:text-brand transition-colors">
                    {offer.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {offer.desc}
                  </p>
                </div>
                <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  Explore
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Who It Is Built For */}
        <section className="rounded-2xl border border-border bg-card p-8 sm:p-10 space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Who We Serve
            </p>
            <h2 className="font-display text-2xl font-bold text-card-foreground sm:text-3xl">
              Designed for people seeking balance, structure, and longevity
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {AUDIENCE_TAGS.map((target) => (
              <span
                key={target}
                className="rounded-full border border-border bg-muted/50 px-4 py-2 text-sm font-medium text-foreground"
              >
                {target}
              </span>
            ))}
          </div>
        </section>

        {/* How the Platform Connects */}
        <section className="space-y-8 border-t border-border pt-16">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Platform Design
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-foreground sm:text-4xl">
              How {BRAND_NAME} Works Together
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {PLATFORM_ROLES.map((item) => (
              <div
                key={item.num}
                className="rounded-xl border border-border bg-card p-6 space-y-3"
              >
                <span className="font-mono text-2xl font-bold text-brand/70">
                  {item.num}
                </span>
                <h3 className="text-xl font-bold text-card-foreground">
                  {item.role}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing Vision CTA */}
        <section className="grid grid-cols-1 gap-8 rounded-2xl border border-border bg-card p-8 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold leading-tight text-card-foreground sm:text-3xl">
              Bridging professional nutrition care with accessible daily tools
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Whether you want structured self-tracking, a ready-made plan, or
              ongoing 1-on-1 clinical coaching, {BRAND_NAME} adapts to your
              goals.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/services">
                  Explore Services
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/register">Create Free Account</Link>
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-6 lg:col-span-5 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-brand">
              Important Medical Notice
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {BRAND_NAME} supports everyday dietary awareness and connects you
              with certified nutrition professionals. Automated AI meal
              estimates are approximate and do not replace clinical diagnosis or
              medical treatment.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
