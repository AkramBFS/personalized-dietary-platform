"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquare,
  User,
  Video,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import ReviewModal from "@/components/ReviewModal";
import {
  ClientConsultation,
  getClientConsultations,
} from "@/lib/client/service";
import {
  formatCurrency,
  formatDate,
  formatTimeString,
} from "@/lib/formatters";

export default function ConsultationsPage() {
  const [consultations, setConsultations] = useState<ClientConsultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{
    id: number;
    title: string;
    nutritionistId?: number;
  } | null>(null);

  const fetchConsultations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getClientConsultations();
      setConsultations(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch client consultations:", err);
      setError(
        "We couldn't load your consultations right now. Please try again.",
      );
      setConsultations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchConsultations();
  }, [fetchConsultations]);

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="My Consultations"
        description="View your upcoming 1-on-1 sessions, video links, and past consultation reviews."
        action={
          <Button asChild>
            <Link href="/consultations/nutritionists">
              Book New Consultation
            </Link>
          </Button>
        }
      />

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
          <Loader2 className="h-7 w-7 animate-spin text-brand" />
          <p className="text-sm">Loading consultations...</p>
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load consultations"
          message={error}
          onRetry={() => void fetchConsultations()}
        />
      ) : consultations.length === 0 ? (
        <EmptyState
          icon={<Video className="h-6 w-6" aria-hidden="true" />}
          title="No consultations scheduled"
          description="Browse verified SVMB nutritionists and book a private 1-on-1 session whenever you're ready."
          actionLabel="Browse Nutritionists"
          actionHref="/consultations/nutritionists"
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {consultations.map((c) => {
            const practitionerName =
              c.nutritionist_name || c.nutritionist_username || "Nutritionist";
            return (
              <Card key={c.id} className="shadow-xs">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-brand">
                        <CalendarIcon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-0.5">
                        <CardTitle className="text-base text-card-foreground">
                          {formatDate(c.appointment_date, {
                            month: "long",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-1.5 text-xs">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatTimeString(c.start_time)} –{" "}
                          {formatTimeString(c.end_time)}
                        </CardDescription>
                        <p className="flex items-center gap-1.5 pt-0.5 text-xs font-medium text-foreground">
                          <User
                            className="h-3.5 w-3.5 text-muted-foreground"
                            aria-hidden="true"
                          />
                          {practitionerName}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-2">
                  <div className="grid grid-cols-2 gap-4 border-y border-border py-3 text-sm">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Session Type
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {c.consultation_type === "plan_included"
                          ? "Consultation + Plan"
                          : "Advice Only"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Payment
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {c.is_free_from_plan ? (
                          <span className="inline-flex items-center gap-1 text-brand">
                            <CheckCircle2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Covered by Plan
                          </span>
                        ) : (
                          formatCurrency(c.price_paid ?? 0)
                        )}
                      </p>
                    </div>
                  </div>

                  {c.status === "scheduled" ? (
                    c.zoom_link ? (
                      <Button asChild className="w-full">
                        <a
                          href={c.zoom_link}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Video className="h-4 w-4" aria-hidden="true" />
                          Join Video Meeting
                        </a>
                      </Button>
                    ) : (
                      <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning-bg p-3.5 text-xs text-warning-foreground">
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-semibold">Meeting link pending</p>
                          <p className="mt-0.5 opacity-90">
                            Your nutritionist will add the video meeting link
                            shortly before the scheduled start time.
                          </p>
                        </div>
                      </div>
                    )
                  ) : null}

                  {c.status === "finished" ? (
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        setReviewTarget({
                          id: c.id,
                          title: `Consultation with ${practitionerName}`,
                          nutritionistId: c.nutritionist_id,
                        })
                      }
                    >
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      Leave a Review
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <ReviewModal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        type="consultation"
        id={reviewTarget?.id || 0}
        title={reviewTarget?.title || ""}
        nutritionistId={reviewTarget?.nutritionistId}
      />
    </div>
  );
}
