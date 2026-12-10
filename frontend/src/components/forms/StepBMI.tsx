"use client";

import React from "react";
import { Info } from "lucide-react";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  metrics: { bmi: string; bmr: number } | null;
}

function getBmiCategory(bmiStr: string): string {
  const bmi = Number(bmiStr);
  if (!Number.isFinite(bmi)) return "";
  if (bmi < 18.5) return "Underweight range";
  if (bmi < 25) return "Healthy weight range";
  if (bmi < 30) return "Overweight range";
  return "Obesity range";
}

export default function StepBMI({ metrics }: Props) {
  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Your Health Metrics
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Preliminary baseline calculated from your age, weight, height, and
          gender.
        </p>
      </div>

      <div className="w-full max-w-md space-y-4">
        <div className="rounded-2xl border border-border bg-muted/30 p-6 text-center">
          {metrics ? (
            <div className="grid grid-cols-2 gap-4 divide-x divide-border">
              <div className="space-y-1 px-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Estimated BMI
                </p>
                <p className="text-4xl font-bold tabular-nums text-brand">
                  {metrics.bmi}
                </p>
                <p className="text-xs font-medium text-muted-foreground">
                  {getBmiCategory(metrics.bmi)}
                </p>
              </div>
              <div className="space-y-1 px-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Estimated BMR
                </p>
                <p className="text-4xl font-bold tabular-nums text-brand">
                  {metrics.bmr}
                </p>
                <p className="text-xs font-medium text-muted-foreground">
                  kcal / day at rest
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-destructive">
              Please complete your age, gender, weight, and height in previous
              steps to calculate these metrics.
            </p>
          )}
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-4 text-left">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Calculated with the Mifflin-St Jeor equation for informational
            baseline tracking. Your SVMB profile will finalize daily calorie
            targets upon completing registration.
          </p>
        </div>
      </div>
    </div>
  );
}
