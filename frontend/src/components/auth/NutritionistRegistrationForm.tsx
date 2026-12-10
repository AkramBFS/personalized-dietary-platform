"use client";

import {
  FormEvent,
  useState,
  useTransition,
  useEffect,
  useRef,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Home,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { submitNutritionistRegistration } from "@/app/actions/submitNutritionistRegistration";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";
import {
  MAX_CERT_MB,
  MAX_PROFILE_PHOTO_MB,
  nutritionistRegistrationSchema,
} from "@/lib/constants";
import { Logo } from "../layout/logo";
import {
  bootstrapLookups,
  getCountries,
  getSpecializations,
  getLanguages,
  LookupItem,
} from "@/lib/lookups";
import { ThemeToggle } from "../ui/theme-toggle";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/textarea";
import ProgressBar from "@/components/ui/ProgressBar";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { BRAND_NAME } from "@/lib/brand";

type FormState = {
  username: string;
  email: string;
  password: string;
  country_id: string;
  specialization_id: string;
  years_experience: string;
  consultation_price: string;
  bio: string;
  certification_ref: string;
  cert_image: File | null;
  language_ids: number[];
  profile_photo: File | null;
};

const INITIAL_STATE: FormState = {
  username: "",
  email: "",
  password: "",
  country_id: "",
  specialization_id: "",
  years_experience: "",
  consultation_price: "",
  bio: "",
  certification_ref: "",
  cert_image: null,
  language_ids: [],
  profile_photo: null,
};

const STEP_TITLES = [
  "Account & Photo",
  "Practice & Languages",
  "Credentials & Bio",
] as const;

const STEP_1_SCHEMA = nutritionistRegistrationSchema.pick({
  username: true,
  email: true,
  password: true,
  profile_photo: true,
});

const STEP_2_SCHEMA = nutritionistRegistrationSchema.pick({
  country_id: true,
  specialization_id: true,
  years_experience: true,
  consultation_price: true,
  language_ids: true,
});

function FieldError({ id, message }: { id?: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="mt-1.5 text-xs font-medium text-destructive">
      {message}
    </p>
  ) : null;
}

interface MultiSelectDropdownProps {
  id: string;
  label: string;
  selectedIds: number[];
  options: { label: string; value: number }[];
  onChange: (ids: number[]) => void;
  placeholder?: string;
  error?: string;
}

function LanguageMultiSelect({
  id,
  label,
  selectedIds,
  options,
  onChange,
  placeholder = "Select languages you practice in",
  error,
}: MultiSelectDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const toggleId = (langId: number) => {
    if (selectedIds.includes(langId)) {
      onChange(selectedIds.filter((v) => v !== langId));
    } else {
      onChange([...selectedIds, langId]);
    }
  };

  const selectedOptions = options.filter((o) => selectedIds.includes(o.value));

  return (
    <div className="relative" ref={containerRef}>
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-foreground"
      >
        {label}
      </label>
      <button
        id={id}
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-invalid={Boolean(error)}
        onClick={() => setIsOpen((prev) => !prev)}
        className="mt-1.5 flex h-11 w-full items-center justify-between rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span
          className={`truncate ${selectedOptions.length === 0 ? "text-muted-foreground" : ""}`}
        >
          {selectedOptions.length > 0
            ? selectedOptions.map((o) => o.label).join(", ")
            : placeholder}
        </span>
        <ChevronDown
          className={`ml-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <div
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-30 mt-1.5 max-h-56 w-full overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-md"
        >
          {options.length > 0 ? (
            options.map((opt) => {
              const isSelected = selectedIds.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => toggleId(opt.value)}
                  className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isSelected
                      ? "bg-brand/10 font-semibold text-brand"
                      : "text-popover-foreground"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      isSelected
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-input bg-background"
                    }`}
                  >
                    {isSelected ? <Check className="h-3 w-3" /> : null}
                  </span>
                  {opt.label}
                </button>
              );
            })
          ) : (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              No languages available
            </p>
          )}
        </div>
      ) : null}

      {selectedOptions.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selectedOptions.map((o) => (
            <span
              key={o.value}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
            >
              {o.label}
              <button
                type="button"
                onClick={() => toggleId(o.value)}
                aria-label={`Remove ${o.label}`}
                className="rounded-sm text-muted-foreground transition-colors hover:text-destructive focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <FieldError message={error} />
    </div>
  );
}

export default function NutritionistRegistrationForm() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<FormState>(INITIAL_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [countries, setCountries] = useState<LookupItem[]>([]);
  const [specializations, setSpecializations] = useState<LookupItem[]>([]);
  const [languages, setLanguages] = useState<LookupItem[]>([]);
  const [showPassword, setShowPassword] = useState(false);

  const isDirty = Boolean(
    formData.username ||
      formData.email ||
      formData.certification_ref ||
      formData.country_id ||
      formData.specialization_id,
  );
  useUnsavedChangesGuard(isDirty && !submitted);

  useEffect(() => {
    const loadLookups = async () => {
      try {
        await bootstrapLookups();
        setCountries(getCountries());
        setSpecializations(getSpecializations());
        setLanguages(getLanguages());
      } catch (err) {
        console.error("Failed to load lookup data:", err);
      }
    };
    void loadLookups();
  }, []);

  const clearFieldError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validateStep = (targetStep: number): boolean => {
    if (targetStep === 1) {
      const res = STEP_1_SCHEMA.safeParse({
        username: formData.username.trim(),
        email: formData.email.trim(),
        password: formData.password,
        profile_photo: formData.profile_photo,
      });
      if (res.success) {
        setErrors({});
        return true;
      }
      const fieldErrors = res.error.flatten().fieldErrors;
      const nextErrors: Record<string, string> = {};
      Object.entries(fieldErrors).forEach(([k, v]) => {
        if (v?.[0]) nextErrors[k] = v[0];
      });
      setErrors(nextErrors);
      return false;
    }

    if (targetStep === 2) {
      const res = STEP_2_SCHEMA.safeParse({
        country_id: formData.country_id ? Number(formData.country_id) : 0,
        specialization_id: formData.specialization_id
          ? Number(formData.specialization_id)
          : 0,
        years_experience:
          formData.years_experience === ""
            ? -1
            : Number(formData.years_experience),
        consultation_price:
          formData.consultation_price === ""
            ? -1
            : Number(formData.consultation_price),
        language_ids: formData.language_ids,
      });
      if (res.success) {
        setErrors({});
        return true;
      }
      const fieldErrors = res.error.flatten().fieldErrors;
      const nextErrors: Record<string, string> = {};
      Object.entries(fieldErrors).forEach(([k, v]) => {
        if (v?.[0]) nextErrors[k] = v[0];
      });
      setErrors(nextErrors);
      return false;
    }

    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(3, prev + 1));
  };

  const handleBack = () => {
    setErrors({});
    setServerError("");
    setStep((prev) => Math.max(1, prev - 1));
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setServerError("");

    const result = nutritionistRegistrationSchema.safeParse({
      ...formData,
      username: formData.username.trim(),
      email: formData.email.trim(),
      country_id: Number(formData.country_id),
      specialization_id: Number(formData.specialization_id),
      years_experience:
        formData.years_experience === "" ? -1 : Number(formData.years_experience),
      consultation_price:
        formData.consultation_price === ""
          ? -1
          : Number(formData.consultation_price),
      cert_image: formData.cert_image,
      language_ids: formData.language_ids,
      profile_photo: formData.profile_photo,
    });

    if (!result.success) {
      const fieldErrors = result.error.flatten().fieldErrors;
      const nextErrors: Record<string, string> = {};
      Object.entries(fieldErrors).forEach(([key, value]) => {
        if (value?.[0]) nextErrors[key] = value[0];
      });
      setErrors(nextErrors);
      return;
    }

    const parsedData = result.data;
    setErrors({});

    startTransition(async () => {
      try {
        await submitNutritionistRegistration({
          ...parsedData,
          profile_photo: parsedData.profile_photo || undefined,
        });
        setSubmitted(true);
        toast.success("Application submitted for review.");
        router.push("/register/pending");
      } catch (error) {
        const message = getUserFacingErrorMessage(
          error,
          "Something went wrong while submitting your application.",
        );
        setServerError(message);
        toast.error(message);
      }
    });
  };

  return (
    <main className="min-h-dvh bg-background px-4 py-6 text-foreground sm:py-10">
      <div className="mx-auto max-w-2xl">
        {/* Top Bar */}
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label={`${BRAND_NAME} Home`}
            className="inline-flex items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Logo />
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              aria-label="Back to Home"
              title="Back to Home"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Home className="h-4 w-4 text-foreground" aria-hidden="true" />
            </Link>
            <ThemeToggle />
          </div>
        </div>

        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <div className="border-b border-border px-6 py-6 sm:px-8">
            <h1 className="font-display text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">
              Nutritionist Application
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Apply to practice on {BRAND_NAME}. Our team verifies every
              practitioner&apos;s credentials before granting dashboard access.
            </p>
            <div className="mt-5">
              <ProgressBar
                step={step}
                total={3}
                stepTitle={STEP_TITLES[step - 1]}
              />
            </div>
          </div>

          <form onSubmit={onSubmit} noValidate>
            <div className="space-y-6 px-6 py-7 sm:px-8">
              {/* STEP 1: Account & Photo */}
              {step === 1 ? (
                <div className="space-y-5">
                  <FileUploadDropzone
                    id="nut-profile-photo"
                    variant="avatar"
                    label="Profile Photo (optional)"
                    helperText={`Shown to clients on your public profile. JPG, PNG, or WebP up to ${MAX_PROFILE_PHOTO_MB} MB.`}
                    maxSizeMB={MAX_PROFILE_PHOTO_MB}
                    value={formData.profile_photo}
                    onChange={(file) => {
                      clearFieldError("profile_photo");
                      setFormData((prev) => ({ ...prev, profile_photo: file }));
                    }}
                    error={errors.profile_photo ?? null}
                  />

                  <div>
                    <label
                      htmlFor="nut-username"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Full Name (public display name)
                    </label>
                    <Input
                      id="nut-username"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g., Maya Haddad"
                      value={formData.username}
                      onChange={(e) => {
                        clearFieldError("username");
                        setFormData((prev) => ({
                          ...prev,
                          username: e.target.value,
                        }));
                      }}
                      aria-invalid={Boolean(errors.username)}
                      className="mt-1.5 h-11"
                    />
                    <FieldError message={errors.username} />
                  </div>

                  <div>
                    <label
                      htmlFor="nut-email"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Work Email
                    </label>
                    <Input
                      id="nut-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@practice.com"
                      value={formData.email}
                      onChange={(e) => {
                        clearFieldError("email");
                        setFormData((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }));
                      }}
                      aria-invalid={Boolean(errors.email)}
                      className="mt-1.5 h-11"
                    />
                    <FieldError message={errors.email} />
                  </div>

                  <div>
                    <label
                      htmlFor="nut-password"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <Input
                        id="nut-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="At least 8 characters"
                        value={formData.password}
                        onChange={(e) => {
                          clearFieldError("password");
                          setFormData((prev) => ({
                            ...prev,
                            password: e.target.value,
                          }));
                        }}
                        aria-invalid={Boolean(errors.password)}
                        className="h-11 pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-r-md"
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <FieldError message={errors.password} />
                  </div>
                </div>
              ) : null}

              {/* STEP 2: Practice & Languages */}
              {step === 2 ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="nut-country"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Country
                    </label>
                    <Select
                      value={formData.country_id}
                      onValueChange={(val) => {
                        clearFieldError("country_id");
                        setFormData((prev) => ({ ...prev, country_id: val }));
                      }}
                    >
                      <SelectTrigger
                        id="nut-country"
                        aria-invalid={Boolean(errors.country_id)}
                        className="mt-1.5 h-11 w-full bg-background"
                      >
                        <SelectValue placeholder="Select your country" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {countries.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={errors.country_id} />
                  </div>

                  <div>
                    <label
                      htmlFor="nut-specialization"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Primary Specialization
                    </label>
                    <Select
                      value={formData.specialization_id}
                      onValueChange={(val) => {
                        clearFieldError("specialization_id");
                        setFormData((prev) => ({
                          ...prev,
                          specialization_id: val,
                        }));
                      }}
                    >
                      <SelectTrigger
                        id="nut-specialization"
                        aria-invalid={Boolean(errors.specialization_id)}
                        className="mt-1.5 h-11 w-full bg-background"
                      >
                        <SelectValue placeholder="Select specialization" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {specializations.map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={errors.specialization_id} />
                  </div>

                  <div>
                    <label
                      htmlFor="nut-experience"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Years of Experience
                    </label>
                    <Input
                      id="nut-experience"
                      type="number"
                      min={0}
                      placeholder="e.g., 5"
                      value={formData.years_experience}
                      onChange={(e) => {
                        clearFieldError("years_experience");
                        setFormData((prev) => ({
                          ...prev,
                          years_experience: e.target.value,
                        }));
                      }}
                      aria-invalid={Boolean(errors.years_experience)}
                      className="mt-1.5 h-11"
                    />
                    <FieldError message={errors.years_experience} />
                  </div>

                  <div>
                    <label
                      htmlFor="nut-price"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Consultation Price (USD)
                    </label>
                    <Input
                      id="nut-price"
                      type="number"
                      min={0}
                      step="0.01"
                      placeholder="e.g., 60"
                      value={formData.consultation_price}
                      onChange={(e) => {
                        clearFieldError("consultation_price");
                        setFormData((prev) => ({
                          ...prev,
                          consultation_price: e.target.value,
                        }));
                      }}
                      aria-invalid={Boolean(errors.consultation_price)}
                      className="mt-1.5 h-11"
                    />
                    <FieldError message={errors.consultation_price} />
                  </div>

                  <div className="sm:col-span-2">
                    <LanguageMultiSelect
                      id="nut-languages"
                      label="Languages Spoken"
                      selectedIds={formData.language_ids}
                      options={languages.map((l) => ({
                        label: l.name || "",
                        value: l.id,
                      }))}
                      onChange={(ids) => {
                        clearFieldError("language_ids");
                        setFormData((prev) => ({ ...prev, language_ids: ids }));
                      }}
                      error={errors.language_ids}
                    />
                  </div>
                </div>
              ) : null}

              {/* STEP 3: Credentials & Bio */}
              {step === 3 ? (
                <div className="space-y-5">
                  <div>
                    <label
                      htmlFor="nut-cert-ref"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Certification / License Reference Number
                    </label>
                    <Input
                      id="nut-cert-ref"
                      type="text"
                      placeholder="e.g., RD-2024-88412"
                      value={formData.certification_ref}
                      onChange={(e) => {
                        clearFieldError("certification_ref");
                        setFormData((prev) => ({
                          ...prev,
                          certification_ref: e.target.value,
                        }));
                      }}
                      aria-invalid={Boolean(errors.certification_ref)}
                      className="mt-1.5 h-11"
                    />
                    <FieldError message={errors.certification_ref} />
                  </div>

                  <FileUploadDropzone
                    id="nut-cert-doc"
                    variant="card"
                    label="Certification Document (required)"
                    helperText={`Upload a clear scan or PDF of your active nutritionist credential (PDF, JPG, PNG, or WebP up to ${MAX_CERT_MB} MB).`}
                    accept="application/pdf,image/jpeg,image/png,image/webp"
                    allowedMimeTypes={[
                      "application/pdf",
                      "image/jpeg",
                      "image/jpg",
                      "image/png",
                      "image/webp",
                    ]}
                    maxSizeMB={MAX_CERT_MB}
                    value={formData.cert_image}
                    onChange={(file) => {
                      clearFieldError("cert_image");
                      setFormData((prev) => ({ ...prev, cert_image: file }));
                    }}
                    error={errors.cert_image ?? null}
                  />

                  <div>
                    <label
                      htmlFor="nut-bio"
                      className="block text-sm font-semibold text-foreground"
                    >
                      Professional Bio (optional)
                    </label>
                    <Textarea
                      id="nut-bio"
                      rows={4}
                      placeholder="Share your clinical background, coaching philosophy, and the clients you work best with..."
                      value={formData.bio}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, bio: e.target.value }))
                      }
                      className="mt-1.5"
                    />
                  </div>
                </div>
              ) : null}

              {serverError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  {serverError}
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-muted/20 px-6 py-5 sm:px-8">
              {step === 1 ? (
                <Link
                  href="/register"
                  className="text-sm font-medium text-muted-foreground underline underline-offset-4 transition-colors hover:text-brand"
                >
                  Looking for a client account?
                </Link>
              ) : (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleBack}
                  disabled={isPending}
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </Button>
              )}

              {step < 3 ? (
                <Button type="button" onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              ) : (
                <Button type="submit" disabled={isPending}>
                  {isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Submitting...
                    </>
                  ) : (
                    "Submit for Approval"
                  )}
                </Button>
              )}
            </div>
          </form>
        </section>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          Already approved?{" "}
          <Link
            href="/login"
            className="font-semibold text-brand underline underline-offset-4 hover:text-brand/80"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
