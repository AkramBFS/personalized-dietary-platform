"use client";

import React from "react";
import Link from "next/link";
import { Clock, History, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { CalorieLog, MealType } from "@/lib/client";

interface CalorieDailySummaryProps {
  logsLoading: boolean;
  todayLogs: CalorieLog[];
  todayTotals: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
  dailyTarget: number | null;
  totalToday: number;
  macroTargets: { protein: number; carbs: number; fats: number };
  mealTypes: readonly MealType[];
  mealLabels: Record<MealType, string>;
  mealSummary: (logs: CalorieLog[], type: MealType) => CalorieLog[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getIngredientName: (item: any) => string;
}

export default function CalorieDailySummary({
  logsLoading,
  todayLogs,
  todayTotals,
  dailyTarget,
  totalToday,
  macroTargets,
  mealTypes,
  mealLabels,
  mealSummary,
  getIngredientName,
}: CalorieDailySummaryProps) {
  return (
    <div className="order-2 space-y-4 lg:order-1">
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 border-b border-border pb-3">
          <CardTitle className="flex items-center gap-2 text-base text-card-foreground">
            <Clock className="h-4 w-4 text-brand" aria-hidden="true" />
            Today&apos;s Log
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          {logsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-brand" />
            </div>
          ) : (
            <div className="space-y-4">
              {mealTypes.map((type) => {
                const logs = mealSummary(todayLogs, type);
                const calories = logs.reduce(
                  (sum, log) => sum + (log.total_calories ?? 0),
                  0,
                );
                return (
                  <div
                    key={type}
                    className="border-b border-border pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-foreground">
                          {mealLabels[type]}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {logs.length > 0
                            ? logs
                                .flatMap((log) => log.user_final_log ?? [])
                                .map(getIngredientName)
                                .join(", ")
                            : `No ${mealLabels[type].toLowerCase()} logged`}
                        </p>
                      </div>
                      {logs.length > 0 ? (
                        <span className="shrink-0 rounded-md bg-accent px-2 py-0.5 text-xs font-bold tabular-nums text-brand">
                          {calories.toFixed(0)} kcal
                        </span>
                      ) : null}
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between border-t border-border pt-3 text-sm">
                <span className="font-medium text-muted-foreground">
                  Total Today
                </span>
                <span className="font-bold tabular-nums text-foreground">
                  {totalToday.toFixed(0)}
                  {dailyTarget ? (
                    <span className="text-xs font-normal text-muted-foreground">
                      {" "}
                      / {dailyTarget.toFixed(0)} kcal
                    </span>
                  ) : (
                    <span className="text-xs font-normal text-muted-foreground">
                      {" "}
                      kcal
                    </span>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-border pt-3">
                {[
                  {
                    label: "Protein",
                    val: todayTotals.protein,
                    target: macroTargets.protein,
                  },
                  {
                    label: "Carbs",
                    val: todayTotals.carbs,
                    target: macroTargets.carbs,
                  },
                  {
                    label: "Fat",
                    val: todayTotals.fats,
                    target: macroTargets.fats,
                  },
                ].map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg bg-muted/40 px-2.5 py-2 text-center"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {m.label}
                    </p>
                    <p className="text-sm font-bold tabular-nums text-foreground">
                      {m.val.toFixed(0)}g
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {m.target ? `/ ${m.target.toFixed(0)}g` : "No target"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Button variant="outline" asChild className="w-full">
        <Link href="/client/calorie-tracker/history">
          <History className="h-4 w-4" aria-hidden="true" />
          View Meal History
        </Link>
      </Button>
    </div>
  );
}
