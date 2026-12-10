"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Camera,
  ClipboardCheck,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BRAND_NAME } from "@/lib/brand";

const STEPS = [
  {
    number: "01",
    icon: ClipboardCheck,
    title: "Build your health profile",
    description:
      "Share your goals, biometrics, activity level, diet preferences, and medical context during guided onboarding so your targets match your reality.",
    linkLabel: "Create your account",
    href: "/register",
  },
  {
    number: "02",
    icon: Camera,
    title: "Log meals & follow structured plans",
    description:
      "Estimate calories and macros from meal photos with AI or follow daily nutritionist-designed meal plans right from your dashboard.",
    linkLabel: "Explore AI tracking",
    href: "/services/ai-calorie-estimation",
  },
  {
    number: "03",
    icon: UserCheck,
    title: "Work with certified nutritionists",
    description:
      "Book 1-on-1 video consultations, purchase ready-to-follow protocols from the marketplace, or get a fully custom plan built for you.",
    linkLabel: "Browse consultations",
    href: "/consultations",
  },
];

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="relative z-20 w-full border-t border-border/60 bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            How {BRAND_NAME} Works
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            One coherent path from daily logging to expert care
          </h2>
          <p className="text-base text-muted-foreground leading-relaxed">
            Start with self-guided tracking, add a structured plan, or work directly
            with a certified specialist — everything stays connected in one workspace.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.div
                key={step.number}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
                className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 shadow-xs"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-semibold text-muted-foreground">
                      STEP {step.number}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-border/60">
                  <Link
                    href={step.href}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    {step.linkLabel}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card/70 p-6">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground">
              Want to compare every feature side by side?
            </h3>
            <p className="text-sm text-muted-foreground">
              Visit our Services hub to explore AI estimation, consultations, custom plans, marketplace protocols, and seasonal programs.
            </p>
          </div>
          <Button asChild variant="outline">
            <Link href="/services">
              Open Services Hub
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
