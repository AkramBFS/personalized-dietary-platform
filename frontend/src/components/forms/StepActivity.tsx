"use client";

import React from "react";
import { Check } from "lucide-react";

const LEVELS_FALLBACK: ActivityLevel[] = [
  { id: "sedentary", value: "sedentary", label: "Sedentary", description: "Little to no regular exercise" },
  { id: "light", value: "light", label: "Lightly Active", description: "Light exercise 1–3 days per week" },
  { id: "moderate", value: "moderate", label: "Moderately Active", description: "Moderate training 3–5 days per week" },
  { id: "active", value: "active", label: "Very Active", description: "Intense training 6–7 days per week" },
];

interface ActivityLevel {
  id?: number | string;
  name?: string;
  value?: string;
  label?: string;
  description?: string;
}

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  activityLevels?: ActivityLevel[];
  errors?: Record<string, string>;
  showErrors?: boolean;
}

export default function StepActivity({
  formData,
  setFormData,
  activityLevels = [],
  errors = {},
  showErrors = false,
}: Props) {
  const options =
    Array.isArray(activityLevels) && activityLevels.length > 0
      ? activityLevels
      : LEVELS_FALLBACK;

  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          How active are you?
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          This helps estimate your daily energy needs accurately.
        </p>
      </div>

      <div className="w-full max-w-md space-y-3" role="group" aria-label="Activity level">
        {options.map((level) => {
          const optionLabel = level.label ?? level.name ?? level.value ?? "";
          const optionValue = level.value ?? level.name ?? level.label ?? "";
          const isSelected = formData.activityLevel === optionValue;

          return (
            <button
              key={String(level.id ?? optionValue)}
              type="button"
              aria-pressed={isSelected}
              onClick={() =>
                setFormData((prev: Record<string, unknown>) => ({
                  ...prev,
                  activityLevel: optionValue,
                }))
              }
              className={`flex w-full items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                isSelected
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-border bg-background text-foreground hover:bg-accent"
              }`}
            >
              <div>
                <div className="text-base font-semibold">{optionLabel}</div>
                {level.description ? (
                  <p
                    className={`mt-0.5 text-xs ${
                      isSelected
                        ? "text-brand-foreground/85"
                        : "text-muted-foreground"
                    }`}
                  >
                    {level.description}
                  </p>
                ) : null}
              </div>
              {isSelected ? (
                <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
              ) : null}
            </button>
          );
        })}

        {showErrors && errors.activityLevel ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.activityLevel}
          </p>
        ) : null}
      </div>
    </div>
  );
}
