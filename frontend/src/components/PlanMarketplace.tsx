"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Calendar,
  Filter,
  Leaf,
  Loader2,
  MessageSquare,
  Search,
  ShoppingBag,
  Star,
} from "lucide-react";
import {
  buildMarketplacePlanHref,
  getMarketplacePlans,
  MarketplacePlanListItem,
  resolveApiUrl,
} from "@/lib/api";
import {
  bootstrapLookups,
  getSpecializations,
  LookupItem,
} from "@/lib/lookups";
import { useDebounce } from "@/hooks/use-debounce";
import { formatCurrency } from "@/lib/formatters";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { ServiceCrossNav } from "@/components/services/ServiceCrossNav";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const REGULAR_PAGE_SIZE = 9;
const SEASONAL_PAGE_SIZE = 12;
const SEASONAL_LIMIT = 6;

type SortOption = "newest" | "rating_desc" | "price_asc" | "price_desc";

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: "newest", label: "Newest" },
  { value: "rating_desc", label: "Top Rated" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

const FALLBACK_CARD_IMAGE = "/branding/marketplace.png";

function isSeasonalPlan(plan: MarketplacePlanListItem) {
  return plan.category === "seasonal";
}

function formatDuration(days: number) {
  return `${days} Day${days === 1 ? "" : "s"}`;
}

function planMatchesSearch(plan: MarketplacePlanListItem, query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return [
    plan.title,
    plan.description,
    plan.specialization_name,
    plan.nutritionist_username,
  ]
    .filter(Boolean)
    .some((value) => value!.toLowerCase().includes(normalized));
}

function PlanCard({
  plan,
  compact = false,
}: {
  plan: MarketplacePlanListItem;
  compact?: boolean;
}) {
  const imageSrc = resolveApiUrl(plan.cover_image_url) ?? FALLBACK_CARD_IMAGE;
  const href = buildMarketplacePlanHref(plan);
  const badgeText = isSeasonalPlan(plan)
    ? "Seasonal"
    : plan.specialization_name || "Nutrition Plan";
  const finalRating = Number(plan.rating_avg ?? 0);

  return (
    <Link
      href={href}
      className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      id={`${compact ? "seasonal" : "plan"}-card-${plan.id}`}
    >
      <article className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-colors hover:border-brand/50">
        <div
          className={`relative overflow-hidden bg-muted ${compact ? "h-44" : "h-52"}`}
        >
          <Image
            alt={plan.title}
            className="object-cover transition-transform duration-500 group-hover:scale-105"
            src={imageSrc}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          <div className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-border bg-card/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-foreground backdrop-blur-sm">
            {isSeasonalPlan(plan) ? (
              <Leaf className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            ) : (
              <BadgeCheck className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
            )}
            {badgeText}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="mb-2.5 flex items-start justify-between gap-3">
            <h3 className="line-clamp-2 text-lg font-bold leading-snug text-card-foreground group-hover:text-brand transition-colors">
              {plan.title}
            </h3>
            <span className="shrink-0 text-base font-bold tabular-nums text-brand">
              {formatCurrency(plan.price)}
            </span>
          </div>

          <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {plan.description}
          </p>

          <div className="mb-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-brand shrink-0" aria-hidden="true" />
              <span>{formatDuration(plan.duration_days)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5 text-brand shrink-0" aria-hidden="true" />
              <span>
                {plan.free_consultations_per_week} free consult
                {plan.free_consultations_per_week === 1 ? "" : "s"}/wk
              </span>
            </div>
          </div>

          <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-card-foreground">
                {plan.nutritionist_username}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {plan.specialization_name || "Certified Nutritionist"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Star
                className="h-4 w-4 fill-amber-500 text-amber-500"
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-muted-foreground">
                {finalRating > 0 ? finalRating.toFixed(1) : "New"}
              </span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default function PlanMarketplace() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams?.get("tab") === "seasonal" ? "seasonal" : "all";

  const [activeTab, setActiveTab] = useState<"all" | "seasonal">(initialTab);
  const [regularPlans, setRegularPlans] = useState<MarketplacePlanListItem[]>(
    [],
  );
  const [seasonalPlans, setSeasonalPlans] = useState<MarketplacePlanListItem[]>(
    [],
  );
  const [specializations, setSpecializations] = useState<LookupItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpecialization, setSelectedSpecialization] = useState("all");
  const [minPriceInput, setMinPriceInput] = useState("");
  const [maxPriceInput, setMaxPriceInput] = useState("");
  const [sortOption, setSortOption] = useState<SortOption>("newest");
  const [nextRegularPage, setNextRegularPage] = useState(1);
  const [hasMoreRegular, setHasMoreRegular] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isSeasonalLoading, setIsSeasonalLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const regularPlansRef = useRef<MarketplacePlanListItem[]>([]);
  const nextRegularPageRef = useRef(1);
  const regularRequestIdRef = useRef(0);
  const seasonalRequestIdRef = useRef(0);

  const debouncedMinPrice = useDebounce(minPriceInput, 350);
  const debouncedMaxPrice = useDebounce(maxPriceInput, 350);

  const parsedSpecializationId =
    selectedSpecialization !== "all"
      ? Number(selectedSpecialization)
      : undefined;
  const parsedMinPrice =
    debouncedMinPrice && Number.isFinite(Number(debouncedMinPrice))
      ? Number(debouncedMinPrice)
      : undefined;
  const parsedMaxPrice =
    debouncedMaxPrice && Number.isFinite(Number(debouncedMaxPrice))
      ? Number(debouncedMaxPrice)
      : undefined;

  useEffect(() => {
    setActiveTab(searchParams?.get("tab") === "seasonal" ? "seasonal" : "all");
  }, [searchParams]);

  useEffect(() => {
    regularPlansRef.current = regularPlans;
  }, [regularPlans]);

  useEffect(() => {
    nextRegularPageRef.current = nextRegularPage;
  }, [nextRegularPage]);

  useEffect(() => {
    const loadSpecializations = async () => {
      await bootstrapLookups();
      setSpecializations(getSpecializations());
    };
    void loadSpecializations();
  }, []);

  const loadRegularPlans = useCallback(
    async (reset: boolean) => {
      const requestId = regularRequestIdRef.current + 1;
      regularRequestIdRef.current = requestId;
      const startingPage = reset ? 1 : nextRegularPageRef.current;
      let pageToFetch = startingPage;
      let lastKnownTotalPages = startingPage;
      let didFindRegularPlans = false;
      const accumulated = reset ? [] : [...regularPlansRef.current];
      const knownIds = new Set(accumulated.map((plan) => plan.id));

      if (reset) {
        setIsInitialLoading(true);
      } else {
        setIsLoadingMore(true);
      }
      setError(null);

      try {
        while (!didFindRegularPlans) {
          const payload = await getMarketplacePlans({
            page: pageToFetch,
            page_size: REGULAR_PAGE_SIZE,
            specialization_id: parsedSpecializationId,
            min_price: parsedMinPrice,
            max_price: parsedMaxPrice,
            sort: sortOption,
          });

          lastKnownTotalPages = Math.max(
            1,
            Math.ceil(payload.count / REGULAR_PAGE_SIZE),
          );

          const newRegularPlans = payload.results.filter(
            (plan) => !isSeasonalPlan(plan) && !knownIds.has(plan.id),
          );

          if (newRegularPlans.length > 0) {
            accumulated.push(...newRegularPlans);
            newRegularPlans.forEach((plan) => knownIds.add(plan.id));
            didFindRegularPlans = true;
          }

          if (pageToFetch >= lastKnownTotalPages) break;
          pageToFetch += 1;
        }

        if (requestId !== regularRequestIdRef.current) return;

        setRegularPlans(accumulated);
        setNextRegularPage(pageToFetch + 1);
        setHasMoreRegular(pageToFetch < lastKnownTotalPages);
      } catch (loadError) {
        if (requestId !== regularRequestIdRef.current) return;
        console.error("Failed to load marketplace plans", loadError);
        setError(
          "We couldn't load marketplace plans right now. Please try again shortly.",
        );
        if (reset) {
          setRegularPlans([]);
          setHasMoreRegular(false);
        }
      } finally {
        if (requestId !== regularRequestIdRef.current) return;
        setIsInitialLoading(false);
        setIsLoadingMore(false);
      }
    },
    [parsedMaxPrice, parsedMinPrice, parsedSpecializationId, sortOption],
  );

  useEffect(() => {
    setRegularPlans([]);
    setNextRegularPage(1);
    setHasMoreRegular(false);
    void loadRegularPlans(true);
  }, [loadRegularPlans]);

  useEffect(() => {
    const loadSeasonalPlans = async () => {
      const requestId = seasonalRequestIdRef.current + 1;
      seasonalRequestIdRef.current = requestId;
      setIsSeasonalLoading(true);

      try {
        const collected: MarketplacePlanListItem[] = [];
        const knownIds = new Set<number>();
        let page = 1;
        let totalPages = 1;

        while (collected.length < SEASONAL_LIMIT && page <= totalPages) {
          const payload = await getMarketplacePlans({
            page,
            page_size: SEASONAL_PAGE_SIZE,
            sort: "newest",
          });

          totalPages = Math.max(
            1,
            Math.ceil(payload.count / SEASONAL_PAGE_SIZE),
          );

          for (const plan of payload.results) {
            if (!isSeasonalPlan(plan) || knownIds.has(plan.id)) continue;
            collected.push(plan);
            knownIds.add(plan.id);
            if (collected.length >= SEASONAL_LIMIT) break;
          }

          page += 1;
        }

        if (requestId !== seasonalRequestIdRef.current) return;
        setSeasonalPlans(collected);
      } catch (loadError) {
        if (requestId !== seasonalRequestIdRef.current) return;
        console.error("Failed to load seasonal marketplace plans", loadError);
        setSeasonalPlans([]);
      } finally {
        if (requestId !== seasonalRequestIdRef.current) return;
        setIsSeasonalLoading(false);
      }
    };

    void loadSeasonalPlans();
  }, []);

  const visibleRegularPlans = useMemo(
    () => regularPlans.filter((plan) => planMatchesSearch(plan, searchQuery)),
    [regularPlans, searchQuery],
  );

  const visibleSeasonalPlans = useMemo(
    () => seasonalPlans.filter((plan) => planMatchesSearch(plan, searchQuery)),
    [seasonalPlans, searchQuery],
  );

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedSpecialization("all");
    setMinPriceInput("");
    setMaxPriceInput("");
    setSortOption("newest");
  };

  return (
    <div className="bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-6 pt-28 pb-20">
        {/* Hero */}
        <section className="grid grid-cols-1 items-center gap-10 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-10 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-brand">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              SVMB Plan Marketplace
            </span>

            <h1 className="font-display text-4xl font-bold leading-tight tracking-tight text-foreground sm:text-5xl">
              Curated <span className="text-brand">Clinical</span> Nutrition
              Plans
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Ready-to-follow meal protocols created by certified SVMB
              nutritionists. Purchase once — no subscription required.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#regular-marketplace-plans"
                id="explore-plans-btn"
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-btn-primary px-6 text-sm font-semibold text-button-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Explore Plans
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <Button asChild variant="outline" size="lg">
                <Link href="/consultations">Want 1-on-1 Coaching?</Link>
              </Button>
            </div>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-muted lg:col-span-6">
            <Image
              alt="Nutritious prepared meals available through SVMB plans"
              className="object-cover"
              src="/branding/marketplace.png"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </section>

        {/* Category Tabs */}
        <div
          id="regular-marketplace-plans"
          className="scroll-mt-24 space-y-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {activeTab === "seasonal"
                  ? "Seasonal Programs"
                  : "Browse Approved Plans"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground sm:text-base">
                {activeTab === "seasonal"
                  ? "Time-specific standalone plans for Ramadan fasting and seasonal routine shifts."
                  : "Filter nutritionist-authored protocols by specialty, budget, and rating."}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Marketplace plan categories"
              className="inline-flex w-fit rounded-lg border border-border bg-muted p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "all"}
                onClick={() => setActiveTab("all")}
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === "all"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                All Plans
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "seasonal"}
                onClick={() => setActiveTab("seasonal")}
                className={`inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                  activeTab === "seasonal"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Leaf className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                Seasonal Programs
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-card-foreground">
              <Filter className="h-4 w-4 text-brand" aria-hidden="true" />
              Filter Plans
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
              <div className="xl:col-span-2">
                <label
                  htmlFor="marketplace-search"
                  className="mb-1.5 block text-xs font-semibold text-foreground"
                >
                  Search
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="marketplace-search"
                    className="h-10 pl-9"
                    placeholder="Title, goal, or nutritionist..."
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                  />
                </div>
              </div>

              {activeTab === "all" ? (
                <>
                  <div>
                    <label
                      htmlFor="marketplace-spec"
                      className="mb-1.5 block text-xs font-semibold text-foreground"
                    >
                      Specialization
                    </label>
                    <Select
                      value={selectedSpecialization}
                      onValueChange={setSelectedSpecialization}
                    >
                      <SelectTrigger
                        id="marketplace-spec"
                        className="h-10 w-full bg-background"
                      >
                        <SelectValue placeholder="All specializations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All specializations</SelectItem>
                        {specializations.map((specialization) => (
                          <SelectItem
                            key={specialization.id}
                            value={String(specialization.id)}
                          >
                            {specialization.name ||
                              specialization.label ||
                              specialization.value ||
                              `Specialization ${specialization.id}`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label
                      htmlFor="marketplace-min-price"
                      className="mb-1.5 block text-xs font-semibold text-foreground"
                    >
                      Min Price ($)
                    </label>
                    <Input
                      id="marketplace-min-price"
                      type="number"
                      min="0"
                      step="1"
                      className="h-10"
                      placeholder="0"
                      value={minPriceInput}
                      onChange={(event) => setMinPriceInput(event.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="marketplace-max-price"
                      className="mb-1.5 block text-xs font-semibold text-foreground"
                    >
                      Max Price ($)
                    </label>
                    <Input
                      id="marketplace-max-price"
                      type="number"
                      min="0"
                      step="1"
                      className="h-10"
                      placeholder="200"
                      value={maxPriceInput}
                      onChange={(event) => setMaxPriceInput(event.target.value)}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="marketplace-sort"
                      className="mb-1.5 block text-xs font-semibold text-foreground"
                    >
                      Sort By
                    </label>
                    <Select
                      value={sortOption}
                      onValueChange={(value) =>
                        setSortOption(value as SortOption)
                      }
                    >
                      <SelectTrigger
                        id="marketplace-sort"
                        className="h-10 w-full bg-background"
                      >
                        <SelectValue placeholder="Newest" />
                      </SelectTrigger>
                      <SelectContent>
                        {SORT_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </>
              ) : null}
            </div>
          </div>

          {/* Primary Tab Grid */}
          {activeTab === "seasonal" ? (
            isSeasonalLoading ? (
              <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-card py-14 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-brand" />
                <span className="text-sm">Loading seasonal programs...</span>
              </div>
            ) : visibleSeasonalPlans.length === 0 ? (
              <EmptyState
                icon={<Leaf className="h-6 w-6" aria-hidden="true" />}
                title="No seasonal plans available right now"
                description="Browse our full catalog of nutritionist-authored plans or check back soon for upcoming seasonal releases."
                actionLabel="View All Plans"
                onAction={() => setActiveTab("all")}
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {visibleSeasonalPlans.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} />
                ))}
              </div>
            )
          ) : error ? (
            <ErrorState
              title="Could not load marketplace plans"
              message={error}
              onRetry={() => void loadRegularPlans(true)}
            />
          ) : isInitialLoading ? (
            <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-card py-16 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
              <span className="text-sm">Loading marketplace plans...</span>
            </div>
          ) : visibleRegularPlans.length === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="h-6 w-6" aria-hidden="true" />}
              title="No plans match your filters"
              description="Try widening your price range, clearing the search term, or switching specializations."
              actionLabel="Reset Filters"
              onAction={resetFilters}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {visibleRegularPlans.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} />
                ))}
              </div>

              <div className="flex justify-center pt-4">
                {hasMoreRegular ? (
                  <Button
                    id="load-more-plans-btn"
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={() => void loadRegularPlans(false)}
                    isLoading={isLoadingMore}
                  >
                    {isLoadingMore ? "Loading More..." : "Load More Plans"}
                  </Button>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Showing all available plans matching your current filters.
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Seasonal Offerings section when on All Plans */}
        {activeTab === "all" ? (
          <section id="seasonal-offerings" className="space-y-6 border-t border-border pt-12">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Seasonal Offerings
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Limited-period protocols designed around fasting and seasonal
                  shifts.
                </p>
              </div>
              <Link
                href="/services/seasonal-programs"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline underline-offset-4"
              >
                About Seasonal Programs
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            {isSeasonalLoading ? (
              <div className="flex items-center justify-center gap-3 rounded-xl border border-border bg-card py-12 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin text-brand" />
                <span className="text-sm">Loading seasonal plans...</span>
              </div>
            ) : seasonalPlans.length === 0 ? (
              <EmptyState
                icon={<Leaf className="h-6 w-6" aria-hidden="true" />}
                title="No seasonal plans published right now"
                description="Check back ahead of Ramadan or upcoming seasonal transitions."
              />
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {seasonalPlans.map((plan) => (
                  <PlanCard key={plan.id} plan={plan} compact />
                ))}
              </div>
            )}
          </section>
        ) : null}
      </div>

      <ServiceCrossNav currentSlug="plan-marketplace" />
    </div>
  );
}
