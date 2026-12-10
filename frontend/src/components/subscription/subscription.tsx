"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  LineChart,
  MessageSquare,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/Button";
import {
  createCheckoutSession,
  extractCheckoutErrorMessage,
} from "@/lib/api";
import {
  buildPaymentUrl,
  fetchSubscriptionPricing,
  getSubscriptionAmount,
  getSubscriptionCheckoutItemId,
  SubscriptionPlanType,
} from "@/lib/payment";
import { buildLoginRedirectUrl, isAuthRequiredError } from "@/lib/auth";
import { formatCurrency } from "@/lib/formatters";
import { BRAND_NAME } from "@/lib/brand";

type FaqItem = {
  id: string;
  question: string;
  answer: string;
};

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "item-1",
    question: "Is my payment information secure?",
    answer:
      "Payments are processed securely via Stripe Elements. Your card details are tokenized directly in your browser and never touch SVMB servers.",
  },
  {
    id: "item-2",
    question: "Do I need a subscription to book a consultation or buy a meal plan?",
    answer:
      "No. Online consultations and marketplace meal plans are standalone one-time purchases. SVMB Pro is an optional subscription specifically for AI meal photo tracking and Pro insights.",
  },
  {
    id: "item-3",
    question: "What payment methods are supported?",
    answer:
      "We accept major credit and debit cards (such as Visa, Mastercard, and American Express) processed securely through Stripe.",
  },
  {
    id: "item-4",
    question: "How do I manage or ask questions about my billing?",
    answer:
      "You can view your active subscription status, expiration date, and downloadable invoices directly inside your client dashboard, or contact SVMB Support for billing assistance.",
  },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: "AI Meal Estimation",
    desc: "Upload a meal photo to receive editable calorie and macronutrient estimates in seconds.",
  },
  {
    icon: Sparkles,
    title: "SVMB Nutrition Assistant",
    desc: "Get guided platform answers and nutrition workflow assistance whenever you need it.",
  },
  {
    icon: Activity,
    title: "Intake History & Trends",
    desc: "Combine AI scans and manual meal entries inside a unified daily tracker and history log.",
  },
];

