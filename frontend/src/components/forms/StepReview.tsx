"use client";

import React from "react";
import Link from "next/link";
import { Check, Pencil } from "lucide-react";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  onJumpToStep?: (step: number) => void;
  errors?: Record<string, string>;
  showErrors?: boolean;
}

export default function StepReview({
  formData,
  setFormData,
  onJumpToStep,
  errors = {},
  showErrors = false,
}: Props) {
  const healthMetrics = (() => {
    const { weight, height, age, gender } = formData;
    if (!weight || !height || !age || !gender) return null;

    const bmi = weight / (height / 100) ** 2;
    const bmr =
      10 * weight + 6.25 * height - 5 * age + (gender === "male" ? 5 : -161);

    return { bmi: bmi.toFixed(1), bmr: Math.round(bmr) };
  })();

  const medicalDisplay =
    formData.medicalConditions?.length > 0
      ? formData.medicalConditions
          .map((item: string) =>
            item === "Other" && formData.medicalConditionsCustom
              ? `Other (${formData.medicalConditionsCustom})`
              : item,
          )
          .join(", ")
      : "None";

  const summary = [
    { label: "Location & Language", value: [formData.country, formData.language].filter(Boolean).join(" · "), step: 1 },
    {
      label: "Primary Goal",
      value:
        formData.goal === "Other" && formData.goalCustom
          ? `Other (${formData.goalCustom})`
          : formData.goal,
      step: 2,
    },
    { label: "Activity Level", value: formData.activityLevel, step: 3 },
    { label: "Diet Preference", value: formData.diet, step: 4 },
    {
      label: "Gender, Age & Weight",
      value: [
        formData.gender ? formData.gender[0].toUpperCase() + formData.gender.slice(1) : null,
        formData.age ? `${formData.age} yrs` : null,
        formData.weight ? `${formData.weight} kg` : null,
      ]
        .filter(Boolean)
        .join(" · "),
      step: 5,
    },
    {
      label: "Height",
      value: formData.height ? `${formData.height} cm` : null,
      step: 6,
    },
    {
      label: "Estimated BMI / BMR",
      value: healthMetrics
        ? `${healthMetrics.bmi} BMI · ${healthMetrics.bmr} kcal/day`
        : null,
      step: 7,
    },
    { label: "Medical History", value: medicalDisplay, step: 8 },
    {
      label: "Account",
      value: [
        formData.firstName ? `${formData.firstName} ${formData.lastName}` : null,
        formData.email,
      ]
        .filter(Boolean)
        .join(" · "),
      step: 9,
    },
  ];

  return (
    <div className="flex w-full flex-col items-center space-y-7">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Review Your Details
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Confirm everything looks right before creating your SVMB account. You
          can jump back to edit any section.
        </p>
      </div>

      <div className="w-full max-w-md space-y-5">
        <div className="divide-y divide-border rounded-2xl border border-border bg-muted/30 px-5 py-2">
          {summary.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {item.label}
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold text-foreground">
                  {item.value || "Not set"}
                </p>
              </div>
              {onJumpToStep ? (
                <button
                  type="button"
                  onClick={() => onJumpToStep(item.step)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-brand transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Edit ${item.label}`}
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  Edit
                </button>
              ) : null}
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="reg-agree-terms"
            className="flex cursor-pointer items-start gap-3.5 rounded-xl border border-border bg-background p-4 transition-colors hover:bg-accent/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
          >
            <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
              <input
                id="reg-agree-terms"
                type="checkbox"
                checked={Boolean(formData.agreedToTerms)}
                onChange={(e) =>
                  setFormData((prev: Record<string, unknown>) => ({
                    ...prev,
                    agreedToTerms: e.target.checked,
                  }))
                }
                className="peer sr-only"
              />
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 items-center justify-center rounded border-2 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 ${
                  formData.agreedToTerms
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-input bg-card"
                }`}
              >
                {formData.agreedToTerms ? <Check className="h-3.5 w-3.5" /> : null}
              </span>
            </span>
            <span className="text-sm leading-snug text-foreground">
              I confirm that the health information provided is accurate and I
              agree to the SVMB{" "}
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand underline underline-offset-4 hover:text-brand/80"
              >
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link
                href="/privacypolicy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand underline underline-offset-4 hover:text-brand/80"
              >
                Privacy Policy
              </Link>
              .
            </span>
          </label>
          {showErrors && errors.agreedToTerms ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.agreedToTerms}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
