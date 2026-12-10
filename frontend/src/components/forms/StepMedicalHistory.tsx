"use client";

import React, { useRef } from "react";
import { Check } from "lucide-react";
import { Input } from "@/components/ui/Input";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  errors?: Record<string, string>;
  showErrors?: boolean;
}

const CONDITIONS = [
  "None",
  "Diabetes",
  "Hypertension",
  "Thyroid Issues",
  "PCOS",
  "High Cholesterol",
  "Other",
];

export default function StepMedicalHistory({
  formData,
  setFormData,
  errors = {},
  showErrors = false,
}: Props) {
  const selected: string[] = formData.medicalConditions || [];
  const isOtherSelected = selected.includes("Other");
  const otherInputRef = useRef<HTMLInputElement | null>(null);

  const toggleCondition = (condition: string) => {
    if (condition === "None") {
      setFormData((prev: Record<string, unknown>) => ({
        ...prev,
        medicalConditions: ["None"],
        medicalConditionsCustom: "",
      }));
      return;
    }

    const filtered = selected.filter((c) => c !== "None");

    if (filtered.includes(condition)) {
      setFormData((prev: Record<string, unknown>) => ({
        ...prev,
        medicalConditions: filtered.filter((c) => c !== condition),
        medicalConditionsCustom:
          condition === "Other" ? "" : prev.medicalConditionsCustom,
      }));
    } else {
      setFormData((prev: Record<string, unknown>) => ({
        ...prev,
        medicalConditions: [...filtered, condition],
      }));
      if (condition === "Other") {
        requestAnimationFrame(() => otherInputRef.current?.focus());
      }
    }
  };

  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Medical History
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Select all conditions that apply (or &ldquo;None&rdquo;). This helps
          your nutritionist tailor plans safely.
        </p>
      </div>

      <div className="w-full max-w-md space-y-4">
        <div
          className="grid grid-cols-1 gap-2.5"
          role="group"
          aria-label="Medical conditions"
        >
          {CONDITIONS.map((condition) => {
            const isChecked = selected.includes(condition);
            return (
              <button
                key={condition}
                type="button"
                aria-pressed={isChecked}
                onClick={() => toggleCondition(condition)}
                className={`flex w-full items-center justify-between rounded-xl border px-5 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isChecked
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-background text-foreground hover:bg-accent"
                }`}
              >
                <span className="text-base font-semibold">{condition}</span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                    isChecked
                      ? "border-brand-foreground bg-brand-foreground text-brand"
                      : "border-border bg-transparent"
                  }`}
                  aria-hidden="true"
                >
                  {isChecked ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
              </button>
            );
          })}
        </div>

        {showErrors && errors.medicalConditions ? (
          <p role="alert" className="text-sm text-destructive">
            {errors.medicalConditions}
          </p>
        ) : null}

        {isOtherSelected ? (
          <div className="space-y-2 pt-2">
            <label
              htmlFor="reg-medical-custom"
              className="block text-sm font-semibold text-foreground"
            >
              Please specify other conditions
            </label>
            <Input
              ref={otherInputRef}
              id="reg-medical-custom"
              value={formData.medicalConditionsCustom || ""}
              onChange={(e) =>
                setFormData((prev: Record<string, unknown>) => ({
                  ...prev,
                  medicalConditionsCustom: e.target.value,
                }))
              }
              placeholder="e.g., Asthma, celiac disease, iron deficiency..."
              aria-invalid={Boolean(
                showErrors && errors.medicalConditionsCustom,
              )}
              className="h-12 rounded-xl"
            />
            {showErrors && errors.medicalConditionsCustom ? (
              <p role="alert" className="text-sm text-destructive">
                {errors.medicalConditionsCustom}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
