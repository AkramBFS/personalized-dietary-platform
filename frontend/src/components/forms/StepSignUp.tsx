"use client";

import React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import { MAX_PROFILE_PHOTO_MB } from "@/lib/constants";

type RegistrationFormData = {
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

interface Props {
  formData: RegistrationFormData;
  setFormData: React.Dispatch<React.SetStateAction<RegistrationFormData>>;
  errors?: Record<string, string>;
  showErrors?: boolean;
}

export default function StepSignUp({
  formData,
  setFormData,
  errors = {},
  showErrors = false,
}: Props) {
  const [touched, setTouched] = React.useState<Record<string, boolean>>({});
  const [showPassword, setShowPassword] = React.useState(false);

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const shouldShow = (field: string) => Boolean((showErrors || touched[field]) && errors[field]);

  return (
    <div className="flex w-full flex-col items-center space-y-7">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Account Details
        </h1>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">
          Set up your SVMB login credentials and an optional profile photo.
        </p>
      </div>

      <div className="w-full max-w-md space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="reg-first-name"
              className="block text-sm font-semibold text-foreground"
            >
              First Name
            </label>
            <Input
              id="reg-first-name"
              name="firstName"
              type="text"
              autoComplete="given-name"
              placeholder="Alex"
              value={formData.firstName || ""}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={shouldShow("firstName")}
              className="h-11 rounded-xl"
            />
            {shouldShow("firstName") ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.firstName}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reg-last-name"
              className="block text-sm font-semibold text-foreground"
            >
              Last Name
            </label>
            <Input
              id="reg-last-name"
              name="lastName"
              type="text"
              autoComplete="family-name"
              placeholder="Morgan"
              value={formData.lastName || ""}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={shouldShow("lastName")}
              className="h-11 rounded-xl"
            />
            {shouldShow("lastName") ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {errors.lastName}
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-email"
            className="block text-sm font-semibold text-foreground"
          >
            Email Address
          </label>
          <Input
            id="reg-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={formData.email || ""}
            onChange={handleChange}
            onBlur={handleBlur}
            aria-invalid={shouldShow("email")}
            className="h-11 rounded-xl"
          />
          {shouldShow("email") ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.email}
            </p>
          ) : null}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="reg-password"
            className="block text-sm font-semibold text-foreground"
          >
            Password
          </label>
          <div className="relative">
            <Input
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={formData.password || ""}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={shouldShow("password")}
              className="h-11 rounded-xl pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-r-xl"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="text-xs text-muted-foreground">
            Use 8+ characters and avoid numbers-only passwords.
          </p>
          {shouldShow("password") ? (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.password}
            </p>
          ) : null}
        </div>

        <FileUploadDropzone
          id="reg-profile-photo"
          variant="avatar"
          label="Profile Photo (optional)"
          helperText={`JPG, PNG, or WebP up to ${MAX_PROFILE_PHOTO_MB} MB.`}
          maxSizeMB={MAX_PROFILE_PHOTO_MB}
          value={formData.profilePhoto}
          onChange={(file) =>
            setFormData((prev) => ({ ...prev, profilePhoto: file }))
          }
          error={shouldShow("profilePhoto") ? errors.profilePhoto : null}
        />
      </div>
    </div>
  );
}
