"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  Crown,
  Loader2,
  Shield,
  Sparkles,
  XCircle,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  ClientSubscriptionStatus,
  getClientSubscriptionStatus,
} from "@/lib/client";
import {
  createCheckoutSession,
  extractCheckoutErrorMessage,
} from "@/lib/api";
import {
  buildPaymentUrl,
  fetchSubscriptionPricing,
  getSubscriptionAmount,
  getSubscriptionCheckoutItemId,
} from "@/lib/payment";
import { formatCurrency, formatDate } from "@/lib/formatters";
import { BRAND_NAME } from "@/lib/brand";

const FEATURES_LIST = [
  { label: "Manual Calorie & Macro Tracking", proOnly: false },
  { label: "Marketplace Plans & 1-on-1 Consultations", proOnly: false },
  { label: "Community & Nutrition Journal", proOnly: false },
  { label: "AI Meal Photo Estimation", proOnly: true },
  { label: "Editable AI Scan Review", proOnly: true },
  { label: "Full Historical Intake Tracking", proOnly: true },
];

function getIsSubscriptionActive(
  status: ClientSubscriptionStatus | null,
): boolean {
  const subscription = status?.subscription;
  if (!subscription) return status?.is_premium ?? false;

  const expiryTime = subscription.end_date
    ? new Date(subscription.end_date).getTime()
    : null;
  const hasExpired =
    expiryTime !== null &&
    !Number.isNaN(expiryTime) &&
    expiryTime <= Date.now();

  if (subscription.end_date) {
    return Boolean(
      status?.is_premium && subscription.status === "active" && !hasExpired,
    );
  }
  return Boolean(status?.is_premium && subscription.status === "active");
}

