"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Beef,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Cookie,
  Droplets,
  Flame,
  Loader2,
  Moon,
  Sun,
  UtensilsCrossed,
  Wheat,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  CalorieLog,
  ClientProfile,
  ClientProgress,
  MEAL_TYPES,
  MealType,
  formatDateParam,
  getCalorieLogs,
  getClientProfile,
  getClientProgress,
  getIngredientName,
} from "@/lib/client";
import { formatDate } from "@/lib/formatters";

interface Totals {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

interface Targets {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fats: number | null;
}

const MEAL_CONFIG: Record<MealType, { label: string; icon: typeof Coffee }> = {
  breakfast: { label: "Breakfast", icon: Coffee },
  lunch: { label: "Lunch", icon: Sun },
  dinner: { label: "Dinner", icon: Moon },
  snack: { label: "Snacks", icon: Cookie },
};

function getToday(): string {
  return formatDateParam(new Date());
}

function addDays(dateStr: string, days: number): string {
  const date = new Date(`${dateStr}T00:00:00`);
  date.setDate(date.getDate() + days);
  return formatDateParam(date);
}

function percent(consumed: number, target: number | null): number {
  if (!target || target <= 0) return 0;
  return Math.min(100, Math.round((consumed / target) * 100));
}

function getTotals(
  logs: CalorieLog[],
  progress: ClientProgress | null,
): Totals {
  if (progress) {
    return {
      calories: progress.total_calories_consumed ?? 0,
      protein: progress.total_protein_consumed ?? 0,
      carbs: progress.total_carbs_consumed ?? 0,
      fats: progress.total_fats_consumed ?? 0,
    };
  }
  return logs.reduce(
    (totals, log) => {
      if (log.status !== "saved") return totals;
      totals.calories += log.total_calories ?? 0;
      totals.protein += log.total_protein ?? 0;
      totals.carbs += log.total_carbs ?? 0;
      totals.fats += log.total_fats ?? 0;
      return totals;
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );
}

function getTargets(
  progress: ClientProgress | null,
  profile: ClientProfile | null,
): Targets {
  return {
    calories: progress?.target_calories ?? profile?.target_calories ?? null,
    protein: progress?.target_protein ?? profile?.target_protein ?? null,
    carbs: progress?.target_carbs ?? profile?.target_carbs ?? null,
    fats: progress?.target_fats ?? profile?.target_fats ?? null,
  };
}

function ingredientList(log: CalorieLog): string {
  const ingredients = log.user_final_log ?? [];
  if (ingredients.length === 0) return "No ingredients recorded";
  return ingredients
    .map((ingredient) => {
      const mass = ingredient.mass_grams ? ` (${ingredient.mass_grams}g)` : "";
      return `${getIngredientName(ingredient)}${mass}`;
    })
    .join(", ");
}

function ProgressMetricCard({
  label,
  value,
  target,
  unit,
  icon: Icon,
  colorClass,
  barClass,
}: {
  label: string;
  value: number;
  target: number | null;
  unit: string;
  icon: typeof Flame;
  colorClass: string;
  barClass: string;
}) {
  const pct = percent(value, target);
  return (
    <Card className="shadow-xs">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`rounded-lg p-2 ${colorClass}`}>
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {label}
            </p>
            <p className="text-lg font-bold tabular-nums text-foreground">
              {value.toFixed(0)}
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                {target ? `/ ${target.toFixed(0)} ${unit}` : unit}
              </span>
            </p>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-progress-track">
          <div
            className={`h-full rounded-full transition-all ${barClass}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="mt-1.5 text-right text-[11px] text-muted-foreground">
          {target ? `${pct}% of target` : "Target not set"}
        </p>
      </CardContent>
    </Card>
  );
}

export default function CalorieHistoryPage() {
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [dateInput, setDateInput] = useState(selectedDate);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [logs, setLogs] = useState<CalorieLog[]>([]);
  const [progress, setProgress] = useState<ClientProgress | null>(null);
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDateInput(selectedDate);
  }, [selectedDate]);

  // Fetch profile once on mount (fixes previous double-fetch on selectedDate)
  useEffect(() => {
    let active = true;
    void getClientProfile()
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const loadDay = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dayLogs, progressRows] = await Promise.all([
        getCalorieLogs(selectedDate),
        getClientProgress(selectedDate, selectedDate).catch(() => []),
      ]);
      setLogs(dayLogs);
      setProgress(
        progressRows.find((row) => row.log_date === selectedDate) ?? null,
      );
    } catch (loadError) {
      console.error("Failed to load meal history", loadError);
      setError("Could not load meal history for this date.");
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadDay();
  }, [loadDay]);

  const savedLogs = useMemo(
    () => logs.filter((log) => log.status === "saved"),
    [logs],
  );
  const totals = useMemo(
    () => getTotals(savedLogs, progress),
    [progress, savedLogs],
  );
  const targets = useMemo(
    () => getTargets(progress, profile),
    [progress, profile],
  );
  const hasAnyMeals = savedLogs.length > 0;
  const isSelectedToday = selectedDate === getToday();

  const goToPrevDay = () => setSelectedDate((date) => addDays(date, -1));
  const goToNextDay = () => {
    const next = addDays(selectedDate, 1);
    if (next <= getToday()) setSelectedDate(next);
  };
  const handleDateJump = () => {
    if (dateInput && dateInput <= getToday()) setSelectedDate(dateInput);
    setShowDatePicker(false);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meal History"
        description="Review your daily calorie and macronutrient logs by date."
        breadcrumbs={[
          { label: "Calorie Tracker", href: "/client/calorie-tracker" },
          { label: "History" },
        ]}
        action={
          <Button variant="outline" size="sm" asChild>
            <Link href="/client/calorie-tracker">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Tracker
            </Link>
          </Button>
        }
      />

      {/* Date Navigation */}
      <Card>
        <CardContent className="px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={goToPrevDay}
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Previous</span>
            </Button>

            <div className="flex items-center gap-2.5 text-center">
              <button
                type="button"
                onClick={() => setShowDatePicker((open) => !open)}
                className="rounded-lg p-2 text-brand transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Jump to date"
                title="Jump to date"
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
              </button>
              <div>
                <p className="text-base font-bold text-foreground sm:text-lg">
                  {isSelectedToday
                    ? "Today"
                    : formatDate(selectedDate, {
                        weekday: "long",
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                </p>
                {isSelectedToday ? (
                  <p className="text-xs text-muted-foreground">
                    {formatDate(selectedDate, {
                      weekday: "long",
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                ) : null}
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={goToNextDay}
              disabled={selectedDate >= getToday()}
              aria-label="Next day"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          {showDatePicker ? (
            <div className="mt-3.5 flex items-center justify-center gap-2.5 border-t border-border pt-3.5">
              <input
                type="date"
                aria-label="Select history date"
                value={dateInput}
                max={getToday()}
                onChange={(event) => setDateInput(event.target.value)}
                className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="button" onClick={handleDateJump} size="sm">
                Go
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <ErrorState
          title="Could not load history"
          message={error}
          onRetry={() => void loadDay()}
        />
      ) : loading ? (
        <Card>
          <CardContent className="flex justify-center py-14">
            <Loader2 className="h-7 w-7 animate-spin text-brand" />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <ProgressMetricCard
              label="Calories"
              value={totals.calories}
              target={targets.calories}
              unit="kcal"
              icon={Flame}
              colorClass="bg-calories/15 text-calories"
              barClass="bg-calories"
            />
            <ProgressMetricCard
              label="Protein"
              value={totals.protein}
              target={targets.protein}
              unit="g"
              icon={Beef}
              colorClass="bg-protein/15 text-protein"
              barClass="bg-protein"
            />
            <ProgressMetricCard
              label="Carbs"
              value={totals.carbs}
              target={targets.carbs}
              unit="g"
              icon={Wheat}
              colorClass="bg-carbs/15 text-carbs"
              barClass="bg-carbs"
            />
            <ProgressMetricCard
              label="Fat"
              value={totals.fats}
              target={targets.fats}
              unit="g"
              icon={Droplets}
              colorClass="bg-fats/15 text-fats"
              barClass="bg-fats"
            />
          </div>

          {!hasAnyMeals ? (
            <EmptyState
              icon={<UtensilsCrossed className="h-6 w-6" aria-hidden="true" />}
              title="No meals logged for this day"
              description="Meals saved manually or via AI photo scanning appear here with full calorie and macro breakdowns."
              actionLabel="Log a Meal"
              actionHref="/client/calorie-tracker"
            />
          ) : (
            <div className="space-y-4">
              {MEAL_TYPES.map((mealType) => {
                const config = MEAL_CONFIG[mealType];
                const Icon = config.icon;
                const mealLogs = savedLogs.filter(
                  (log) => log.meal_type === mealType,
                );
                if (mealLogs.length === 0) return null;
                const mealTotals = getTotals(mealLogs, null);

                return (
                  <Card key={mealType} className="overflow-hidden shadow-xs">
                    <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-brand">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div>
                          <CardTitle className="text-base text-card-foreground">
                            {config.label}
                          </CardTitle>
                          <p className="text-xs text-muted-foreground">
                            {mealLogs.length} entr
                            {mealLogs.length === 1 ? "y" : "ies"}
                          </p>
                        </div>
                      </div>
                      <span className="text-base font-bold tabular-nums text-foreground">
                        {mealTotals.calories.toFixed(0)}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          kcal
                        </span>
                      </span>
                    </CardHeader>

                    <CardContent className="p-0">
                      {/* Mobile Cards */}
                      <div className="divide-y divide-border sm:hidden">
                        {mealLogs.map((log) => (
                          <div key={log.id} className="space-y-2 p-4">
                            <p className="text-sm font-medium text-foreground">
                              {ingredientList(log)}
                            </p>
                            <div className="flex flex-wrap gap-3 text-xs tabular-nums text-muted-foreground">
                              <span className="font-semibold text-foreground">
                                {(log.total_calories ?? 0).toFixed(0)} kcal
                              </span>
                              <span>P: {(log.total_protein ?? 0).toFixed(0)}g</span>
                              <span>C: {(log.total_carbs ?? 0).toFixed(0)}g</span>
                              <span>F: {(log.total_fats ?? 0).toFixed(0)}g</span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden overflow-x-auto sm:block">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-muted/40 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              <th className="px-5 py-2.5 text-left">
                                Ingredients
                              </th>
                              <th className="px-3 py-2.5 text-right">Cal</th>
                              <th className="px-3 py-2.5 text-right">P</th>
                              <th className="px-3 py-2.5 text-right">C</th>
                              <th className="px-5 py-2.5 text-right">F</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border">
                            {mealLogs.map((log) => (
                              <tr key={log.id} className="hover:bg-muted/30">
                                <td className="px-5 py-3 font-medium text-foreground">
                                  {ingredientList(log)}
                                </td>
                                <td className="px-3 py-3 text-right font-semibold tabular-nums text-foreground">
                                  {(log.total_calories ?? 0).toFixed(0)}
                                </td>
                                <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">
                                  {(log.total_protein ?? 0).toFixed(0)}g
                                </td>
                                <td className="px-3 py-3 text-right tabular-nums text-muted-foreground">
                                  {(log.total_carbs ?? 0).toFixed(0)}g
                                </td>
                                <td className="px-5 py-3 text-right tabular-nums text-muted-foreground">
                                  {(log.total_fats ?? 0).toFixed(0)}g
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
