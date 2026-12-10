"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  Flame,
  Loader2,
  Plus,
  Target,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ErrorState } from "@/components/ui/ErrorState";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  ClientConsultation,
  ClientUserPlan,
  formatDateParam,
  getClientConsultations,
  getClientProfile,
  getClientProgress,
  getClientUserPlans,
} from "@/lib/client";
import { formatClientName } from "@/lib/utils";
import {
  formatDate,
  formatTimeString,
  getTimeOfDayGreeting,
} from "@/lib/formatters";

interface ChartPoint {
  date: string;
  name: string;
  intake: number;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function getPlanTitle(plan: ClientUserPlan | null): string {
  return plan?.plan?.title ?? plan?.plan_title ?? "No Active Plan";
}

export default function ClientDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileName, setProfileName] = useState("there");
  const [activePlan, setActivePlan] = useState<ClientUserPlan | null>(null);
  const [nextConsultation, setNextConsultation] =
    useState<ClientConsultation | null>(null);
  const [todayIntake, setTodayIntake] = useState(0);
  const [todayMacros, setTodayMacros] = useState({
    protein: 0,
    carbs: 0,
    fats: 0,
  });
  const [dailyTarget, setDailyTarget] = useState<number | null>(null);
  const [goalAchieved, setGoalAchieved] = useState(false);
  const [chartData, setChartData] = useState<ChartPoint[]>([]);
  const [showTargetsReminder, setShowTargetsReminder] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const today = new Date();
    const startDate = formatDateParam(addDays(today, -6));
    const endDate = formatDateParam(today);

    try {
      const [profile, plans, progress, consultations] = await Promise.all([
        getClientProfile(),
        getClientUserPlans().catch(() => []),
        getClientProgress(startDate, endDate).catch(() => []),
        getClientConsultations().catch(() => []),
      ]);

      setProfileName(formatClientName(profile.username));

      const currentPlan =
        plans.find((plan) => plan.status === "active") ?? null;
      setActivePlan(currentPlan);

      const upcoming =
        consultations
          .filter((consultation) => consultation.status === "scheduled")
          .sort(
            (a, b) =>
              new Date(
                `${a.appointment_date}T${a.start_time ?? "00:00"}`,
              ).getTime() -
              new Date(
                `${b.appointment_date}T${b.start_time ?? "00:00"}`,
              ).getTime(),
          )[0] ?? null;
      setNextConsultation(upcoming);

      const todayStr = formatDateParam(today);
      const progressByDate = new Map(
        progress.map((log) => [log.log_date, log]),
      );
      const todayLog = progressByDate.get(todayStr);
      const resolvedTargets = {
        calories: todayLog?.target_calories ?? profile.target_calories ?? null,
        protein: todayLog?.target_protein ?? profile.target_protein ?? null,
        carbs: todayLog?.target_carbs ?? profile.target_carbs ?? null,
        fats: todayLog?.target_fats ?? profile.target_fats ?? null,
      };

      setTodayIntake(todayLog?.total_calories_consumed ?? 0);
      setTodayMacros({
        protein: todayLog?.total_protein_consumed ?? 0,
        carbs: todayLog?.total_carbs_consumed ?? 0,
        fats: todayLog?.total_fats_consumed ?? 0,
      });
      setDailyTarget(resolvedTargets.calories);
      setGoalAchieved(todayLog?.is_goal_achieved ?? false);
      setShowTargetsReminder(
        Object.values(resolvedTargets).some(
          (value) => value === null || value === undefined || value <= 0,
        ),
      );

      const points: ChartPoint[] = [];
      for (let offset = -6; offset <= 0; offset += 1) {
        const date = addDays(today, offset);
        const dateStr = formatDateParam(date);
        const log = progressByDate.get(dateStr);
        points.push({
          date: dateStr,
          name: date.toLocaleDateString("en-US", { weekday: "short" }),
          intake: log?.total_calories_consumed ?? 0,
        });
      }
      setChartData(points);
    } catch (err) {
      console.error("Failed to load dashboard data", err);
      setError("We couldn't load your dashboard summary. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData]);

  const remainingCalories =
    dailyTarget !== null ? Math.max(0, dailyTarget - todayIntake) : null;
  const progressPercentage = useMemo(() => {
    if (!dailyTarget) return 0;
    return Math.min(100, (todayIntake / dailyTarget) * 100);
  }, [dailyTarget, todayIntake]);

  const chartScaleMax = useMemo(() => {
    const maxIntake = Math.max(0, ...chartData.map((d) => d.intake));
    const targetVal = dailyTarget && dailyTarget > 0 ? dailyTarget : 2000;
    return Math.max(
      2400,
      Math.ceil(Math.max(maxIntake, targetVal * 1.15) / 400) * 400,
    );
  }, [chartData, dailyTarget]);

  const targetMarkerPercent = useMemo(() => {
    const targetVal = dailyTarget && dailyTarget > 0 ? dailyTarget : 2000;
    return Math.min(100, Math.max(0, (targetVal / chartScaleMax) * 100));
  }, [dailyTarget, chartScaleMax]);

  const donutCircumference = 2 * Math.PI * 40;
  const donutStrokeDashoffset =
    donutCircumference - (progressPercentage / 100) * donutCircumference;

  if (loading) {
    return (
      <div className="flex h-[55vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <ErrorState
          title="Dashboard unavailable"
          message={error}
          onRetry={() => void fetchDashboardData()}
        />
      </div>
    );
  }

  const greeting = getTimeOfDayGreeting();

  return (
    <div className="flex flex-col gap-6 pb-8">
      {showTargetsReminder ? (
        <div className="flex flex-col gap-4 rounded-xl border border-brand/25 bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-brand">
              <Target className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand">
                Set Your Daily Nutrition Targets
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Add calorie, protein, carbs, and fat targets in your profile to
                track daily completion accurately.
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="w-full sm:w-auto shrink-0">
            <Link href="/client/profile">Set Targets</Link>
          </Button>
        </div>
      ) : null}

      {/* Hero Welcome Banner */}
      <section className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Client Overview
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-card-foreground sm:text-4xl">
              {greeting}, {profileName}
            </h1>
          </div>
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/client/calorie-tracker?tab=ai">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Log Meal
            </Link>
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
          <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Actions
          </span>
          <Button asChild variant="outline" size="sm">
            <Link href="/client/calorie-tracker?tab=ai">
              <Camera className="h-4 w-4 text-brand" aria-hidden="true" />
              AI Meal Scan
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/client/calorie-tracker?tab=manual">
              <Utensils className="h-4 w-4 text-brand" aria-hidden="true" />
              Manual Entry
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/consultations">
              <Calendar className="h-4 w-4 text-brand" aria-hidden="true" />
              Book Consultation
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/client/meal-plans">
              <ClipboardList className="h-4 w-4 text-brand" aria-hidden="true" />
              My Meal Plans
            </Link>
          </Button>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Today's Intake & Macros */}
        <Card className="flex flex-col justify-between lg:col-span-4">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Flame className="h-4 w-4 text-brand" aria-hidden="true" />
                Today&apos;s Nutrition
              </CardTitle>
              {goalAchieved ? (
                <StatusBadge status="completed" label="Goal Met" />
              ) : null}
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col justify-between gap-5 pt-2">
            <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
              <svg
                viewBox="0 0 100 100"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="var(--progress-track)"
                  strokeWidth="10"
                />
                {progressPercentage > 0 ? (
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke="var(--brand)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={donutCircumference}
                    strokeDashoffset={donutStrokeDashoffset}
                  />
                ) : null}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-bold tabular-nums text-foreground">
                  {todayIntake.toFixed(0)}
                </span>
                <span className="text-xs text-muted-foreground">
                  {dailyTarget ? `/ ${dailyTarget.toFixed(0)} kcal` : "kcal"}
                </span>
              </div>
            </div>

            <div className="space-y-2.5 border-t border-border pt-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full bg-protein" />
                  Protein
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {todayMacros.protein.toFixed(0)} g
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full bg-carbs" />
                  Carbs
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {todayMacros.carbs.toFixed(0)} g
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full bg-fats" />
                  Fats
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {todayMacros.fats.toFixed(0)} g
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right: 3 Non-Duplicate Stat Cards + 7-Day Progress */}
        <div className="flex flex-col gap-6 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Active Meal Plan */}
            <Card className="flex flex-col justify-between">
              <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Current Plan
                  </span>
                  <ClipboardList
                    className="h-4 w-4 text-brand"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold text-card-foreground">
                    {getPlanTitle(activePlan)}
                  </p>
                  {activePlan ? (
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Progress</span>
                        <span className="font-semibold text-foreground">
                          {Math.round(activePlan.progress_percent ?? 0)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-progress-track">
                        <div
                          className="h-full rounded-full bg-brand transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(0, activePlan.progress_percent ?? 0))}%`,
                          }}
                        />
                      </div>
                      <Link
                        href={`/client/meal-plans/${activePlan.id}`}
                        className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-brand hover:underline"
                      >
                        Open Today&apos;s Meals
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : (
                    <Link
                      href="/marketplace"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                    >
                      Browse Marketplace
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Remaining Today */}
            <Card className="flex flex-col justify-between">
              <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Remaining Today
                  </span>
                  <Target className="h-4 w-4 text-brand" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums text-card-foreground">
                    {remainingCalories !== null
                      ? `${remainingCalories.toFixed(0)} kcal`
                      : "Not set"}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {dailyTarget !== null
                      ? `${progressPercentage.toFixed(0)}% of ${dailyTarget.toFixed(0)} kcal target`
                      : "Set a target in Profile to track remaining intake."}
                  </p>
                  {goalAchieved ? (
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Daily goal reached
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            {/* Next Consultation */}
            <Card className="flex flex-col justify-between">
              <CardContent className="flex h-full flex-col justify-between gap-4 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Next Consultation
                  </span>
                  <Calendar className="h-4 w-4 text-brand" aria-hidden="true" />
                </div>
                <div>
                  {nextConsultation ? (
                    <>
                      <p className="truncate text-base font-bold text-card-foreground">
                        {formatDate(nextConsultation.appointment_date, {
                          month: "short",
                          day: "numeric",
                        })}
                        {nextConsultation.start_time
                          ? ` · ${formatTimeString(nextConsultation.start_time)}`
                          : ""}
                      </p>
                      <p className="mt-1 text-xs font-medium text-muted-foreground">
                        {nextConsultation.zoom_link
                          ? "Video link ready"
                          : "Video link pending"}
                      </p>
                      <Link
                        href="/client/consultations"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        View Details
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </>
                  ) : (
                    <>
                      <p className="text-base font-bold text-card-foreground">
                        None Scheduled
                      </p>
                      <Link
                        href="/consultations"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                      >
                        Book a Consultation
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 7-Day Calorie Progress */}
          <Card className="flex-1">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-4">
              <CardTitle className="text-base">
                7-Day Calorie Intake vs Target
              </CardTitle>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-brand" />
                  Intake
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-0.5 w-3 bg-ember" />
                  Target
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-[40px_1fr_84px] gap-3 text-[11px] font-medium text-muted-foreground">
                <div />
                <div className="flex justify-between">
                  <span>0</span>
                  <span>{Math.round(chartScaleMax * 0.5)}</span>
                  <span>{chartScaleMax} kcal</span>
                </div>
                <div />
              </div>

              <div className="space-y-3">
                {chartData.map((point) => {
                  const barPct = Math.min(
                    100,
                    Math.max(0, (point.intake / chartScaleMax) * 100),
                  );
                  const pctOfTarget =
                    dailyTarget && dailyTarget > 0
                      ? Math.round((point.intake / dailyTarget) * 100)
                      : 0;

                  return (
                    <div
                      key={point.date}
                      className="grid grid-cols-[40px_1fr_84px] items-center gap-3"
                    >
                      <span className="text-xs font-semibold text-foreground">
                        {point.name}
                      </span>
                      <div className="relative flex h-2.5 items-center rounded-full bg-progress-track">
                        <div
                          className="h-full rounded-full bg-brand transition-all"
                          style={{ width: `${barPct}%` }}
                        />
                        <div
                          className="absolute -top-1 -bottom-1 z-10 w-0 border-l-2 border-dashed border-ember"
                          style={{ left: `${targetMarkerPercent}%` }}
                          title={
                            dailyTarget
                              ? `Target: ${dailyTarget.toFixed(0)} kcal`
                              : "Reference target: 2000 kcal"
                          }
                        />
                      </div>
                      <span className="text-right text-xs tabular-nums text-muted-foreground">
                        {point.intake.toFixed(0)}
                        {dailyTarget ? ` (${pctOfTarget}%)` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
