"use client";

import Link from "next/link";
import { useState, useEffect, useMemo, useRef, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Home, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { stepSchemas } from "@/lib/constants";
import ProgressBar from "../ui/ProgressBar";
import api, { getUserFacingErrorMessage } from "@/lib/api";
import { buildLoginRedirectUrl, sanitizeNextPath } from "@/lib/auth";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/layout/logo";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import {
  bootstrapLookups,
  getCountries,
  getGoals,
  getLanguages,
  getActivityLevels,
  getDiets,
  LookupItem,
} from "@/lib/lookups";

export type RegistrationFormData = {
  country: string;
  language: string;
  goal: string;
  goalCustom: string;
  activityLevel: string;
  diet: string;
  age: number;
  weight: number;
  height: number;
  gender: string;
  medicalConditions: string[];
  medicalConditionsCustom: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  profilePhoto: File | null;
  agreedToTerms: boolean;
};

const DRAFT_STORAGE_KEY = "svmb_client_registration_draft_v1";

const STEP_TITLES = [
  "Location & Language",
  "Primary Goal",
  "Activity Level",
  "Dietary Preferences",
  "Gender, Age & Weight",
  "Height",
  "Health Metrics",
  "Medical History",
  "Account Details",
  "Review & Confirm",
] as const;

const INITIAL_FORM_DATA: RegistrationFormData = {
  country: "",
  language: "",
  goal: "",
  goalCustom: "",
  activityLevel: "",
  diet: "",
  age: 25,
  weight: 70,
  height: 170,
  gender: "",
  medicalConditions: [],
  medicalConditionsCustom: "",
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  profilePhoto: null,
  agreedToTerms: false,
};

const StepCountry = dynamic(() => import("../forms/StepCountrySelect"));
const StepGoal = dynamic(() => import("../forms/StepGoal"));
const StepActivity = dynamic(() => import("../forms/StepActivity"));
const StepDiet = dynamic(() => import("../forms/StepDiet"));
const StepAgeWeight = dynamic(() => import("../forms/StepAgeWeight"));
const StepHeight = dynamic(() => import("../forms/StepHeight"));
const StepBMI = dynamic(() => import("../forms/StepBMI"));
const StepMedical = dynamic(() => import("../forms/StepMedicalHistory"));
const StepSignUp = dynamic(() => import("../forms/StepSignUp"));
const StepReview = dynamic(() => import("../forms/StepReview"));

