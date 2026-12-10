"use client";

import React from "react";
import { Input } from "@/components/ui/Input";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  errors?: Record<string, string>;
  showErrors?: boolean;
}

export default function StepAgeWeight({
  formData,
  setFormData,
  errors = {},
  showErrors = false,
}: Props) {
  const genderOptions = [
    { id: "male", label: "Male" },
    { id: "female", label: "Female" },
  ];

  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Tell us about yourself
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          We use these baseline metrics to estimate your basal metabolic rate.
        </p>
      </div>

      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-foreground">
            Gender
          </span>
          <div className="grid grid-cols-2 gap-3" role="group" aria-label="Gender">
            {genderOptions.map((option) => {
              const isSelected = formData.gender === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    setFormData((prev: Record<string, unknown>) => ({
                      ...prev,
                      gender: option.id,
                    }))
                  }
                  className={`rounded-xl border py-3.5 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? "border-brand bg-brand text-brand-foreground"
                      : "border-border bg-background text-foreground hover:bg-accent"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
          {showErrors && errors.gender ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.gender}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="reg-age"
              className="block text-sm font-semibold text-foreground"
            >
              Age
            </label>
            <div className="relative">
              <Input
                id="reg-age"
                type="number"
                inputMode="numeric"
                min={16}
                max={100}
                placeholder="25"
                value={formData.age || ""}
                onChange={(e) =>
                  setFormData((prev: Record<string, unknown>) => ({
                    ...prev,
                    age: e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                aria-invalid={Boolean(showErrors && errors.age)}
                className="h-12 rounded-xl pr-12 text-base"
              />
              <span
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground"
                aria-hidden="true"
              >
                yrs
              </span>
            </div>
            {showErrors && errors.age ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.age}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="reg-weight"
              className="block text-sm font-semibold text-foreground"
            >
              Weight
            </label>
            <div className="relative">
              <Input
                id="reg-weight"
                type="number"
                inputMode="decimal"
                min={30}
                max={300}
                placeholder="70"
                value={formData.weight || ""}
                onChange={(e) =>
                  setFormData((prev: Record<string, unknown>) => ({
                    ...prev,
                    weight: e.target.value === "" ? "" : Number(e.target.value),
                  }))
                }
                aria-invalid={Boolean(showErrors && errors.weight)}
                className="h-12 rounded-xl pr-12 text-base"
              />
              <span
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground"
                aria-hidden="true"
              >
                kg
              </span>
            </div>
            {showErrors && errors.weight ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.weight}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
