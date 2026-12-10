"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Globe,
  Info,
  Loader2,
  MessageCircle,
  ShoppingCart,
  Star,
  StarHalf,
  Stethoscope,
  UserRound,
} from "lucide-react";
import {
  createCheckoutSession,
  extractCheckoutErrorMessage,
  getMarketplacePlanPreview,
  getNutritionistProfile,
  MarketplaceNutritionistProfile,
  MarketplacePlanDayContent,
  MarketplacePlanDetail,
  parseMarketplacePlanIdFromSlug,
  resolveApiUrl,
} from "@/lib/api";
import { buildPaymentUrl } from "@/lib/payment";
import { buildLoginRedirectUrl, isAuthRequiredError } from "@/lib/auth";
import { formatCurrency } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";

interface PlanProps {
  slug: string;
}

const FALLBACK_PLAN_IMAGE = "/branding/marketplace.png";

function renderStars(rating: number) {
  const normalizedRating = Math.max(0, Math.min(5, Math.round(rating * 2) / 2));
  const stars = [];

  for (let i = 1; i <= 5; i += 1) {
    if (i <= normalizedRating) {
      stars.push(
        <Star key={i} className="h-4 w-4 fill-amber-500 text-amber-500" aria-hidden="true" />,
      );
    } else if (i - 0.5 === normalizedRating) {
      stars.push(
        <StarHalf key={i} className="h-4 w-4 fill-amber-500 text-amber-500" aria-hidden="true" />,
      );
    } else {
      stars.push(
        <Star key={i} className="h-4 w-4 text-muted-foreground/30" aria-hidden="true" />,
      );
    }
  }

  return <div className="flex items-center gap-0.5">{stars}</div>;
}

function mealEntries(day: MarketplacePlanDayContent) {
  return [
    { key: "breakfast", label: "Breakfast", meal: day.breakfast },
    { key: "lunch", label: "Lunch", meal: day.lunch },
    { key: "dinner", label: "Dinner", meal: day.dinner },
    { key: "snacks", label: "Snacks", meal: day.snacks },
  ];
}