export default function RegistrationFlow() {
  const [currentStep, setCurrentStep] = useState(1);
  const [attemptedStep, setAttemptedStep] = useState<number | null>(null);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [countries, setCountries] = useState<LookupItem[]>([]);
  const [goals, setGoals] = useState<LookupItem[]>([]);
  const [languages, setLanguages] = useState<LookupItem[]>([]);
  const [activityLevels, setActivityLevels] = useState<LookupItem[]>([]);
  const [diets, setDiets] = useState<LookupItem[]>([]);
  const [loadingLookup, setLoadingLookup] = useState(true);

  const [formData, setFormData] =
    useState<RegistrationFormData>(INITIAL_FORM_DATA);

  const router = useRouter();
  const searchParams = useSearchParams();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const rawNext =
    searchParams?.get("next") ??
    (typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("next")
      : null);
  const safeNext = sanitizeNextPath(rawNext, "");
  const loginHref =
    safeNext && safeNext !== "/" ? buildLoginRedirectUrl(safeNext) : "/login";

  // Restore draft from sessionStorage (excluding password & file)
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        step?: number;
        data?: Partial<RegistrationFormData>;
      };
      if (parsed.data && typeof parsed.data === "object") {
        setFormData((prev) => ({
          ...prev,
          ...parsed.data,
          password: "",
          profilePhoto: null,
          agreedToTerms: false,
        }));
        if (
          typeof parsed.step === "number" &&
          parsed.step >= 1 &&
          parsed.step <= 10
        ) {
          setCurrentStep(parsed.step);
        }
        setRestoredDraft(true);
      }
    } catch {
      // Ignore corrupt sessionStorage
    }
  }, []);

  // Persist safe draft fields on changes
  const hasUserProgress = useMemo(() => {
    return (
      currentStep > 1 ||
      Boolean(
        formData.country ||
          formData.language ||
          formData.goal ||
          formData.firstName ||
          formData.email,
      )
    );
  }, [currentStep, formData]);

  useEffect(() => {
    if (!hasUserProgress || submitted) return;
    try {
      const safeData = {
        country: formData.country,
        language: formData.language,
        goal: formData.goal,
        goalCustom: formData.goalCustom,
        activityLevel: formData.activityLevel,
        diet: formData.diet,
        age: formData.age,
        weight: formData.weight,
        height: formData.height,
        gender: formData.gender,
        medicalConditions: formData.medicalConditions,
        medicalConditionsCustom: formData.medicalConditionsCustom,
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
      };
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ step: currentStep, data: safeData }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [currentStep, formData, hasUserProgress, submitted]);

  useUnsavedChangesGuard(hasUserProgress && !submitted);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        await bootstrapLookups();
        setCountries(getCountries());
        setGoals(getGoals());
        setLanguages(getLanguages());
        setActivityLevels(getActivityLevels());
        setDiets(getDiets());
      } catch (error) {
        console.error("Failed to fetch lookup data", error);
      } finally {
        setLoadingLookup(false);
      }
    };
    void loadLookups();
  }, []);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [currentStep]);

  const stepValidation = useMemo(() => {
    const schema = stepSchemas[currentStep - 1];
    return schema?.safeParse(formData) ?? null;
  }, [currentStep, formData]);

  const isStepValid = stepValidation?.success ?? false;

  const currentStepErrors = useMemo(() => {
    if (!stepValidation || stepValidation.success) return {};
    const fieldErrors = stepValidation.error.flatten().fieldErrors;
    return Object.fromEntries(
      Object.entries(fieldErrors)
        .filter(([, value]) => value?.[0])
        .map(([key, value]) => [key, value?.[0] ?? "Invalid value"]),
    );
  }, [stepValidation]);

  const healthMetrics = useMemo(() => {
    const { weight, height, age, gender } = formData;
    if (!weight || !height || !age || !gender) return null;

    const bmi = weight / (height / 100) ** 2;
    const bmr =
      10 * weight + 6.25 * height - 5 * age + (gender === "male" ? 5 : -161);

    return { bmi: bmi.toFixed(1), bmr: Math.round(bmr) };
  }, [formData]);

  const showErrors = attemptedStep === currentStep;

  const nextStep = () => {
    if (!isStepValid) {
      setAttemptedStep(currentStep);
      return;
    }
    setAttemptedStep(null);
    if (currentStep < 10) {
      setCurrentStep((s) => s + 1);
    }
  };

  const prevStep = () => {
    setAttemptedStep(null);
    if (currentStep > 1) {
      setCurrentStep((s) => s - 1);
    }
  };

  const jumpToStep = (step: number) => {
    if (step >= 1 && step <= 10) {
      setAttemptedStep(null);
      setCurrentStep(step);
    }
  };

  const resetDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setFormData(INITIAL_FORM_DATA);
    setCurrentStep(1);
    setAttemptedStep(null);
    setRestoredDraft(false);
  };

  const handleSubmit = () => {
    if (isPending || loadingLookup) return;
    if (!isStepValid) {
      setAttemptedStep(currentStep);
      return;
    }

    startTransition(async () => {
      try {
        const countryId = countries.find(
          (c) =>
            c.name?.toLowerCase().trim() ===
            formData.country.toLowerCase().trim(),
        )?.id;

        const goalId = goals.find(
          (g) =>
            g.name?.toLowerCase().trim() === formData.goal.toLowerCase().trim(),
        )?.id;

        const languageId = languages.find(
          (l) =>
            l.name?.toLowerCase().trim() ===
            formData.language.toLowerCase().trim(),
        )?.id;

        if (!countryId || !goalId || !languageId) {
          throw new Error(
            "Please verify your Country, Goal, and Language selections and try again.",
          );
        }

        const healthHistory = formData.medicalConditions
          .filter((cond) => cond !== "None")
          .concat(
            formData.medicalConditionsCustom
              ? [formData.medicalConditionsCustom]
              : [],
          )
          .join(", ");

        const payload = new FormData();
        payload.append(
          "username",
          `${formData.firstName.trim()} ${formData.lastName.trim()}`,
        );
        payload.append("email", formData.email.trim());
        payload.append("password", formData.password);

        payload.append("age", formData.age.toString());
        payload.append("weight", formData.weight.toString());
        payload.append("height", formData.height.toString());
        payload.append("gender", formData.gender);

        payload.append("country_id", countryId.toString());
        payload.append("goal_id", goalId.toString());
        payload.append("language_id", languageId.toString());

        payload.append(
          "activity_level",
          formData.activityLevel.toLowerCase().trim(),
        );
        payload.append("Diet", formData.diet);

        if (healthHistory) {
          payload.append("health_history", healthHistory);
        }

        if (formData.profilePhoto) {
          payload.append("profile_photo", formData.profilePhoto);
        }

        await api.post("/auth/register/client/", payload, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        setSubmitted(true);
        try {
          sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        } catch {
          // ignore
        }

        toast.success("Registration complete. Please sign in.");
        router.push(loginHref);
      } catch (err: unknown) {
        console.error("Registration failed", err);
        toast.error(
          getUserFacingErrorMessage(
            err,
            "Unable to complete registration. Please check your details and try again.",
          ),
        );
      }
    });
  };

  const renderStep = () => {
    const commonProps = {
      formData,
      setFormData,
      errors: currentStepErrors,
      showErrors,
    };

    switch (currentStep) {
      case 1:
        return (
          <StepCountry
            {...commonProps}
            countries={countries}
            languages={languages}
          />
        );
      case 2:
        return <StepGoal {...commonProps} goals={goals} />;
      case 3:
        return (
          <StepActivity {...commonProps} activityLevels={activityLevels} />
        );
      case 4:
        return <StepDiet {...commonProps} diets={diets} />;
      case 5:
        return <StepAgeWeight {...commonProps} />;
      case 6:
        return <StepHeight {...commonProps} />;
      case 7:
        return (
          <StepBMI
            formData={formData}
            setFormData={setFormData}
            metrics={healthMetrics}
          />
        );
      case 8:
        return <StepMedical {...commonProps} />;
      case 9:
        return <StepSignUp {...commonProps} />;
      case 10:
        return (
          <StepReview {...commonProps} onJumpToStep={jumpToStep} />
        );
      default:
        return null;
    }
  };

  return (
    <main className="flex min-h-dvh w-full flex-col items-center justify-between bg-background px-4 py-6 text-foreground sm:py-10">
      {/* Top Bar */}
      <div className="flex w-full max-w-2xl items-center justify-between gap-4 pb-4">
        <Link
          href="/"
          aria-label="SVMB Home"
          className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Back to Home"
            title="Back to Home"
          >
            <Home className="h-4 w-4 text-foreground" aria-hidden="true" />
          </Link>
          <ThemeToggle />
        </div>
      </div>

      {/* Main Wizard Card */}
      <div className="flex w-full max-w-xl flex-1 flex-col justify-center py-2">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="border-b border-border px-6 pt-5 pb-4">
            <ProgressBar
              step={currentStep}
              total={10}
              stepTitle={STEP_TITLES[currentStep - 1]}
            />
            {restoredDraft ? (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
                <span>Draft progress restored.</span>
                <button
                  type="button"
                  onClick={resetDraft}
                  className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-brand"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Start over
                </button>
              </div>
            ) : null}
          </div>

          <div
            ref={scrollContainerRef}
            data-lenis-prevent
            className="max-h-[62dvh] overflow-y-auto px-6 py-7 sm:px-8"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                {renderStep()}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="border-t border-border bg-muted/20 px-6 py-5 sm:px-8">
            <div className="flex items-center justify-between gap-4">
              <Button
                type="button"
                variant="ghost"
                onClick={prevStep}
                disabled={currentStep === 1 || isPending}
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back
              </Button>

              {currentStep < 10 ? (
                <Button type="button" onClick={nextStep}>
                  Next
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isPending || loadingLookup}
                >
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Creating Account...
                    </>
                  ) : (
                    "Complete Setup"
                  )}
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 space-y-1.5 text-center text-sm text-muted-foreground">
          <p>
            Already have an SVMB account?{" "}
            <Link
              href={loginHref}
              className="font-semibold text-brand underline underline-offset-4 hover:text-brand/80"
            >
              Sign in
            </Link>
          </p>
          <p>
            Are you a certified nutritionist?{" "}
            <Link
              href="/register/nutritionist"
              className="font-semibold text-brand underline underline-offset-4 hover:text-brand/80"
            >
              Apply as a practitioner
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
