"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Info,
  Loader2,
  MapPin,
  Search,
  Star,
  Users,
  UtensilsCrossed,
  Video,
} from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import {
  getNutritionists,
  NutritionistListItem,
  resolveApiUrl,
  unwrapResponse,
} from "@/lib/api";
import {
  bootstrapLookups,
  getCountries,
  getLanguages,
  getSpecializations,
  LookupItem,
} from "@/lib/lookups";
import { formatCurrency } from "@/lib/formatters";
import NutritionistProfileModal from "./NutritionistProfileModal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function ChooseNutritionist() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [filters, setFilters] = useState<{
    specialization_id: number | undefined;
    language_id: number | undefined;
    country_id: number | undefined;
    sort: string;
  }>({
    specialization_id: undefined,
    language_id: undefined,
    country_id: undefined,
    sort: "",
  });

  const [profileModalId, setProfileModalId] = useState<number | null>(null);
  const [nutritionists, setNutritionists] = useState<NutritionistListItem[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [specializations, setSpecializations] = useState<LookupItem[]>([]);
  const [languages, setLanguages] = useState<LookupItem[]>([]);
  const [countries, setCountries] = useState<LookupItem[]>([]);

  useEffect(() => {
    const init = async () => {
      await bootstrapLookups();
      setSpecializations(getSpecializations());
      setLanguages(getLanguages());
      setCountries(getCountries());
    };
    void init();
  }, []);

  const fetchDirectory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params: Record<string, string | number> = {};
      if (filters.specialization_id)
        params.specialization_id = filters.specialization_id;
      if (filters.language_id) params.language_id = filters.language_id;
      if (filters.country_id) params.country_id = filters.country_id;
      if (filters.sort) params.sort = filters.sort;

      const raw = await getNutritionists(params);
      const data = unwrapResponse(raw);
      const list: NutritionistListItem[] = Array.isArray(data)
        ? data
        : ((data as { results?: NutritionistListItem[] })?.results ?? []);
      setNutritionists(list);
    } catch (err) {
      console.error("Failed to load nutritionists", err);
      setError("Failed to load the nutritionist directory. Please try again.");
      setNutritionists([]);
    } finally {
      setIsLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void fetchDirectory();
  }, [fetchDirectory]);

  const displayedNutritionists = useMemo(() => {
    if (!debouncedSearch.trim()) return nutritionists;
    const q = debouncedSearch.trim().toLowerCase();
    return nutritionists.filter(
      (n) =>
        n.username.toLowerCase().includes(q) ||
        n.bio?.toLowerCase().includes(q) ||
        n.specialization_name.toLowerCase().includes(q) ||
        n.country_name?.toLowerCase().includes(q) ||
        n.languages.some((l) => l.toLowerCase().includes(q)),
    );
  }, [debouncedSearch, nutritionists]);

  const clearFilters = () => {
    setSearch("");
    setFilters({
      specialization_id: undefined,
      language_id: undefined,
      country_id: undefined,
      sort: "",
    });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-28 pb-20 text-foreground">
      {/* Header */}
      <section className="mb-10 max-w-3xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          Verified Practitioners
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Choose Your Nutritionist
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          Compare verified SVMB professionals by specialty, spoken languages,
          location, and session rate.
        </p>
      </section>

      <div className="mb-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* How to Choose */}
        <aside className="h-fit rounded-xl border border-border bg-muted/40 p-6 lg:col-span-4 space-y-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <Info className="h-5 w-5 text-brand" aria-hidden="true" />
            How to Choose
          </h2>
          <ul className="space-y-3 text-sm text-muted-foreground">
            {[
              "Match their specialty with your health focus",
              "Check languages spoken for clear sessions",
              "Compare experience and verified reviews",
              "Review per-session rates upfront",
            ].map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </aside>

        {/* Filters */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm lg:col-span-8 space-y-5">
          <h2 className="text-lg font-bold text-card-foreground">
            Refine Your Search
          </h2>

          <div className="space-y-1.5">
            <label
              htmlFor="nutri-search"
              className="block text-xs font-semibold text-foreground"
            >
              Search by name, specialty, or language
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="nutri-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="h-11 pl-10"
                placeholder="e.g., Sports Nutrition, Arabic, or practitioner name..."
                type="search"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <label
                htmlFor="filter-specialty"
                className="block text-xs font-semibold text-foreground"
              >
                Specialty
              </label>
              <Select
                value={
                  filters.specialization_id
                    ? String(filters.specialization_id)
                    : "all"
                }
                onValueChange={(val) =>
                  setFilters((f) => ({
                    ...f,
                    specialization_id: val !== "all" ? Number(val) : undefined,
                  }))
                }
              >
                <SelectTrigger id="filter-specialty" className="h-10 w-full bg-background">
                  <SelectValue placeholder="All Specialties" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Specialties</SelectItem>
                  {specializations.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name ?? s.label ?? String(s.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="filter-language"
                className="block text-xs font-semibold text-foreground"
              >
                Language
              </label>
              <Select
                value={
                  filters.language_id ? String(filters.language_id) : "all"
                }
                onValueChange={(val) =>
                  setFilters((f) => ({
                    ...f,
                    language_id: val !== "all" ? Number(val) : undefined,
                  }))
                }
              >
                <SelectTrigger id="filter-language" className="h-10 w-full bg-background">
                  <SelectValue placeholder="All Languages" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Languages</SelectItem>
                  {languages.map((l) => (
                    <SelectItem key={l.id} value={String(l.id)}>
                      {l.name ?? l.label ?? String(l.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="filter-country"
                className="block text-xs font-semibold text-foreground"
              >
                Country
              </label>
              <Select
                value={filters.country_id ? String(filters.country_id) : "all"}
                onValueChange={(val) =>
                  setFilters((f) => ({
                    ...f,
                    country_id: val !== "all" ? Number(val) : undefined,
                  }))
                }
              >
                <SelectTrigger id="filter-country" className="h-10 w-full bg-background">
                  <SelectValue placeholder="All Countries" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Countries</SelectItem>
                  {countries.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.name ?? c.label ?? String(c.id)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="filter-sort"
                className="block text-xs font-semibold text-foreground"
              >
                Sort By
              </label>
              <Select
                value={filters.sort || "default"}
                onValueChange={(val) =>
                  setFilters((f) => ({
                    ...f,
                    sort: val === "default" ? "" : val,
                  }))
                }
              >
                <SelectTrigger id="filter-sort" className="h-10 w-full bg-background">
                  <SelectValue placeholder="Default" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="rating_desc">Highest Rated</SelectItem>
                  <SelectItem value="price_asc">Lowest Price</SelectItem>
                  <SelectItem value="price_desc">Highest Price</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </div>

      {/* Count */}
      {!isLoading && !error ? (
        <p className="mb-5 text-sm text-muted-foreground">
          {displayedNutritionists.length === 0
            ? "No nutritionists found"
            : `Showing ${displayedNutritionists.length} nutritionist${displayedNutritionists.length !== 1 ? "s" : ""}`}
        </p>
      ) : null}

      {/* Grid */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-brand" />
          <p className="text-sm">Loading nutritionists...</p>
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load nutritionists"
          message={error}
          onRetry={() => void fetchDirectory()}
        />
      ) : displayedNutritionists.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title="No nutritionists match your filters"
          description="Try clearing your search or widening your filter criteria."
          actionLabel="Clear All Filters"
          onAction={clearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {displayedNutritionists.map((nutri) => {
            const finalRating = Number(nutri.rating ?? 0);
            const tags = [
              `${nutri.years_experience} yr${nutri.years_experience === 1 ? "" : "s"} exp`,
              ...nutri.languages,
            ].filter(Boolean);
            const avatarSrc =
              resolveApiUrl(nutri.profile_photo_url) ?? "/placeholder-avatar.png";

            return (
              <article
                key={nutri.nutritionist_id}
                className="flex h-full flex-col rounded-xl border border-border bg-card p-6 shadow-sm transition-colors hover:border-brand/50"
              >
                <div className="mb-4 flex items-start gap-4">
                  <img
                    alt={nutri.username}
                    className="h-16 w-16 shrink-0 rounded-full border border-border object-cover"
                    src={avatarSrc}
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      target.onerror = null;
                      target.src = "/placeholder-avatar.png";
                    }}
                  />
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold text-card-foreground">
                      {nutri.username}
                    </h3>
                    <p className="truncate text-xs font-semibold text-brand">
                      {nutri.specialization_name}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex-1 space-y-4">
                  {nutri.bio ? (
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {nutri.bio}
                    </p>
                  ) : (
                    <p className="text-sm italic text-muted-foreground/70">
                      No public bio provided yet.
                    </p>
                  )}

                  <div className="space-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <Video className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                      <span>1-on-1 online consultation</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <UtensilsCrossed className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                      <span>Optional personalized dietary plan</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Star
                        className="h-3.5 w-3.5 shrink-0 fill-amber-500 text-amber-500"
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-foreground">
                        {finalRating > 0
                          ? finalRating.toFixed(1)
                          : "No reviews yet"}
                      </span>
                    </div>
                    {nutri.country_name ? (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden="true" />
                        <span>{nutri.country_name}</span>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="mt-6 border-t border-border pt-4 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Per session
                    </span>
                    <span className="text-xl font-bold tabular-nums text-foreground">
                      {formatCurrency(nutri.consultation_price)}
                    </span>
                  </div>
                  <div className="flex gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setProfileModalId(nutri.nutritionist_id)}
                    >
                      View Profile
                    </Button>
                    <Button asChild size="sm" className="flex-1">
                      <Link
                        href={`/consultations/schedule?id=${nutri.nutritionist_id}`}
                      >
                        Select
                      </Link>
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <NutritionistProfileModal
        id={profileModalId}
        isOpen={Boolean(profileModalId)}
        onClose={() => setProfileModalId(null)}
      />
    </div>
  );
}
