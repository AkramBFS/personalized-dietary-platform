"use client";

import React, { useRef } from "react";
import { Check } from "lucide-react";
import type { LookupItem } from "@/lib/lookups";
import { Input } from "@/components/ui/Input";

const GOALS_FALLBACK = [
  "Weight Loss",
  "Muscle Gain",
  "Improve Fitness",
  "Endurance",
  "Other",
];

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  goals?: LookupItem[];
  errors?: Record<string, string>;
  showErrors?: boolean;
}

export default function StepGoal({
  formData,
  setFormData,
  goals,
  errors = {},
  showErrors = false,
}: Props) {
  const goalsList =
    Array.isArray(goals) && goals.length > 0
      ? goals.map((g) => g.name ?? "").filter(Boolean)
      : GOALS_FALLBACK;
  const isOtherSelected = formData.goal === "Other";
  const otherInputRef = useRef<HTMLInputElement | null>(null);

  const handleSelect = (g: string) => {
    setFormData((prev: Record<string, unknown>) => ({
      ...prev,
      goal: g,
      goalCustom: g === "Other" ? prev.goalCustom : "",
    }));
    if (g === "Other") {
      requestAnimationFrame(() => otherInputRef.current?.focus());
    }
  };

  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          What is your primary goal?
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Select the option that best reflects what you want to achieve with
          SVMB.
        </p>
      </div>

      <div className="w-full max-w-md space-y-4">
        <div className="grid grid-cols-1 gap-3" role="group" aria-label="Primary goal">
          {goalsList.map((g) => {
            const isSelected = formData.goal === g;
            return (
              <button
                key={g}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelect(g)}
                className={`flex w-full items-center justify-between rounded-xl border px-5 py-4 text-left text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-background text-foreground hover:bg-accent"
                }`}
              >
                <span>{g}</span>
                {isSelected ? (
                  <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>

        {showErrors && errors.goal ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.goal}
          </p>
        ) : null}

        {isOtherSelected ? (
          <div className="space-y-2 pt-2">
            <label
              htmlFor="reg-goal-custom"
              className="block text-sm font-semibold text-foreground"
            >
              Describe your goal
            </label>
            <Input
              ref={otherInputRef}
              id="reg-goal-custom"
              value={formData.goalCustom || ""}
              onChange={(e) =>
                setFormData((prev: Record<string, unknown>) => ({
                  ...prev,
                  goalCustom: e.target.value,
                }))
              }
              placeholder="e.g., Training for a half marathon"
              aria-invalid={Boolean(showErrors && errors.goalCustom)}
              className="h-12 rounded-xl"
            />
            {showErrors && errors.goalCustom ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.goalCustom}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
