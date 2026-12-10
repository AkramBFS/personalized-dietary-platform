"use client";

import React from "react";
import type { LookupItem } from "@/lib/lookups";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  formData: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  countries?: LookupItem[];
  languages?: LookupItem[];
  errors?: Record<string, string>;
  showErrors?: boolean;
}

const LANGUAGES_FALLBACK = ["English"];
const COUNTRIES_FALLBACK = ["United States"];

export default function StepCountrySelect({
  formData,
  setFormData,
  countries,
  languages,
  errors = {},
  showErrors = false,
}: Props) {
  const countriesList =
    Array.isArray(countries) && countries.length > 0
      ? countries.map((c) => c.name ?? "").filter(Boolean)
      : COUNTRIES_FALLBACK;

  const languagesList =
    Array.isArray(languages) && languages.length > 0
      ? languages.map((l) => l.name ?? "").filter(Boolean)
      : LANGUAGES_FALLBACK;

  return (
    <div className="flex w-full flex-col items-center space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Regional Settings
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Choose your location and preferred language so we can match you with
          relevant plans and nutritionists.
        </p>
      </div>

      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2">
          <label
            htmlFor="reg-country"
            className="block text-sm font-semibold text-foreground"
          >
            Current Location
          </label>
          <Select
            value={formData.country || ""}
            onValueChange={(value) =>
              setFormData((prev: Record<string, unknown>) => ({
                ...prev,
                country: value,
              }))
            }
          >
            <SelectTrigger
              id="reg-country"
              aria-invalid={Boolean(showErrors && errors.country)}
              className="h-12 w-full rounded-xl bg-background"
            >
              <SelectValue placeholder="Select country" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              {countriesList.map((country) => (
                <SelectItem key={country} value={country}>
                  {country}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {showErrors && errors.country ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.country}
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <label
            htmlFor="reg-language"
            className="block text-sm font-semibold text-foreground"
          >
            Preferred Language
          </label>
          <Select
            value={formData.language || ""}
            onValueChange={(value) =>
              setFormData((prev: Record<string, unknown>) => ({
                ...prev,
                language: value,
              }))
            }
          >
            <SelectTrigger
              id="reg-language"
              aria-invalid={Boolean(showErrors && errors.language)}
              className="h-12 w-full rounded-xl bg-background"
            >
              <SelectValue placeholder="Select preferred language" />
            </SelectTrigger>
            <SelectContent className="max-h-64">
              {languagesList.map((language) => (
                <SelectItem key={language} value={language}>
                  {language}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {showErrors && errors.language ? (
            <p role="alert" className="text-sm text-destructive">
              {errors.language}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
