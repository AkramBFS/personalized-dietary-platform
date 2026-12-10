"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarX,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  MailCheck,
  Star,
  Sun,
  Sunset,
  User,
} from "lucide-react";
import { format, addDays, isSameDay, startOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import {
  createCheckoutSession,
  extractCheckoutErrorMessage,
  getNutritionistAvailability,
  getNutritionistProfile,
  MarketplaceNutritionistProfile,
  resolveApiUrl,
} from "@/lib/api";
import { buildPaymentUrl } from "@/lib/payment";
import { buildLoginRedirectUrl, isAuthRequiredError } from "@/lib/auth";
import { formatCurrency, formatTimeString } from "@/lib/formatters";
import NutritionistProfileModal from "./NutritionistProfileModal";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";

interface TimeSlot {
  start_time: string;
  end_time: string;
  is_available: boolean;
}

interface NutritionistProfile {
  id: string | number;
  name: string;
  specialization: string;
  tags: string[];
  bio: string;
  consultation_price: number;
  profile_image: string;
  rating?: number;
}

interface AvailabilityResponse {
  is_holiday: boolean;
  available_slots: TimeSlot[];
}

type AvailabilityPayload =
  | TimeSlot[]
  | AvailabilityResponse
  | { results?: TimeSlot[] };

interface ScheduleProps {
  nutritionistId: string;
}

function mapNutritionistProfile(
  profile: MarketplaceNutritionistProfile,
  fallbackId: string,
): NutritionistProfile {
  return {
    id: profile.nutritionist_id ?? fallbackId,
    name: profile.username ?? "Nutritionist",
    specialization: profile.specialization_name ?? "",
    tags: [
      profile.specialization_name,
      ...(Array.isArray(profile.languages) ? profile.languages : []),
    ].filter(Boolean) as string[],
    bio: profile.bio ?? "",
    consultation_price: Number(profile.consultation_price ?? 0),
    profile_image:
      resolveApiUrl(profile.profile_photo_url) ?? "/placeholder-avatar.png",
    rating: profile.rating,
  };
}

export default function ScheduleConsultation({
  nutritionistId,
}: ScheduleProps) {
  const router = useRouter();
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    startOfDay(new Date()),
  );
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [consultationType, setConsultationType] = useState<
    "advice_only" | "plan_included"
  >("advice_only");
  const [isRedirectingToPayment, setIsRedirectingToPayment] = useState(false);
  const [nutritionist, setNutritionist] = useState<NutritionistProfile | null>(
    null,
  );
  const [availability, setAvailability] = useState<TimeSlot[]>([]);
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [isSlotsLoading, setIsSlotsLoading] = useState(false);
  const [isHoliday, setIsHoliday] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [requiresLoginPrompt, setRequiresLoginPrompt] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setIsPageLoading(true);
      const profile = await getNutritionistProfile(nutritionistId);
      setNutritionist(mapNutritionistProfile(profile, nutritionistId));
      setError(null);
    } catch (err) {
      console.error("Failed to load profile", err);
      setError("Failed to load nutritionist profile. Please try again.");
    } finally {
      setIsPageLoading(false);
    }
  }, [nutritionistId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!nutritionist) return;
    let isMounted = true;

    const fetchSlots = async () => {
      setIsSlotsLoading(true);
      setIsHoliday(false);
      try {
        const formattedDate = format(selectedDate, "yyyy-MM-dd");
        const raw = await getNutritionistAvailability(
          nutritionistId,
          formattedDate,
        );
        if (!isMounted) return;

        const payload = raw as AvailabilityPayload;
        let rawSlots: TimeSlot[] = [];

        if (Array.isArray(payload)) {
          rawSlots = payload;
        } else if (
          "available_slots" in payload &&
          Array.isArray(payload.available_slots)
        ) {
          rawSlots = payload.available_slots;
          if ("is_holiday" in payload) {
            setIsHoliday(Boolean(payload.is_holiday));
          }
        } else if ("results" in payload && Array.isArray(payload.results)) {
          rawSlots = payload.results;
        }

        const generatedSlots: TimeSlot[] = [];
        rawSlots.forEach((range) => {
          const [startH, startM] = range.start_time.split(":").map(Number);
          const [endH, endM] = range.end_time.split(":").map(Number);

          let currentH = startH;
          let currentM = startM;
          const totalEndMinutes = endH * 60 + endM;

          while (currentH * 60 + currentM + 60 <= totalEndMinutes) {
            const nextTotalMinutes = currentH * 60 + currentM + 60;
            const nextH = Math.floor(nextTotalMinutes / 60);
            const nextM = nextTotalMinutes % 60;

            generatedSlots.push({
              start_time: `${String(currentH).padStart(2, "0")}:${String(currentM).padStart(2, "0")}`,
              end_time: `${String(nextH).padStart(2, "0")}:${String(nextM).padStart(2, "0")}`,
              is_available: range.is_available ?? true,
            });

            currentH = nextH;
            currentM = nextM;
          }
        });

        setAvailability(generatedSlots);
      } catch (err) {
        console.error("Failed to load slots", err);
        if (isMounted) setAvailability([]);
      } finally {
        if (isMounted) setIsSlotsLoading(false);
      }
    };

    void fetchSlots();
    return () => {
      isMounted = false;
    };
  }, [nutritionist, nutritionistId, selectedDate]);

  const days = useMemo(() => {
    const start = addDays(startOfDay(new Date()), weekOffset * 7);
    return Array.from({ length: 7 }).map((_, index) => addDays(start, index));
  }, [weekOffset]);

  const shiftWeek = (delta: number) => {
    const nextOffset = Math.max(0, weekOffset + delta);
    setWeekOffset(nextOffset);
    const nextStart = addDays(startOfDay(new Date()), nextOffset * 7);
    setSelectedDate(nextStart);
    setSelectedSlot(null);
  };

  const morningSlots = availability.filter(
    (slot) => parseInt(slot.start_time.split(":")[0], 10) < 12,
  );
  const afternoonSlots = availability.filter(
    (slot) => parseInt(slot.start_time.split(":")[0], 10) >= 12,
  );

  if (isPageLoading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 pt-24">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
        <p className="text-sm text-muted-foreground">
          Loading practitioner details...
        </p>
      </div>
    );
  }

  if (error || !nutritionist) {
    return (
      <div className="mx-auto max-w-xl px-6 pt-32 pb-24">
        <ErrorState
          title="Practitioner unavailable"
          message={error || "We could not load this nutritionist."}
          onRetry={() => void loadProfile()}
        />
        <div className="mt-6 text-center">
          <Button asChild variant="outline">
            <Link href="/consultations/nutritionists">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Directory
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const finalRating = Number(nutritionist.rating ?? 0);
  const totalDue =
    nutritionist.consultation_price +
    (consultationType === "plan_included" ? 50 : 0);
  const loginRedirectHref = buildLoginRedirectUrl(
    `/consultations/schedule?id=${nutritionistId}`,
  );

  const handleContinueToPayment = async () => {
    if (!selectedSlot || isRedirectingToPayment) return;

    try {
      setIsRedirectingToPayment(true);
      setCheckoutError(null);
      setRequiresLoginPrompt(false);

      const formattedDate = format(selectedDate, "yyyy-MM-dd");
      const session = await createCheckoutSession({
        item_type: "CONSULTATION",
        item_id: Number(nutritionist.id),
        appointment_date: formattedDate,
        start_time: selectedSlot.start_time,
        end_time: selectedSlot.end_time,
        consultation_type: consultationType,
        metadata: {
          appointment_date: formattedDate,
          start_time: selectedSlot.start_time,
          end_time: selectedSlot.end_time,
          consultation_type: consultationType,
        },
      });

      if (typeof window !== "undefined") {
        window.sessionStorage.setItem(
          `checkout-consultation:${session.checkout_id}`,
          JSON.stringify({
            appointment_date: formattedDate,
            start_time: selectedSlot.start_time,
            end_time: selectedSlot.end_time,
            consultation_type: consultationType,
          }),
        );
      }

      router.push(buildPaymentUrl(session.checkout_id));
    } catch (checkoutIssue) {
      if (isAuthRequiredError(checkoutIssue)) {
        setRequiresLoginPrompt(true);
        setCheckoutError(null);
      } else {
        setCheckoutError(
          extractCheckoutErrorMessage(
            checkoutIssue,
            "Failed to create checkout session. Please try again.",
          ),
        );
      }
      setIsRedirectingToPayment(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-6 pt-28 pb-24 text-foreground">
      <div className="mb-6">
        <Link
          href="/consultations/nutritionists"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-brand"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Nutritionist Directory
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-8 lg:col-span-8">
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Schedule Your Consultation
            </h1>
            <p className="text-base text-muted-foreground">
              Choose an open slot and session type for your private 1-on-1 call.
            </p>
          </div>

          {/* Practitioner Summary Card */}
          <section className="flex flex-col items-start gap-5 rounded-2xl border border-border bg-card p-6 shadow-sm sm:flex-row">
            <img
              alt={nutritionist.name}
              className="h-20 w-20 shrink-0 rounded-full border border-border object-cover"
              src={nutritionist.profile_image}
              onError={(e) => {
                const target = e.currentTarget as HTMLImageElement;
                target.onerror = null;
                target.src = "/placeholder-avatar.png";
              }}
            />
            <div className="flex w-full min-w-0 flex-col gap-3">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <h2 className="font-display text-xl font-bold text-card-foreground">
                    {nutritionist.name}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-medium text-brand">
                      {nutritionist.specialization}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                      <Star
                        className="h-3.5 w-3.5 fill-amber-500 text-amber-500"
                        aria-hidden="true"
                      />
                      {finalRating > 0
                        ? finalRating.toFixed(1)
                        : "No reviews yet"}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsProfileModalOpen(true)}
                >
                  View Full Profile
                </Button>
              </div>

              {nutritionist.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {nutritionist.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}

              {nutritionist.bio ? (
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {nutritionist.bio}
                </p>
              ) : null}
            </div>
          </section>

          {/* Time Slot Picker */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-xl font-bold text-foreground">
                <Clock className="h-5 w-5 text-brand" aria-hidden="true" />
                Choose a Time Slot
              </h2>
              <span className="text-xs font-medium text-muted-foreground">
                {format(days[0], "MMM d")} – {format(days[6], "MMM d, yyyy")}
              </span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/30 px-3 py-3 sm:px-4">
                <button
                  type="button"
                  onClick={() => shiftWeek(-1)}
                  disabled={weekOffset === 0}
                  aria-label="Previous week"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="flex flex-1 justify-start gap-2 overflow-x-auto py-1 sm:justify-center">
                  {days.map((date) => {
                    const isSelected = isSameDay(date, selectedDate);
                    return (
                      <button
                        key={date.toISOString()}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedDate(date);
                          setSelectedSlot(null);
                        }}
                        className={cn(
                          "flex h-14 min-w-13 shrink-0 flex-col items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          isSelected
                            ? "bg-brand text-brand-foreground"
                            : "text-foreground hover:bg-accent",
                        )}
                      >
                        <span
                          className={cn(
                            "text-[10px] font-semibold uppercase",
                            isSelected
                              ? "text-brand-foreground/80"
                              : "text-muted-foreground",
                          )}
                        >
                          {format(date, "eee")}
                        </span>
                        <span className="text-base font-bold tabular-nums">
                          {format(date, "d")}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => shiftWeek(1)}
                  aria-label="Next week"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="flex min-h-[260px] flex-col gap-7 p-6">
                {isSlotsLoading ? (
                  <div className="flex flex-1 items-center justify-center gap-2 py-10 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin text-brand" />
                    <span className="text-sm">Loading available slots...</span>
                  </div>
                ) : isHoliday ? (
                  <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
                    <CalendarX
                      className="mb-3 h-10 w-10 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <h3 className="text-base font-bold text-foreground">
                      Practitioner is on Holiday
                    </h3>
                    <p className="mt-1 max-w-xs text-sm text-muted-foreground">
                      {nutritionist.name} is unavailable on{" "}
                      {format(selectedDate, "MMMM do")}. Please pick another
                      day.
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                        Morning Sessions
                      </h3>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {morningSlots.length > 0 ? (
                          morningSlots.map((slot) => {
                            const isSelected =
                              selectedSlot?.start_time === slot.start_time;
                            return (
                              <button
                                key={slot.start_time}
                                type="button"
                                disabled={!slot.is_available}
                                aria-pressed={isSelected}
                                onClick={() => setSelectedSlot(slot)}
                                className={cn(
                                  "rounded-lg border px-3 py-2.5 text-center text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                  !slot.is_available &&
                                    "cursor-not-allowed bg-muted text-muted-foreground line-through opacity-45",
                                  isSelected
                                    ? "border-brand bg-brand text-brand-foreground"
                                    : "border-border bg-background text-foreground hover:border-brand",
                                )}
                              >
                                {formatTimeString(slot.start_time)}
                              </button>
                            );
                          })
                        ) : (
                          <p className="col-span-full py-3 text-center text-sm text-muted-foreground">
                            No morning slots available for this date.
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        <Sunset className="h-4 w-4 text-orange-500" aria-hidden="true" />
                        Afternoon & Evening Sessions
                      </h3>
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {afternoonSlots.length > 0 ? (
                          afternoonSlots.map((slot) => {
                            const isSelected =
                              selectedSlot?.start_time === slot.start_time;
                            return (
                              <button
                                key={slot.start_time}
                                type="button"
                                disabled={!slot.is_available}
                                aria-pressed={isSelected}
                                onClick={() => setSelectedSlot(slot)}
                                className={cn(
                                  "rounded-lg border px-3 py-2.5 text-center text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                  !slot.is_available &&
                                    "cursor-not-allowed bg-muted text-muted-foreground line-through opacity-45",
                                  isSelected
                                    ? "border-brand bg-brand text-brand-foreground"
                                    : "border-border bg-background text-foreground hover:border-brand",
                                )}
                              >
                                {formatTimeString(slot.start_time)}
                              </button>
                            );
                          })
                        ) : (
                          <p className="col-span-full py-3 text-center text-sm text-muted-foreground">
                            No afternoon slots available for this date.
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Sticky Booking Summary */}
        <aside className="lg:col-span-4">
          <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6 shadow-sm lg:sticky lg:top-24">
            <h2 className="border-b border-border pb-3 font-display text-xl font-bold text-card-foreground">
              Booking Summary
            </h2>

            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Session Type
              </span>
              <div
                className="grid grid-cols-2 gap-1.5 rounded-lg bg-muted p-1"
                role="group"
                aria-label="Session type"
              >
                <button
                  type="button"
                  aria-pressed={consultationType === "advice_only"}
                  onClick={() => setConsultationType("advice_only")}
                  className={cn(
                    "rounded-md py-2 text-xs font-semibold transition-colors",
                    consultationType === "advice_only"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Advice Only
                </button>
                <button
                  type="button"
                  aria-pressed={consultationType === "plan_included"}
                  onClick={() => setConsultationType("plan_included")}
                  className={cn(
                    "rounded-md py-2 text-xs font-semibold transition-colors",
                    consultationType === "plan_included"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  With Plan (+$50)
                </button>
              </div>
            </div>

            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground">
                  {selectedSlot
                    ? `${format(selectedDate, "MMM d, yyyy")} at ${formatTimeString(selectedSlot.start_time)}`
                    : "Select a time slot to continue"}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <User
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <span className="font-medium text-foreground">
                  1-on-1 with {nutritionist.name}
                </span>
              </li>
            </ul>

            <div className="rounded-xl border border-border bg-muted/40 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-foreground">
                  Total Due
                </span>
                <span className="font-display text-2xl font-bold tabular-nums text-brand">
                  {formatCurrency(totalDue)}
                </span>
              </div>
              <p className="mt-1 text-right text-xs text-muted-foreground">
                Completed on the next secure payment step.
              </p>
            </div>

            <Button
              type="button"
              size="lg"
              className="w-full"
              disabled={!selectedSlot || isRedirectingToPayment}
              isLoading={isRedirectingToPayment}
              onClick={() => void handleContinueToPayment()}
            >
              {isRedirectingToPayment
                ? "Starting Checkout..."
                : "Confirm & Proceed to Payment"}
            </Button>

            {requiresLoginPrompt ? (
              <div className="rounded-xl border border-brand/30 bg-brand/5 p-3.5 space-y-2.5">
                <p className="text-xs font-medium text-foreground">
                  Please sign in to complete your booking.
                </p>
                <Button asChild size="sm" className="w-full">
                  <Link href={loginRedirectHref}>Log in / Register</Link>
                </Button>
              </div>
            ) : null}

            {checkoutError ? (
              <p role="alert" className="text-xs text-destructive">
                {checkoutError}
              </p>
            ) : null}

            <div className="space-y-3 border-t border-border pt-4 text-xs text-muted-foreground">
              <div className="flex items-start gap-2.5">
                <MailCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                  aria-hidden="true"
                />
                <p>
                  Booking details and video meeting link appear inside your SVMB
                  dashboard once confirmed.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <NutritionistProfileModal
        id={nutritionistId}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
}
