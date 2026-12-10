"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Brain,
  List,
  Search,
  ShieldCheck,
  Users,
  Utensils,
} from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { getBlogPosts, BlogPost, buildBlogPostHref } from "@/lib/api";
import { formatDate } from "@/lib/formatters";
import { Input } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";

const BASE_CATEGORIES = [
  { name: "All Articles", icon: List },
  { name: "Preventative Care", icon: ShieldCheck },
  { name: "Mental Health", icon: Brain },
  { name: "Nutrition", icon: Utensils },
  { name: "Patient Stories", icon: Users },
];

export default function BlogPageComponent() {
  const [articles, setArticles] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Articles");
  const debouncedSearch = useDebounce(search, 300);

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fetchedArticles = await getBlogPosts();
      setArticles(fetchedArticles);
    } catch (err) {
      console.error("Failed to fetch blog posts", err);
      setError("We couldn't load blog articles right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchArticles();
  }, [fetchArticles]);

  // Include any additional categories returned by the API dynamically
  const categories = useMemo(() => {
    const known = new Set(BASE_CATEGORIES.map((c) => c.name.toLowerCase()));
    const dynamic = articles
      .map((a) => a.category?.trim())
      .filter((c): c is string => Boolean(c && !known.has(c.toLowerCase())));
    const uniqueDynamic = Array.from(new Set(dynamic)).map((name) => ({
      name,
      icon: BookOpen,
    }));
    return [...BASE_CATEGORIES, ...uniqueDynamic];
  }, [articles]);

  const filteredArticles = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return articles.filter((article) => {
      const matchesSearch =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.content.toLowerCase().includes(q) ||
        (article.category?.toLowerCase().includes(q) ?? false);

      const matchesCategory =
        selectedCategory === "All Articles" ||
        Boolean(
          article.category &&
            article.category.trim().toLowerCase() ===
              selectedCategory.trim().toLowerCase(),
        );

      return matchesSearch && matchesCategory;
    });
  }, [debouncedSearch, selectedCategory, articles]);

  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-28 pb-24 text-foreground">
      {/* Header */}
      <header className="mb-10 max-w-2xl space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          SVMB Journal
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          Nutrition & Wellness Articles
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground">
          Evidence-based guides on sustainable eating habits, metabolic health,
          and everyday nutrition.
        </p>
      </header>

      {/* Mobile horizontal category strip */}
      <div
        className="mb-6 flex gap-2 overflow-x-auto pb-2 md:hidden"
        role="tablist"
        aria-label="Article categories"
      >
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.name;
          return (
            <button
              key={cat.name}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setSelectedCategory(cat.name)}
              className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                isSelected
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 items-start gap-10 md:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden md:col-span-3 md:block md:sticky md:top-28">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">
                Topics
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Filter articles by category
              </p>
            </div>

            <nav aria-label="Blog categories" className="flex flex-col gap-1">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    aria-current={isSelected ? "true" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected
                        ? "bg-brand/10 font-semibold text-brand"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{cat.name}</span>
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-border pt-4 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Explore SVMB
              </p>
              <div className="flex flex-col gap-1.5 text-sm">
                <Link
                  href="/consultations"
                  className="text-muted-foreground transition-colors hover:text-brand"
                >
                  Book a Consultation
                </Link>
                <Link
                  href="/marketplace"
                  className="text-muted-foreground transition-colors hover:text-brand"
                >
                  Browse Meal Plans
                </Link>
                <Link
                  href="/faq"
                  className="text-muted-foreground transition-colors hover:text-brand"
                >
                  Read the FAQ
                </Link>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content Grid */}
        <section className="flex flex-col gap-6 md:col-span-9">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search blog articles"
              placeholder="Search articles and topics..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 pl-10"
            />
          </div>

          {error ? (
            <ErrorState
              title="Could not load articles"
              message={error}
              onRetry={() => void fetchArticles()}
            />
          ) : loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-xl border border-border bg-card p-5 space-y-4"
                >
                  <Skeleton className="h-36 w-full rounded-lg" />
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-6 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
              ))}
            </div>
          ) : filteredArticles.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
              title="No matching articles"
              description={
                search || selectedCategory !== "All Articles"
                  ? "Try clearing your search term or switching to All Articles."
                  : "Articles published by the SVMB editorial team will appear here."
              }
              actionLabel={
                search || selectedCategory !== "All Articles"
                  ? "Reset Filters"
                  : undefined
              }
              onAction={
                search || selectedCategory !== "All Articles"
                  ? () => {
                      setSearch("");
                      setSelectedCategory("All Articles");
                    }
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredArticles.map((article) => (
                <article
                  key={article.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-brand/50"
                >
                  <div className="relative h-44 w-full overflow-hidden bg-muted">
                    <img
                      alt=""
                      src="/branding/marketplace.png"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand">
                        {article.category?.trim() || "Nutrition"}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(article.created_at)}
                      </span>
                    </div>
                    <h2 className="line-clamp-2 text-lg font-bold leading-snug text-card-foreground group-hover:text-brand transition-colors">
                      {article.title}
                    </h2>
                    <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
                      {article.content}
                    </p>
                    <Link
                      href={buildBlogPostHref(article)}
                      className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-brand hover:underline underline-offset-4"
                    >
                      Read article
                      <ArrowRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
