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

export default function StepHeight({
  formData,
  setFormData,
  errors = {},
  showErrors = false,
}: Props) {
  const heightValue = Number(formData.height) || 170;

  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          How tall are you?
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Adjust the slider or type your height directly in centimeters.
        </p>
      </div>

      <div className="flex w-full max-w-md flex-col items-center space-y-8">
        <div className="rounded-2xl border border-border bg-muted/40 px-10 py-6 text-center">
          <div className="text-5xl font-bold tabular-nums tracking-tight text-brand sm:text-6xl">
            {heightValue}
            <span className="ml-2 text-lg font-semibold uppercase text-muted-foreground">
              cm
            </span>
          </div>
        </div>

        <div className="w-full space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="reg-height-slider"
              className="block text-sm font-semibold text-foreground"
            >
              Height slider (120–250 cm)
            </label>
            <input
              id="reg-height-slider"
              type="range"
              min={120}
              max={250}
              step={1}
              value={Math.min(250, Math.max(120, heightValue))}
              onChange={(e) =>
                setFormData((prev: Record<string, unknown>) => ({
                  ...prev,
                  height: Number(e.target.value),
                }))
              }
              className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-secondary accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            <div className="flex justify-between text-xs font-medium text-muted-foreground">
              <span>120 cm</span>
              <span>185 cm</span>
              <span>250 cm</span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2">
            <label
              htmlFor="reg-height-input"
              className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
            >
              Exact height (cm)
            </label>
            <Input
              id="reg-height-input"
              type="number"
              inputMode="numeric"
              min={120}
              max={250}
              value={formData.height || ""}
              onChange={(e) =>
                setFormData((prev: Record<string, unknown>) => ({
                  ...prev,
                  height: e.target.value === "" ? "" : Number(e.target.value),
                }))
              }
              aria-invalid={Boolean(showErrors && errors.height)}
              className="h-11 rounded-xl"
            />
            {showErrors && errors.height ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.height}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