export default function SubscriptionPage() {
  const router = useRouter();
  const [subscriptionStatus, setSubscriptionStatus] =
    useState<ClientSubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "yearly">(
    "yearly",
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [prices, setPrices] = useState({
    monthly: getSubscriptionAmount("monthly"),
    yearly: getSubscriptionAmount("yearly"),
  });

  const loadSubscription = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [status, fetchedPricing] = await Promise.all([
        getClientSubscriptionStatus(),
        fetchSubscriptionPricing().catch(() => null),
      ]);
      setSubscriptionStatus(status);
      if (fetchedPricing) {
        setPrices({
          monthly: fetchedPricing.monthly,
          yearly: fetchedPricing.yearly,
        });
      }
    } catch (err) {
      console.error("Failed to load subscription", err);
      setLoadError("Could not load your subscription status. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSubscription();
  }, [loadSubscription]);

  const annualBaseline = prices.monthly * 12;
  const savingsPct =
    annualBaseline > 0 && prices.yearly < annualBaseline
      ? Math.round(((annualBaseline - prices.yearly) / annualBaseline) * 100)
      : 0;

  const handlePurchaseClick = (plan: "monthly" | "yearly") => {
    setSelectedPlan(plan);
    setModalError(null);
    setShowPaymentModal(true);
  };

  const confirmPurchase = async () => {
    setIsProcessing(true);
    setModalError(null);
    try {
      const session = await createCheckoutSession({
        item_type: "SUBSCRIPTION",
        item_id: getSubscriptionCheckoutItemId(selectedPlan),
      });
      setShowPaymentModal(false);
      router.push(buildPaymentUrl(session.checkout_id));
    } catch (err) {
      const message = extractCheckoutErrorMessage(
        err,
        "Failed to initialize checkout. Please try again.",
      );
      setModalError(message);
      toast.error(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const subscription = subscriptionStatus?.subscription ?? null;
  const isSubscriptionActive = useMemo(
    () => getIsSubscriptionActive(subscriptionStatus),
    [subscriptionStatus],
  );
  const subscriptionBadge = subscription
    ? isSubscriptionActive
      ? subscription.status
      : "expired"
    : "free";

  const planName = useMemo(() => {
    if (!isSubscriptionActive) return "Free";
    return subscription?.plan_type
      ? `${subscription.plan_type[0].toUpperCase()}${subscription.plan_type.slice(1)} Pro`
      : `${BRAND_NAME} Pro`;
  }, [isSubscriptionActive, subscription?.plan_type]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-brand" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <ErrorState
          title="Subscription details unavailable"
          message={loadError}
          onRetry={() => void loadSubscription()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="My Subscription"
        description={`View your current ${BRAND_NAME} plan status and Pro feature access.`}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="shadow-xs md:col-span-2">
          <CardHeader className="border-b border-border pb-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                    isSubscriptionActive
                      ? "bg-amber-500/15 text-amber-500"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <Crown className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <CardTitle className="text-card-foreground">
                    {planName} Plan
                  </CardTitle>
                  <CardDescription>
                    {isSubscriptionActive
                      ? `${BRAND_NAME} Pro features unlocked`
                      : "Core free account features"}
                  </CardDescription>
                </div>
              </div>
              <StatusBadge status={subscriptionBadge} />
            </div>
          </CardHeader>

          <CardContent className="pt-5 space-y-5">
            <div>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Included Features
              </h2>
              <ul className="space-y-2.5">
                {FEATURES_LIST.map((feature) => {
                  const included = !feature.proOnly || isSubscriptionActive;
                  return (
                    <li key={feature.label} className="flex items-center gap-3">
                      {included ? (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                      ) : (
                        <XCircle
                          className="h-4 w-4 shrink-0 text-muted-foreground/50"
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`text-sm ${
                          included
                            ? "font-medium text-foreground"
                            : "text-muted-foreground"
                        }`}
                      >
                        {feature.label}
                      </span>
                      {!included ? (
                        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          Pro
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>

            {isSubscriptionActive ? (
              <div className="grid grid-cols-2 gap-4 border-t border-border pt-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">Started</p>
                  <p className="font-semibold text-foreground">
                    {subscription?.start_date
                      ? formatDate(subscription.start_date)
                      : "Not set"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Active Until</p>
                  <p className="font-semibold text-foreground">
                    {subscription?.end_date
                      ? formatDate(subscription.end_date)
                      : "Not set"}
                  </p>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="h-fit shadow-xs">
          <CardContent className="space-y-4 p-6">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              {BRAND_NAME} Pro Highlights
            </h2>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="flex items-start gap-2.5">
                <Zap className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <p>Photo-based AI meal recognition and macro estimation</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <p>Editable ingredient weights before logging to your day</p>
              </div>
              <div className="flex items-start gap-2.5">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <p>Transparent billing receipts stored in Client Invoices</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {!isSubscriptionActive ? (
        <section className="space-y-5 pt-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">
              Upgrade to {BRAND_NAME} Pro
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose monthly flexibility or annual savings.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="flex flex-col justify-between">
              <CardHeader>
                <CardTitle className="text-lg">Monthly Pro</CardTitle>
                <CardDescription>Flexible month-to-month access</CardDescription>
                <div className="pt-3 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-bold tabular-nums text-foreground">
                    {formatCurrency(prices.monthly)}
                  </span>
                  <span className="text-sm text-muted-foreground">/ month</span>
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => handlePurchaseClick("monthly")}
                >
                  Choose Monthly Pro
                </Button>
              </CardContent>
            </Card>

            <Card className="relative flex flex-col justify-between border-2 border-brand">
              <span className="absolute right-4 top-4 rounded-full bg-brand/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                Best Value
              </span>
              <CardHeader>
                <CardTitle className="text-lg">Yearly Pro</CardTitle>
                <CardDescription>
                  {savingsPct > 0
                    ? `Save ${savingsPct}% compared to monthly billing`
                    : "Annual billing"}
                </CardDescription>
                <div className="pt-3 flex items-baseline gap-1">
                  <span className="font-display text-3xl font-bold tabular-nums text-foreground">
                    {formatCurrency(prices.yearly)}
                  </span>
                  <span className="text-sm text-muted-foreground">/ year</span>
                </div>
              </CardHeader>
              <CardContent>
                <Button
                  type="button"
                  className="w-full"
                  onClick={() => handlePurchaseClick("yearly")}
                >
                  Upgrade to Yearly Pro
                </Button>
              </CardContent>
            </Card>
          </div>
        </section>
      ) : null}

      {/* Radix Checkout Confirmation Dialog */}
      <Dialog
        open={showPaymentModal}
        onOpenChange={(open) => {
          if (!open && !isProcessing) setShowPaymentModal(false);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-brand">
                <CreditCard className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <DialogTitle>Confirm Upgrade</DialogTitle>
                <DialogDescription>
                  Proceed to secure Stripe checkout for {BRAND_NAME} Pro.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Selected Plan</span>
              <span className="font-semibold capitalize text-foreground">
                {selectedPlan} Pro
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-2.5 text-base">
              <span className="font-semibold text-foreground">Total Due</span>
              <span className="font-bold tabular-nums text-brand">
                {formatCurrency(prices[selectedPlan])}
              </span>
            </div>
          </div>

          {modalError ? (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
            >
              {modalError}
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isProcessing}
              onClick={() => setShowPaymentModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void confirmPurchase()}
              isLoading={isProcessing}
            >
              Continue to Checkout
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