export default function SingleMarketPlacePlanComponent({ slug }: PlanProps) {
  const router = useRouter();
  const [plan, setPlan] = useState<MarketplacePlanDetail | null>(null);
  const [nutritionist, setNutritionist] =
    useState<MarketplaceNutritionistProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [requiresLoginPrompt, setRequiresLoginPrompt] = useState(false);
  const [isStartingCheckout, setIsStartingCheckout] = useState(false);
  const detailRequestIdRef = useRef(0);

  const planId = useMemo(() => parseMarketplacePlanIdFromSlug(slug), [slug]);

  const fetchPlan = useCallback(async () => {
    if (!planId) {
      setLoading(false);
      setError("This marketplace plan link is invalid.");
      return;
    }

    const requestId = detailRequestIdRef.current + 1;
    detailRequestIdRef.current = requestId;
    setLoading(true);
    setError(null);

    try {
      const planDetail = await getMarketplacePlanPreview(planId);
      if (requestId !== detailRequestIdRef.current) return;
      setPlan(planDetail);

      try {
        const profile = await getNutritionistProfile(planDetail.nutritionist_id);
        if (requestId !== detailRequestIdRef.current) return;
        setNutritionist(profile);
      } catch (profileError) {
        if (requestId !== detailRequestIdRef.current) return;
        console.error("Failed to load nutritionist profile", profileError);
        setNutritionist(null);
      }
    } catch (fetchError) {
      if (requestId !== detailRequestIdRef.current) return;
      console.error("Failed to fetch marketplace plan", fetchError);
      setPlan(null);
      setNutritionist(null);
      setError("We couldn't load this plan right now.");
    } finally {
      if (requestId !== detailRequestIdRef.current) return;
      setLoading(false);
    }
  }, [planId]);

  useEffect(() => {
    void fetchPlan();
  }, [fetchPlan]);

  const previewDay = plan?.content_json[0] ?? null;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 pt-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <p className="text-sm text-muted-foreground">Loading plan details...</p>
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="mx-auto max-w-xl px-6 pt-32 pb-24">
        <ErrorState
          title="Plan unavailable"
          message={error || "We couldn't find the requested marketplace plan."}
          onRetry={() => void fetchPlan()}
        />
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link href="/marketplace">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Marketplace
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const imageSrc = resolveApiUrl(plan.cover_image_url) ?? FALLBACK_PLAN_IMAGE;
  const providerName =
    nutritionist?.user?.username ||
    nutritionist?.username ||
    plan.nutritionist_username;
  const providerBio =
    nutritionist?.bio || "This nutritionist has not added a public bio yet.";
  const providerCountry =
    plan.country_name || nutritionist?.country_name || "Location not listed";
  const providerSpecialization =
    plan.specialization_name ||
    nutritionist?.specialization_name ||
    "Nutrition Specialist";

  const currentPlanPath =
    typeof window !== "undefined" &&
    window.location.pathname &&
    window.location.pathname !== "/"
      ? `${window.location.pathname}${window.location.search}`
      : `/marketplace/${slug}`;
  const loginRedirectHref = buildLoginRedirectUrl(currentPlanPath);
  const finalRating = Number(plan.rating_avg ?? 0);

  const handlePurchasePlan = async () => {
    if (isStartingCheckout) return;

    try {
      setIsStartingCheckout(true);
      setCheckoutError(null);
      setRequiresLoginPrompt(false);
      const session = await createCheckoutSession({
        item_type: "MEAL_PLAN",
        item_id: plan.id,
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
            "Failed to initialize checkout. Please try again.",
          ),
        );
      }
      setIsStartingCheckout(false);
    }
  };

  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 pt-28 pb-24">
        <div>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-brand"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Plan Marketplace
          </Link>
        </div>

        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {plan.category === "seasonal"
                ? "Seasonal Program"
                : "Nutritionist-Authored Plan"}
            </div>

            <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              {plan.title}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {plan.description}
            </p>

            <div className="flex flex-wrap gap-2.5 text-xs font-medium text-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                {providerSpecialization}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5">
                <Globe className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                {providerCountry}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/60 px-3 py-1.5">
                <Calendar className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                {plan.duration_days} days
              </span>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                One-time Price
              </p>
              <p className="mt-0.5 font-display text-4xl font-bold tabular-nums text-brand">
                {formatCurrency(plan.price)}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={() => void handlePurchasePlan()}
                isLoading={isStartingCheckout}
              >
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                Purchase Plan
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() =>
                  document
                    .getElementById("sample-menu-section")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
              >
                View Sample Menu
              </Button>
            </div>

            {requiresLoginPrompt ? (
              <div
                data-testid="login-to-purchase-prompt"
                className="flex flex-col justify-between gap-3 rounded-xl border border-brand/30 bg-brand/5 p-4 sm:flex-row sm:items-center"
              >
                <p className="text-sm font-medium text-foreground">
                  Log in to purchase this plan
                </p>
                <Link
                  href={loginRedirectHref}
                  className="inline-flex items-center justify-center rounded-lg bg-brand px-4 py-2 text-xs font-bold uppercase tracking-wider text-brand-foreground transition-opacity hover:opacity-90"
                >
                  Log in / Register
                </Link>
              </div>
            ) : null}

            {checkoutError ? (
              <p role="alert" className="text-sm text-destructive">
                {checkoutError}
              </p>
            ) : null}

            <div className="flex items-center gap-3 pt-2">
              {renderStars(finalRating)}
              <span className="text-sm font-medium text-muted-foreground">
                {finalRating > 0
                  ? `${finalRating.toFixed(1)} / 5 rating`
                  : "No reviews yet"}
              </span>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-sm">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-muted">
              <img
                src={imageSrc}
                alt={plan.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Overview + Quick Facts */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-border bg-card p-7 lg:col-span-8 space-y-6">
            <h2 className="font-display text-2xl font-bold text-card-foreground">
              What&apos;s Included
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-brand">
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-card-foreground">
                  Structured Schedule
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {plan.duration_days} days of organized meals, ingredients, and
                  daily instructions accessible inside your SVMB workspace.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-brand">
                  <MessageCircle className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-card-foreground">
                  Included Follow-ups
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Includes {plan.free_consultations_per_week} free consultation
                  {plan.free_consultations_per_week === 1 ? "" : "s"} per week
                  with {providerName}.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:col-span-4">
            <div className="flex items-center gap-4 rounded-2xl border border-brand/25 bg-brand p-6 text-brand-foreground">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-foreground/15">
                <Calendar className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider opacity-85">
                  Duration
                </p>
                <p className="text-2xl font-bold">{plan.duration_days} Days</p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-brand">
                <ShoppingCart className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  One-time Purchase
                </p>
                <p className="text-2xl font-bold tabular-nums text-card-foreground">
                  {formatCurrency(plan.price)}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Provider Card */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-5">
            <div className="flex flex-col items-center justify-center bg-muted/40 p-8 text-center md:col-span-2">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-border bg-accent text-brand">
                <UserRound className="h-8 w-8" aria-hidden="true" />
              </div>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Plan Author
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-foreground">
                {providerName}
              </h2>
            </div>

            <div className="flex flex-col justify-center space-y-5 p-7 md:col-span-3 md:border-l md:border-border">
              <p className="text-base leading-relaxed text-card-foreground">
                {providerBio}
              </p>
              <dl className="grid grid-cols-1 gap-4 border-t border-border pt-4 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Specialization
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {providerSpecialization}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Location
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {providerCountry}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Experience
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {nutritionist?.years_experience !== undefined
                      ? `${nutritionist.years_experience} years`
                      : "Not listed"}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Day 1 Sample Menu */}
        <section
          id="sample-menu-section"
          className="scroll-mt-24 space-y-6 rounded-2xl border border-border bg-muted/20 p-6 sm:p-8"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Sample Menu (Day 1 Preview)
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Public preview displays Day 1. Full multi-day schedules unlock
                immediately after purchase.
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-full border border-brand/25 bg-brand/10 px-3.5 py-1 text-xs font-semibold text-brand">
              Day 1 of {plan.duration_days}
            </span>
          </div>

          {!previewDay ? (
            <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
              No day-by-day preview is available for this plan yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-8">
                {mealEntries(previewDay).map(({ key, label, meal }) => (
                  <div
                    key={key}
                    className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {label}
                        </p>
                        <h3 className="mt-0.5 text-base font-bold text-card-foreground">
                          {meal?.name || `${label} not specified`}
                        </h3>
                      </div>
                      <span className="shrink-0 rounded-full border border-brand/25 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
                        {meal?.calories ? `${meal.calories} kcal` : "0 kcal"}
                      </span>
                    </div>

                    {meal?.notes ? (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {meal.notes}
                      </p>
                    ) : null}

                    <div className="mt-auto pt-2">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Ingredients
                      </p>
                      {!meal?.ingredients?.length ? (
                        <p className="text-xs text-muted-foreground">
                          No ingredients listed.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {meal.ingredients.map((ingredient, index) => (
                            <span
                              key={`${key}-${ingredient.name}-${index}`}
                              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/50 px-2.5 py-1 text-xs text-foreground"
                            >
                              {ingredient.name}
                              <span className="text-muted-foreground">
                                {ingredient.amount} {ingredient.unit}
                              </span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-border bg-card p-6 lg:col-span-4 space-y-5">
                <h3 className="font-display text-xl font-bold text-card-foreground">
                  Day {previewDay.day_index + 1} Guidance
                </h3>

                <div className="rounded-xl border border-border bg-muted/40 p-4">
                  <div className="flex items-start gap-3">
                    <Info
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                        Daily Instructions
                      </h4>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {previewDay.instructions ||
                          "No specific instructions were provided for this day."}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {mealEntries(previewDay).map(({ key, label, meal }) => (
                    <div
                      key={`${key}-summary`}
                      className="rounded-xl border border-border bg-muted/30 p-3.5"
                    >
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {label}
                      </p>
                      <p className="mt-0.5 text-base font-bold tabular-nums text-foreground">
                        {meal?.calories || 0}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          kcal
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
