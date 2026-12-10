"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { DollarSign, Info, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { BRAND_NAME } from "@/lib/brand";
import { DEFAULT_SUBSCRIPTION_PRICES } from "@/lib/payment";
import { formatCurrency } from "@/lib/formatters";
import {
  getAdminSubscriptionPricing,
  updateAdminSubscriptionPricing,
} from "@/lib/admin/service";

export default function AdminSubscriptionsPage() {
  const [monthlyPrice, setMonthlyPrice] = useState<string>("");
  const [yearlyPrice, setYearlyPrice] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const loadPricing = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const pricing = await getAdminSubscriptionPricing();
      setMonthlyPrice(
        String(pricing?.monthly ?? DEFAULT_SUBSCRIPTION_PRICES.monthly),
      );
      setYearlyPrice(
        String(pricing?.yearly ?? DEFAULT_SUBSCRIPTION_PRICES.yearly),
      );
    } catch {
      setError(
        "We couldn't load live subscription pricing from the server. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPricing();
  }, [loadPricing]);

  const savingsSummary = useMemo(() => {
    const m = parseFloat(monthlyPrice);
    const y = parseFloat(yearlyPrice);
    if (Number.isNaN(m) || Number.isNaN(y) || m <= 0 || y <= 0) return null;
    const annualized = m * 12;
    if (y >= annualized) return null;
    const pct = Math.round(((annualized - y) / annualized) * 100);
    return { saved: annualized - y, pct };
  }, [monthlyPrice, yearlyPrice]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMonthly = parseFloat(monthlyPrice);
    const parsedYearly = parseFloat(yearlyPrice);

    if (Number.isNaN(parsedMonthly) || parsedMonthly < 0) {
      toast.error("Please enter a valid non-negative monthly price.");
      return;
    }
    if (Number.isNaN(parsedYearly) || parsedYearly < 0) {
      toast.error("Please enter a valid non-negative yearly price.");
      return;
    }

    setIsSaving(true);
    try {
      await updateAdminSubscriptionPricing({
        monthly: parsedMonthly,
        yearly: parsedYearly,
      });
      toast.success("Live subscription pricing updated.");
    } catch {
      toast.error("Could not save subscription prices. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const confirmReset = async () => {
    setIsResetting(true);
    try {
      await updateAdminSubscriptionPricing({
        monthly: DEFAULT_SUBSCRIPTION_PRICES.monthly,
        yearly: DEFAULT_SUBSCRIPTION_PRICES.yearly,
      });
      setMonthlyPrice(String(DEFAULT_SUBSCRIPTION_PRICES.monthly));
      setYearlyPrice(String(DEFAULT_SUBSCRIPTION_PRICES.yearly));
      toast.success("Subscription pricing reset to platform defaults.");
      setIsResetConfirmOpen(false);
    } catch {
      toast.error("Could not reset prices on the server. Please try again.");
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <PageHeader
        title="Subscription Pricing"
        description={`Configure the live monthly and annual rates for ${BRAND_NAME} Pro memberships.`}
      />

      {isLoading ? (
        <Skeleton className="h-72 w-full rounded-2xl" />
      ) : error ? (
        <ErrorState
          title="Could not load subscription pricing"
          message={error}
          onRetry={() => void loadPricing()}
        />
      ) : (
        <div className="space-y-6">
          <Card className="border-border shadow-xs">
            <form onSubmit={handleSave}>
              <CardHeader>
                <CardTitle>Global {BRAND_NAME} Pro Rates</CardTitle>
                <CardDescription>
                  Changes saved here immediately update the prices shown on the
                  landing page, subscription page, and Stripe checkout for new
                  subscribers.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="monthly-price">
                      Monthly Plan Price (USD)
                    </Label>
                    <div className="relative">
                      <DollarSign
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        id="monthly-price"
                        type="number"
                        min="0"
                        step="0.01"
                        className="pl-9"
                        placeholder={String(DEFAULT_SUBSCRIPTION_PRICES.monthly)}
                        value={monthlyPrice}
                        onChange={(e) => setMonthlyPrice(e.target.value)}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Billed per month for monthly subscribers.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="yearly-price">
                      Annual Plan Price (USD)
                    </Label>
                    <div className="relative">
                      <DollarSign
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        id="yearly-price"
                        type="number"
                        min="0"
                        step="0.01"
                        className="pl-9"
                        placeholder={String(DEFAULT_SUBSCRIPTION_PRICES.yearly)}
                        value={yearlyPrice}
                        onChange={(e) => setYearlyPrice(e.target.value)}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {savingsSummary
                        ? `Saves subscribers ${formatCurrency(savingsSummary.saved)}/year (${savingsSummary.pct}% off monthly).`
                        : "Billed annually for yearly subscribers."}
                    </p>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-border bg-muted/20 pt-5 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving || isResetting}
                  onClick={() => setIsResetConfirmOpen(true)}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Reset to Defaults
                </Button>
                <Button
                  type="submit"
                  disabled={isSaving || isResetting}
                  isLoading={isSaving}
                >
                  {!isSaving ? (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  Save Live Pricing
                </Button>
              </CardFooter>
            </form>
          </Card>

          <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-brand"
              aria-hidden="true"
            />
            <div className="space-y-1 text-muted-foreground">
              <p className="font-semibold text-foreground">
                Live server configuration
              </p>
              <p>
                These rates are stored on the {BRAND_NAME} backend and take
                effect immediately across public pricing cards and new checkout
                sessions. Default fallback rates are{" "}
                {formatCurrency(DEFAULT_SUBSCRIPTION_PRICES.monthly)}/month and{" "}
                {formatCurrency(DEFAULT_SUBSCRIPTION_PRICES.yearly)}/year.
              </p>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={isResetConfirmOpen}
        onOpenChange={(open) => {
          if (!open && !isResetting) setIsResetConfirmOpen(false);
        }}
        title="Reset live pricing to defaults?"
        description={`This will immediately update live ${BRAND_NAME} Pro pricing on the server to ${formatCurrency(DEFAULT_SUBSCRIPTION_PRICES.monthly)}/month and ${formatCurrency(DEFAULT_SUBSCRIPTION_PRICES.yearly)}/year.`}
        confirmLabel="Reset Pricing"
        variant="destructive"
        isLoading={isResetting}
        onConfirm={() => void confirmReset()}
      />
    </div>
  );
}
