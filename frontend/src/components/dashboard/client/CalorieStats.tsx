"use client";

import React from "react";
import { Flame, Target } from "lucide-react";

interface CalorieStatsProps {
  intakeCalories: number;
  targetCalories: number;
}

export default function CalorieStats({ intakeCalories, targetCalories }: CalorieStatsProps) {
  const remainingCalories = Math.max(targetCalories - intakeCalories, 0);
  const progressPercent = targetCalories > 0 ? Math.min((intakeCalories / targetCalories) * 100, 100) : 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Calories Today
          </span>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <Flame className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 mb-1.5 text-2xl font-bold leading-tight tracking-tight tabular-nums text-foreground sm:text-3xl">
          {Math.round(intakeCalories)} kcal
        </div>
        <div className="text-sm text-muted-foreground">{Math.round(progressPercent)}% of target</div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            Remaining
          </span>
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-foreground">
            <Target className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-3 mb-1.5 text-2xl font-bold leading-tight tracking-tight tabular-nums text-foreground sm:text-3xl">
          {Math.round(remainingCalories)} kcal
        </div>
        <div className="text-sm text-muted-foreground">
          Daily goal: {Math.round(targetCalories)} kcal
        </div>
      </div>
    </div>
  );
}