export default function SubscriptionPlans() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const highlightedPlan = searchParams?.get("plan");

  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [requiresLoginPrompt, setRequiresLoginPrompt] = useState(false);
  const [checkoutPlan, setCheckoutPlan] =
    useState<SubscriptionPlanType | null>(null);
  const [prices, setPrices] = useState({
    monthly: getSubscriptionAmount("monthly"),
    yearly: getSubscriptionAmount("yearly"),
  });

  useEffect(() => {
    void fetchSubscriptionPricing().then((fetched) => {
      if (fetched) {
        setPrices({
          monthly: fetched.monthly,
          yearly: fetched.yearly,
        });
      }
    });
  }, []);

  const annualBaseline = prices.monthly * 12;
  const yearlySavingsPercent =
    annualBaseline > 0 && prices.yearly < annualBaseline
      ? Math.round(((annualBaseline - prices.yearly) / annualBaseline) * 100)
      : 0;

  const startSubscriptionCheckout = async (planType: SubscriptionPlanType) => {
    if (checkoutPlan !== null) return;
    try {
      setCheckoutPlan(planType);
      setCheckoutError(null);
      setRequiresLoginPrompt(false);
      const session = await createCheckoutSession({
        item_type: "SUBSCRIPTION",
        item_id: getSubscriptionCheckoutItemId(planType),
      });
      router.push(buildPaymentUrl(session.checkout_id));
    } catch (checkoutIssue) {
      if (isAuthRequiredError(checkoutIssue)) {
        setRequiresLoginPrompt(true);
        setCheckoutError(null);
      } else {
        setCheckoutError(
          extractCheckoutErrorMessage(
            checkoutIssue,
            "Failed to initialize subscription checkout. Please try again.",
          ),
        );
      }
    } finally {
      setCheckoutPlan(null);
    }
  };

  return (
    <div className="bg-background pt-28 pb-24 text-foreground">
      <div className="mx-auto max-w-6xl space-y-20 px-6">
        {/* Hero */}
        <section className="mx-auto max-w-3xl space-y-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            {BRAND_NAME} Pricing
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Simple, Transparent <span className="text-brand">Plans</span>
          </h1>
          <p className="mx-auto max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Start with a free {BRAND_NAME} account for manual tracking,
            consultations, and marketplace plans — upgrade to {BRAND_NAME} Pro
            whenever you want AI photo calorie estimation.
          </p>
        </section>

        {/* Pricing Tiers */}
        <section aria-label="Subscription tiers" className="space-y-6">
          <div className="grid items-stretch gap-6 lg:grid-cols-3">
            {/* Starter Free */}
            <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-7 shadow-sm">
              <div>
                <span className="inline-block rounded-full bg-muted px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Starter
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold text-card-foreground">
                  Free Account
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Everything you need to start tracking and exploring
                </p>

                <div className="my-6 border-y border-border py-5">
                  <div className="font-display text-4xl font-bold text-foreground">
                    Free
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    No credit card required
                  </p>
                </div>

                <ul className="mb-8 space-y-3 text-sm text-card-foreground">
                  {[
                    "Manual daily meal & macro tracking",
                    "Book 1-on-1 consultations pay-as-you-go",
                    "Purchase standalone marketplace plans",
                    "Community & nutrition journal access",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button asChild variant="outline" size="lg" className="w-full">
                <Link href="/register">
                  Start Free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>

            {/* Yearly Pro */}
            <div
              className={`flex flex-col justify-between rounded-2xl border-2 bg-card p-7 shadow-sm ${
                highlightedPlan === "monthly"
                  ? "border-border"
                  : "border-brand"
              }`}
            >
              <div>
                <span className="inline-block rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
                  Best Value
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold text-card-foreground">
                  Yearly Pro
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Full AI photo tracking for consistent year-round habits
                </p>

                <div className="my-6 border-y border-border py-5">
                  <div className="font-display text-4xl font-bold tabular-nums text-foreground">
                    {formatCurrency(prices.yearly)}
                    <span className="ml-1 text-sm font-normal text-muted-foreground">
                      / year
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-brand">
                    {yearlySavingsPercent > 0
                      ? `Billed annually — save ${yearlySavingsPercent}% vs monthly`
                      : "Billed once per year"}
                  </p>
                </div>

                <ul className="mb-8 space-y-3 text-sm text-card-foreground">
                  <li className="flex items-start gap-2.5">
                    <Zap className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>AI meal photo calorie & macro estimation</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>Editable AI scan review before logging</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <LineChart className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>Complete calorie & macro intake history</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>All Free Account features included</span>
                  </li>
                </ul>
              </div>

              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => void startSubscriptionCheckout("yearly")}
                disabled={checkoutPlan !== null}
                isLoading={checkoutPlan === "yearly"}
              >
                {checkoutPlan === "yearly"
                  ? "Starting Checkout..."
                  : "Get Yearly Pro"}
              </Button>
            </div>

            {/* Monthly Pro */}
            <div
              className={`flex flex-col justify-between rounded-2xl border bg-card p-7 shadow-sm ${
                highlightedPlan === "monthly"
                  ? "border-2 border-brand"
                  : "border-border"
              }`}
            >
              <div>
                <span className="inline-block rounded-full bg-muted px-3 py-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Flexible
                </span>
                <h2 className="mt-4 font-display text-2xl font-bold text-card-foreground">
                  Monthly Pro
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Month-to-month access to AI meal photo estimation
                </p>

                <div className="my-6 border-y border-border py-5">
                  <div className="font-display text-4xl font-bold tabular-nums text-foreground">
                    {formatCurrency(prices.monthly)}
                    <span className="ml-1 text-sm font-normal text-muted-foreground">
                      / month
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Billed monthly
                  </p>
                </div>

                <ul className="mb-8 space-y-3 text-sm text-card-foreground">
                  <li className="flex items-start gap-2.5">
                    <Zap className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>AI meal photo calorie & macro estimation</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>Editable AI scan review before logging</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <LineChart className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>Complete calorie & macro intake history</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                    <span>All Free Account features included</span>
                  </li>
                </ul>
              </div>

              <Button
                type="button"
                variant="outline"
                size="lg"
                className="w-full"
                onClick={() => void startSubscriptionCheckout("monthly")}
                disabled={checkoutPlan !== null}
                isLoading={checkoutPlan === "monthly"}
              >
                {checkoutPlan === "monthly"
                  ? "Starting Checkout..."
                  : "Get Monthly Pro"}
              </Button>
            </div>
          </div>

          {requiresLoginPrompt ? (
            <div className="mx-auto flex max-w-xl flex-col items-center justify-between gap-3 rounded-xl border border-brand/30 bg-brand/5 p-4 sm:flex-row">
              <p className="text-sm font-medium text-foreground">
                Sign in to your client account to subscribe to {BRAND_NAME} Pro.
              </p>
              <Button asChild size="sm">
                <Link href={buildLoginRedirectUrl("/subscription")}>
                  Sign in / Register
                </Link>
              </Button>
            </div>
          ) : null}

          {checkoutError ? (
            <p role="alert" className="text-center text-sm text-destructive">
              {checkoutError}
            </p>
          ) : null}
        </section>

        {/* What Pro Unlocks */}
        <section className="space-y-8">
          <div className="mx-auto max-w-2xl text-center space-y-2">
            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground">
              What {BRAND_NAME} Pro Unlocks
            </h2>
            <p className="text-sm text-muted-foreground sm:text-base">
              Built to remove friction from day-to-day nutrition awareness.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="flex flex-col items-center rounded-xl border border-border bg-card p-6 text-center space-y-3"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-brand">
                    <Icon className="h-6 w-6" aria-hidden="true" />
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

        {/* Billing FAQ */}
        <section className="mx-auto max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-10 space-y-6">
          <h2 className="text-center font-display text-2xl font-bold text-card-foreground sm:text-3xl">
            Billing & Plan Questions
          </h2>
          <Accordion type="single" collapsible className="w-full space-y-3">
            {FAQ_ITEMS.map((item) => (
              <AccordionItem
                key={item.id}
                value={item.id}
                className="rounded-xl border border-border bg-background px-5"
              >
                <AccordionTrigger className="py-4 text-left hover:no-underline">
                  <span className="text-sm font-semibold text-foreground sm:text-base">
                    {item.question}
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {item.answer}
                  </p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </div>
    </div>
  );
}
