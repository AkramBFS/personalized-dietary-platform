"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardList,
  Loader2,
  MessageSquare,
} from "lucide-react";
import api, { resolveApiUrl } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import ReviewModal from "@/components/ReviewModal";

interface UserPlan {
  id: number;
  plan_id: number;
  plan_title: string;
  plan_cover?: string | null;
  plan_duration: number;
  current_day_index: number;
  progress_percent: number;
  status: string;
  free_consultations_used: number;
}

export default function MealPlansPage() {
  const [plans, setPlans] = useState<UserPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    id: number;
    title: string;
  } | null>(null);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/client/user-plans/");
      const raw = response.data?.data ?? response.data ?? [];
      setPlans(Array.isArray(raw) ? raw : []);
    } catch (err) {
      console.error("Failed to fetch plans", err);
      setError("We couldn't load your meal plans. Please try again.");
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPlans();
  }, [fetchPlans]);

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="My Meal Plans"
        description="Follow your active nutrition schedules and track day-by-day completion."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/marketplace">Browse Marketplace</Link>
          </Button>
        }
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
          <p className="text-sm">Loading your meal plans...</p>
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load meal plans"
          message={error}
          onRetry={() => void fetchPlans()}
        />
      ) : plans.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" aria-hidden="true" />}
          title="No meal plans yet"
          description="Explore ready-to-follow protocols in the Plan Marketplace or book a consultation for a custom dietary plan."
          actionLabel="Browse Marketplace"
          actionHref="/marketplace"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((userPlan) => {
            const coverUrl = resolveApiUrl(userPlan.plan_cover);
            const isCompleted = userPlan.status === "completed";
            const pct = isCompleted
              ? 100
              : Math.min(100, Math.max(0, Math.round(userPlan.progress_percent)));

            return (
              <Card
                key={userPlan.id}
                className="flex flex-col overflow-hidden transition-colors hover:border-brand/50"
              >
                <div className="relative h-40 overflow-hidden bg-muted">
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt={userPlan.plan_title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-accent/50">
                      <ClipboardList
                        className="h-10 w-10 text-brand/70"
                        aria-hidden="true"
                      />
                    </div>
                  )}
                  <div className="absolute right-3 top-3">
                    <StatusBadge status={userPlan.status} />
                  </div>
                </div>

                <CardHeader className="pb-3">
                  <CardTitle className="line-clamp-2 text-lg text-card-foreground">
                    {userPlan.plan_title}
                  </CardTitle>
                  <CardDescription>
                    Day {Math.min(userPlan.current_day_index + 1, userPlan.plan_duration)} of{" "}
                    {userPlan.plan_duration}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex-1 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold uppercase tracking-wider text-muted-foreground">
                        Completion
                      </span>
                      <span className="font-bold tabular-nums text-foreground">
                        {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-progress-track">
                      <div
                        className="h-full rounded-full bg-brand transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs">
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                        Duration
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {userPlan.plan_duration} Days
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold uppercase tracking-wider text-muted-foreground">
                        Consults Used
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {userPlan.free_consultations_used ?? 0}
                      </p>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="flex flex-wrap gap-2 border-t border-border bg-muted/20 p-4">
                  <Button asChild className="flex-1">
                    <Link href={`/client/meal-plans/${userPlan.id}`}>
                      Daily Schedule
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                  {isCompleted ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() =>
                        setReviewTarget({
                          id: userPlan.plan_id,
                          title: userPlan.plan_title,
                        })
                      }
                    >
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      Review Plan
                    </Button>
                  ) : null}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <ReviewModal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        type="meal-plan"
        id={reviewTarget?.id || 0}
        title={reviewTarget?.title || ""}
      />
    </div>
  );
}
