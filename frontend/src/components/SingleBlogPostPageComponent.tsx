"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, User } from "lucide-react";
import {
  BlogPost,
  buildBlogPostHref,
  getBlogPost,
  getBlogPosts,
  parseBlogPostIdFromSlug,
} from "@/lib/api";
import { formatDate } from "@/lib/formatters";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/skeleton";

interface BlogPostProps {
  slug: string;
}

export default function SingleBlogPostPageComponent({ slug }: BlogPostProps) {
  const [post, setPost] = useState<BlogPost | null>(null);
  const [recentPosts, setRecentPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const fetchPost = useCallback(async () => {
    const id = parseBlogPostIdFromSlug(slug);
    if (!id) {
      setError("This article link is invalid.");
      setLoading(false);
      return;
    }

    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);

    try {
      const [data, allPosts] = await Promise.all([
        getBlogPost(id),
        getBlogPosts().catch(() => [] as BlogPost[]),
      ]);
      if (requestId !== requestIdRef.current) return;
      setPost(data);
      setRecentPosts(allPosts.filter((p) => p.id !== data.id).slice(0, 4));
    } catch {
      if (requestId !== requestIdRef.current) return;
      setError("We couldn't load this article right now.");
    } finally {
      if (requestId !== requestIdRef.current) return;
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void fetchPost();
  }, [fetchPost]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-6 pt-28 pb-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-80 w-full rounded-2xl" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
          <div className="space-y-4 lg:col-span-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="mx-auto max-w-2xl px-6 pt-32 pb-24">
        <ErrorState
          title="Article unavailable"
          message={error || "We couldn't find the requested article."}
          onRetry={() => void fetchPost()}
        />
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link href="/blog">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Blog
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-28 pb-24 text-foreground">
      <div className="mb-8">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to all articles
        </Link>
      </div>

      <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
        {/* Main Article */}
        <article className="space-y-6 lg:col-span-8">
          <div className="overflow-hidden rounded-2xl border border-border bg-muted">
            <img
              src="/branding/marketplace.png"
              alt={post.title}
              className="h-64 w-full object-cover sm:h-80"
            />
          </div>

          <span className="inline-block rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand">
            {post.category?.trim() || "Nutrition"}
          </span>

          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-5 border-y border-border py-3.5 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>{formatDate(post.created_at)}</span>
            </div>
            {post.admin_username ? (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-brand" aria-hidden="true" />
                <span>By {post.admin_username}</span>
              </div>
            ) : null}
          </div>

          <div className="prose prose-base max-w-none text-foreground/90 leading-relaxed whitespace-pre-wrap">
            {post.content}
          </div>
        </article>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4 lg:sticky lg:top-28">
          {recentPosts.length > 0 ? (
            <div className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-card-foreground border-b border-border pb-3">
                More Articles
              </h2>
              <div className="divide-y divide-border">
                {recentPosts.map((other) => (
                  <Link
                    key={other.id}
                    href={buildBlogPostHref(other)}
                    className="group block py-3 first:pt-0 last:pb-0"
                  >
                    <p className="text-xs font-medium text-brand">
                      {other.category?.trim() || "Nutrition"}
                    </p>
                    <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-card-foreground group-hover:text-brand transition-colors">
                      {other.title}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDate(other.created_at)}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          <div className="rounded-xl border border-border bg-card p-6 space-y-3">
            <h2 className="text-base font-bold text-card-foreground">
              Looking for personalized guidance?
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Work 1-on-1 with a certified SVMB nutritionist or explore ready-to-follow
              meal plans in the marketplace.
            </p>
            <div className="flex flex-col gap-2 pt-2">
              <Button asChild className="w-full">
                <Link href="/consultations">
                  Book a Consultation
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/marketplace">Browse Meal Plans</Link>
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
