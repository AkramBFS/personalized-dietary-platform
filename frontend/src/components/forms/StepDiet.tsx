"use client";

import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DIETS_FALLBACK = [
  { value: "none", label: "None" },
  { value: "omnivore", label: "Omnivore" },
  { value: "vegetarian", label: "Vegetarian" },
  { value: "vegan", label: "Vegan" },
  { value: "keto", label: "Keto" },
  { value: "paleo", label: "Paleo" },
];

interface DietOption {
  value?: string | number;
  label?: string;
  name?: string;
}

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  diets?: DietOption[];
  errors?: Record<string, string>;
  showErrors?: boolean;
}

export default function StepDiet({
  formData,
  setFormData,
  diets = [],
  errors = {},
  showErrors = false,
}: Props) {
  const options =
    Array.isArray(diets) && diets.length > 0
      ? diets
          .map((d) => ({
            key: String(d.value ?? d.label ?? d.name ?? ""),
            label: String(d.label ?? d.name ?? d.value ?? ""),
          }))
          .filter((d) => d.label)
      : DIETS_FALLBACK.map((d) => ({ key: d.value, label: d.label }));

  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Dietary Preferences
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Let us know if you follow a specific eating pattern.
        </p>
      </div>

      <div className="w-full max-w-md space-y-2">
        <label
          htmlFor="reg-diet"
          className="block text-sm font-semibold text-foreground"
        >
          Diet Preference
        </label>
        <Select
          value={formData.diet || ""}
          onValueChange={(value) =>
            setFormData((prev: Record<string, unknown>) => ({
              ...prev,
              diet: value,
            }))
          }
        >
          <SelectTrigger
            id="reg-diet"
            aria-invalid={Boolean(showErrors && errors.diet)}
            className="h-12 w-full rounded-xl bg-background"
          >
            <SelectValue placeholder="Choose a diet..." />
          </SelectTrigger>
          <SelectContent className="max-h-64">
            {options.map((diet) => (
              <SelectItem key={diet.key} value={diet.label}>
                {diet.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {showErrors && errors.diet ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.diet}
          </p>
        ) : null}
      </div>
    </div>
  );
}
