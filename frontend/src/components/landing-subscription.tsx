"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Zap,
  Sparkles,
  LineChart,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import {
  DEFAULT_SUBSCRIPTION_PRICES,
  fetchSubscriptionPricing,
  getSubscriptionAmount,
} from "@/lib/payment";
import { BRAND_NAME, BRAND_PRO_NAME } from "@/lib/brand";
import { formatCurrency } from "@/lib/formatters";

export default function SubscriptionCards() {
  const [prices, setPrices] = useState({
    monthly: getSubscriptionAmount("monthly"),
    yearly: getSubscriptionAmount("yearly"),
  });

  useEffect(() => {
    let mounted = true;
    fetchSubscriptionPricing()
      .then((live) => {
        if (mounted) {
          setPrices({
            monthly: live.monthly ?? DEFAULT_SUBSCRIPTION_PRICES.monthly,
            yearly: live.yearly ?? DEFAULT_SUBSCRIPTION_PRICES.yearly,
          });
        }
      })
      .catch(() => {
        // Defaults remain active
      });
    return () => {
      mounted = false;
    };
  }, []);

  const annualBaseline = prices.monthly * 12;
  const savingsPct =
    annualBaseline > 0 && prices.yearly < annualBaseline
      ? Math.round(((annualBaseline - prices.yearly) / annualBaseline) * 100)
      : 0;

  return (
    <section
      id="pricing"
      className="relative z-20 w-full border-t border-border/60 bg-background py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3 mb-12">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Pricing
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Simple, transparent pricing
          </h2>
          <p className="text-base text-muted-foreground">
            Start free with manual tracking and marketplace browsing, or upgrade to{" "}
            {BRAND_PRO_NAME} for AI photo calorie estimation.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Free Plan */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="rounded-xl border border-border bg-card p-7 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="mb-6">
                <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground mb-3">
                  Starter
                </span>
                <h3 className="font-display text-2xl font-bold text-foreground">
                  Free Plan
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  For getting started with structured nutrition
                </p>
              </div>

              <div className="mb-6 pb-6 border-b border-border">
                <div className="font-display text-3xl font-bold text-foreground">
                  $0
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Free forever — no card required
                </p>
              </div>

              <ul className="space-y-3.5 mb-8 text-sm text-foreground">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Manual daily calorie &amp; macro logging</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Access to Plan Marketplace &amp; consultations</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Nutrition blog &amp; community reading</span>
                </li>
              </ul>
            </div>

            <Button asChild variant="outline" size="lg" className="w-full">
              <Link href="/register">Start Free</Link>
            </Button>
          </motion.div>

          {/* Yearly Pro */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="rounded-xl border-2 border-primary bg-card p-7 shadow-md flex flex-col justify-between"
          >
            <div>
              <div className="mb-6">
                <span className="inline-block rounded-full bg-primary px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-foreground mb-3">
                  {savingsPct > 0 ? `Best Value · Save ${savingsPct}%` : "Best Value"}
                </span>
                <h3 className="font-display text-2xl font-bold text-foreground">
                  Yearly Pro
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Full AI meal analysis for year-round consistency
                </p>
              </div>

              <div className="mb-6 pb-6 border-b border-border">
                <div className="font-display text-3xl font-bold text-foreground tabular-nums">
                  {formatCurrency(prices.yearly)}
                  <span className="text-sm font-normal text-muted-foreground"> / year</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatCurrency(prices.yearly / 12)} per month billed annually
                </p>
              </div>

              <ul className="space-y-3.5 mb-8 text-sm text-foreground">
                <li className="flex items-start gap-2.5">
                  <Zap className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>AI photo calorie &amp; macro estimation</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Sparkles className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{BRAND_NAME} Assistant nutrition guidance</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <LineChart className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Daily &amp; weekly calorie trend tracking</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MessageSquare className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Full community participation</span>
                </li>
              </ul>
            </div>

            <Button asChild size="lg" className="w-full font-semibold">
              <Link href="/subscription?plan=yearly">Get Yearly Pro</Link>
            </Button>
          </motion.div>

          {/* Monthly Pro */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4, delay: 0.16 }}
            className="rounded-xl border border-border bg-card p-7 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="mb-6">
                <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground mb-3">
                  Flexible
                </span>
                <h3 className="font-display text-2xl font-bold text-foreground">
                  Monthly Pro
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Pay month-to-month with full Pro capabilities
                </p>
              </div>

              <div className="mb-6 pb-6 border-b border-border">
                <div className="font-display text-3xl font-bold text-foreground tabular-nums">
                  {formatCurrency(prices.monthly)}
                  <span className="text-sm font-normal text-muted-foreground"> / month</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Billed monthly via Stripe
                </p>
              </div>

              <ul className="space-y-3.5 mb-8 text-sm text-foreground">
                <li className="flex items-start gap-2.5">
                  <Zap className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>AI photo calorie &amp; macro estimation</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Sparkles className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{BRAND_NAME} Assistant nutrition guidance</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <LineChart className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Daily &amp; weekly calorie trend tracking</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MessageSquare className="size-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Full community participation</span>
                </li>
              </ul>
            </div>

            <Button asChild variant="outline" size="lg" className="w-full">
              <Link href="/subscription?plan=monthly">Get Monthly Pro</Link>
            </Button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
