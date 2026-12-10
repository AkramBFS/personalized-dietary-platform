"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Loader2,
  Settings2,
  Store,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { formatNutritionistName } from "@/lib/utils";
import {
  formatCurrency,
  formatDate,
  formatTimeString,
  getTimeOfDayGreeting,
} from "@/lib/formatters";
import {
  getNutritionistConsultations,
  getNutritionistEarnings,
  getNutritionistPatients,
  getNutritionistPlans,
  getNutritionistProfile,
  getNutritionistSchedule,
  groupTransactionsByDayOfWeek,
  type NutritionistConsultation,
  type NutritionistEarningsSummary,
} from "@/lib/nutritionist";

const ChartTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card px-3.5 py-2 text-sm text-card-foreground shadow-lg">
      <p className="mb-0.5 text-xs text-muted-foreground">{label}</p>
      <p className="font-bold text-brand">
        {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
};

export default function NutritionistOverviewPage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("Nutritionist");

  const [activePatients, setActivePatients] = useState(0);
  const [upcomingList, setUpcomingList] = useState<NutritionistConsultation[]>(
    [],
  );
  const [pendingPlans, setPendingPlans] = useState(0);
  const [earnings, setEarnings] =
    useState<NutritionistEarningsSummary | null>(null);
  const [showAvailabilityReminder, setShowAvailabilityReminder] =
    useState(false);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [
        profile,
        patients,
        consultations,
        plans,
        earningsData,
        schedule,
      ] = await Promise.all([
        getNutritionistProfile(),
        getNutritionistPatients(),
        getNutritionistConsultations(),
        getNutritionistPlans(),
        getNutritionistEarnings(),
        getNutritionistSchedule(),
      ]);

      const rawName =
        profile.username || profile.user?.username || "Nutritionist";
      setDisplayName(formatNutritionistName(rawName));

      setActivePatients(Array.isArray(patients) ? patients.length : 0);

      const upcoming = (Array.isArray(consultations) ? consultations : [])
        .filter((c) => c.status === "scheduled" || c.status === "notified")
        .sort((a, b) => {
          const timeA = new Date(
            `${a.appointment_date}T${a.start_time}`,
          ).getTime();
          const timeB = new Date(
            `${b.appointment_date}T${b.start_time}`,
          ).getTime();
          return timeA - timeB;
        });
      setUpcomingList(upcoming);

      setPendingPlans(
        Array.isArray(plans)
          ? plans.filter((p) => p.status === "pending").length
          : 0,
      );

      setEarnings(earningsData);

      setShowAvailabilityReminder(
        !Array.isArray(schedule.availability) ||
          schedule.availability.length === 0,
      );
    } catch {
      setError(
        "We couldn't load your practice dashboard right now. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const lastSevenDaysEarnings = useMemo(() => {
    if (!earnings?.transactions?.length) return [];
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = earnings.transactions.filter(
      (tx) => new Date(tx.created_at).getTime() >= sevenDaysAgo,
    );
    if (recent.length === 0) return [];
    return groupTransactionsByDayOfWeek(recent);
  }, [earnings]);

  const recentTotal = useMemo(
    () => lastSevenDaysEarnings.reduce((sum, item) => sum + item.amount, 0),
    [lastSevenDaysEarnings],
  );

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl py-8">
        <ErrorState
          title="Could not load dashboard"
          message={error}
          onRetry={() => void loadDashboard()}
        />
      </div>
    );
  }

  const upcomingCount = upcomingList.length;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-10">
      {showAvailabilityReminder ? (
        <div className="rounded-2xl border border-warning/35 bg-warning/10 p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-3.5 md:items-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-0.5">
                <p className="text-xs font-bold uppercase tracking-wider text-warning">
                  Availability Setup Needed
                </p>
                <p className="text-sm text-foreground">
                  Set your weekly availability rules so clients can book
                  consultations with you.
                </p>
              </div>
            </div>

            <Button asChild size="sm" className="w-full md:w-auto">
              <Link href="/nutritionist/schedule?tab=availability">
                <Settings2 className="h-4 w-4" aria-hidden="true" />
                Set Availability
              </Link>
            </Button>
          </div>
        </div>
      ) : null}

      {/* Hero Header */}
      <div className="flex flex-col justify-between gap-4 pb-1 md:flex-row md:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {getTimeOfDayGreeting()}, {displayName}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            {upcomingCount === 0
              ? "No upcoming consultations scheduled."
              : `${upcomingCount} upcoming consultation${upcomingCount === 1 ? "" : "s"}.`}{" "}
            {pendingPlans === 0
              ? "All submitted plans are reviewed."
              : `${pendingPlans} plan${pendingPlans === 1 ? "" : "s"} awaiting admin review.`}
          </p>
        </div>

        <Button asChild size="lg" className="self-start md:self-auto">
          <Link href="/nutritionist/schedule">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            Manage Schedule
          </Link>
        </Button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Earnings Card */}
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-border bg-card p-6 shadow-xs lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Net Earnings (All-Time)
              </span>
              <p className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums text-foreground sm:text-4xl">
                {formatCurrency(earnings?.total_net ?? 0)}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Last 7 days:{" "}
                <span className="font-semibold text-foreground">
                  {formatCurrency(recentTotal)}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-semibold text-foreground">
                Last 7 Days
              </span>
              <Link
                href="/nutritionist/earnings"
                className="text-sm font-semibold text-brand hover:underline"
              >
                View details →
              </Link>
            </div>
          </div>

          {lastSevenDaysEarnings.length === 0 ? (
            <div className="flex h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 text-center">
              <p className="text-sm font-medium text-foreground">
                No earnings recorded in the past 7 days
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Completed consultations and marketplace plan sales will appear
                here.
              </p>
            </div>
          ) : (
            <div className="h-[210px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={lastSevenDaysEarnings}
                  margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="earningsFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="var(--brand)"
                        stopOpacity={0.25}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--brand)"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="4 4"
                    vertical={false}
                    stroke="var(--border)"
                    className="opacity-60"
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="var(--brand)"
                    strokeWidth={2.5}
                    fill="url(#earningsFill)"
                    dot={{
                      fill: "var(--card)",
                      stroke: "var(--brand)",
                      strokeWidth: 2,
                      r: 4,
                    }}
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-col gap-3 lg:col-span-4">
          <h2 className="px-1 text-base font-bold text-foreground">
            Quick Actions
          </h2>
          <div className="flex flex-1 flex-col justify-between gap-3">
            <QuickActionCard
              href="/nutritionist/consultations"
              title="Consultations"
              subtitle="Share meeting links and review sessions"
              icon={CalendarCheck}
            />
            <QuickActionCard
              href="/nutritionist/patients"
              title="Patients & Custom Plans"
              subtitle="Review progress and build client plans"
              icon={Users}
            />
            <QuickActionCard
              href="/nutritionist/marketplace-plans"
              title="Marketplace Plans"
              subtitle="Create and manage public templates"
              icon={Store}
            />
            <QuickActionCard
              href="/nutritionist/earnings"
              title="Earnings & Statements"
              subtitle="Review transactions and statements"
              icon={DollarSign}
            />
          </div>
        </div>

        {/* Active Patients KPI */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-foreground">
              Active Patients
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div>
            <p className="text-4xl font-bold tracking-tight tabular-nums text-foreground">
              {activePatients}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Clients who have booked with you
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-3.5 text-sm">
            <span className="text-muted-foreground">Directory</span>
            <Link
              href="/nutritionist/patients"
              className="font-semibold text-brand hover:underline"
            >
              Patient list →
            </Link>
          </div>
        </div>

        {/* Upcoming Consultations KPI + Real Next Sessions */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-foreground">
              Upcoming Consultations
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <CalendarCheck className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-4xl font-bold tracking-tight tabular-nums text-foreground">
              {upcomingCount}
            </p>

            {upcomingList.length > 0 ? (
              <div className="space-y-2">
                {upcomingList.slice(0, 2).map((session) => (
                  <Link
                    key={session.id}
                    href="/nutritionist/consultations"
                    className="flex items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs transition-colors hover:bg-muted/60"
                  >
                    <span className="truncate font-semibold text-foreground">
                      {session.client_username || "Client"}
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {formatDate(session.appointment_date)} ·{" "}
                      {formatTimeString(session.start_time)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No upcoming consultations booked yet.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-3.5 text-sm">
            <span className="text-muted-foreground">Appointments</span>
            <Link
              href="/nutritionist/consultations"
              className="font-semibold text-brand hover:underline"
            >
              Open queue →
            </Link>
          </div>
        </div>

        {/* Pending Plans KPI */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6 shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-foreground">
              Pending Plans
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-4xl font-bold tracking-tight tabular-nums text-foreground">
              {pendingPlans}
            </p>
            <div>
              {pendingPlans > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/15 px-3 py-1 text-xs font-semibold text-warning">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Awaiting admin review
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/15 px-3 py-1 text-xs font-semibold text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  All plans reviewed
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border/60 pt-3.5 text-sm">
            <span className="text-muted-foreground">Templates</span>
            <Link
              href="/nutritionist/marketplace-plans"
              className="font-semibold text-brand hover:underline"
            >
              Manage →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function QuickActionCard({
  href,
  title,
  subtitle,
  icon: Icon,
}: {
  href: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-foreground shadow-xs transition-colors hover:border-brand/40 hover:bg-accent/50"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold leading-tight">
            {title}
          </div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">
            {subtitle}
          </div>
        </div>
      </div>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
        aria-hidden="true"
      />
    </Link>
  );
}
