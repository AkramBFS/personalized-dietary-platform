"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Loader2, Plus, Stethoscope, User, X } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import {
  getNutritionistProfile,
  patchNutritionistProfile,
  type NutritionistProfile,
} from "@/lib/nutritionist";
import { bootstrapLookups, getLanguages, type LookupItem } from "@/lib/lookups";
import { resolveApiUrl } from "@/lib/api";

function lookupName(item: LookupItem): string {
  return item.name ?? item.label ?? item.value ?? String(item.id);
}

export default function ProfilePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [profilePhotoUrl, setProfilePhotoUrl] = useState<string>("");
  const [profileMeta, setProfileMeta] = useState<NutritionistProfile | null>(
    null,
  );
  const [languages, setLanguages] = useState<LookupItem[]>([]);
  const [pendingLanguageId, setPendingLanguageId] = useState("");
  const [form, setForm] = useState({
    bio: "",
    years_experience: 0,
    consultation_price: 0,
    language_ids: [] as number[],
  });

  const loadProfile = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      await bootstrapLookups();
      setLanguages(getLanguages());
      const profile = await getNutritionistProfile();
      setProfileMeta(profile);
      setForm({
        bio: profile.bio ?? "",
        years_experience: profile.years_experience ?? 0,
        consultation_price: profile.consultation_price ?? 0,
        language_ids: profile.language_ids ?? [],
      });
      setProfilePhotoUrl(
        profile.profile_photo_url
          ? (resolveApiUrl(profile.profile_photo_url) ?? "")
          : "",
      );
    } catch {
      setError("We couldn't load your profile right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const selectedLanguages = useMemo(
    () =>
      languages.filter((language) => form.language_ids.includes(language.id)),
    [form.language_ids, languages],
  );

  const availableLanguages = useMemo(
    () =>
      languages.filter((language) => !form.language_ids.includes(language.id)),
    [form.language_ids, languages],
  );

  const handleAddLanguage = () => {
    const languageId = Number(pendingLanguageId);
    if (!languageId || form.language_ids.includes(languageId)) return;
    setForm((prev) => ({
      ...prev,
      language_ids: [...prev.language_ids, languageId],
    }));
    setPendingLanguageId("");
  };

  const handleRemoveLanguage = (languageId: number) => {
    setForm((prev) => ({
      ...prev,
      language_ids: prev.language_ids.filter((id) => id !== languageId),
    }));
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (form.years_experience < 0 || form.years_experience > 80) {
      toast.error("Years of experience must be between 0 and 80.");
      return;
    }
    if (form.consultation_price < 0) {
      toast.error("Consultation price cannot be negative.");
      return;
    }

    setIsSaving(true);
    try {
      const updated = await patchNutritionistProfile({
        bio: form.bio.trim(),
        years_experience: form.years_experience,
        consultation_price: form.consultation_price,
        language_ids: form.language_ids,
        profile_photo: selectedPhoto ?? undefined,
      });
      const freshProfile = await getNutritionistProfile();
      setProfileMeta(freshProfile);
      setForm({
        bio: freshProfile.bio ?? "",
        years_experience: freshProfile.years_experience ?? 0,
        consultation_price: freshProfile.consultation_price ?? 0,
        language_ids: freshProfile.language_ids ?? [],
      });
      setSelectedPhoto(null);
      if (freshProfile.profile_photo_url || updated.profile_photo_url) {
        setProfilePhotoUrl(
          resolveApiUrl(
            freshProfile.profile_photo_url ?? updated.profile_photo_url,
          ) ?? "",
        );
      }
      toast.success("Profile updated.");
    } catch {
      toast.error("Could not save profile changes. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl py-8">
        <ErrorState
          title="Could not load profile"
          message={error}
          onRetry={() => void loadProfile()}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <PageHeader
        title="Nutritionist Profile"
        description="Manage your public biography, consultation pricing, spoken languages, and profile photo."
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Left Summary Card */}
        <div className="md:col-span-1">
          <Card className="border-border shadow-xs">
            <CardHeader className="pb-4 text-center">
              <div className="mx-auto mb-2 flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-muted text-muted-foreground">
                {profilePhotoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profilePhotoUrl}
                    alt={`${profileMeta?.username || "Nutritionist"} profile photo`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-10 w-10" aria-hidden="true" />
                )}
              </div>
              <CardTitle className="text-lg">
                {profileMeta?.username ||
                  profileMeta?.user?.username ||
                  "Nutritionist"}
              </CardTitle>
              <CardDescription className="truncate">
                {profileMeta?.email ||
                  profileMeta?.user?.email ||
                  "No email available"}
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="space-y-4 rounded-xl border border-brand/20 bg-brand/5 p-4 text-sm">
                <div className="flex items-center gap-2 font-semibold text-brand">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  Professional Snapshot
                </div>
                <div className="border-b border-border/60 pb-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Specialization
                  </p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {profileMeta?.specialization_name || "Not set"}
                  </p>
                </div>
                <div className="border-b border-border/60 pb-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Experience
                  </p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {form.years_experience}{" "}
                    {form.years_experience === 1 ? "year" : "years"}
                  </p>
                </div>
                <div>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    Languages
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedLanguages.length > 0 ? (
                      selectedLanguages.map((lang) => (
                        <span
                          key={lang.id}
                          className="rounded-md bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand"
                        >
                          {lookupName(lang)}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        Not set
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Edit Form */}
        <div className="md:col-span-2">
          <Card className="border-border shadow-xs">
            <form onSubmit={handleSubmit}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Stethoscope
                    className="h-5 w-5 text-brand"
                    aria-hidden="true"
                  />
                  Public Profile Details
                </CardTitle>
                <CardDescription>
                  Information shown to clients browsing the SVMB nutritionist
                  directory.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-6">
                <FileUploadDropzone
                  id="nutritionist-profile-photo"
                  label="Profile Photo"
                  helperText="JPG, PNG, or WebP up to 5 MB."
                  variant="avatar"
                  maxSizeMB={5}
                  value={selectedPhoto}
                  existingPreviewUrl={profilePhotoUrl || null}
                  onChange={setSelectedPhoto}
                />

                <div className="space-y-2">
                  <Label htmlFor="nutritionist-bio">Biography</Label>
                  <Textarea
                    id="nutritionist-bio"
                    rows={5}
                    value={form.bio}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, bio: event.target.value }))
                    }
                    placeholder="Share your clinical background, dietary philosophy, and areas of focus."
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="nutritionist-years">
                      Years of Experience
                    </Label>
                    <Input
                      id="nutritionist-years"
                      type="number"
                      min={0}
                      max={80}
                      value={form.years_experience}
                      onChange={(event) =>
                        setForm((prev) => ({
                          ...prev,
                          years_experience: Math.max(
                            0,
                            Number(event.target.value) || 0,
                          ),
                        }))
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="nutritionist-price">
                      Consultation Price (USD)
                    </Label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        $
                      </span>
                      <Input
                        id="nutritionist-price"
                        type="number"
                        min={0}
                        step="0.01"
                        className="pl-7"
                        value={form.consultation_price}
                        onChange={(event) =>
                          setForm((prev) => ({
                            ...prev,
                            consultation_price: Math.max(
                              0,
                              Number(event.target.value) || 0,
                            ),
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <Label htmlFor="nutritionist-language-select">
                    Spoken Languages
                  </Label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="flex-1">
                      <Select
                        value={pendingLanguageId}
                        onValueChange={setPendingLanguageId}
                        disabled={availableLanguages.length === 0}
                      >
                        <SelectTrigger id="nutritionist-language-select">
                          <SelectValue
                            placeholder={
                              availableLanguages.length === 0
                                ? "All languages selected"
                                : "Select a language to add"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {availableLanguages.map((language) => (
                            <SelectItem
                              key={language.id}
                              value={String(language.id)}
                            >
                              {lookupName(language)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleAddLanguage}
                      disabled={!pendingLanguageId}
                      className="shrink-0"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add Language
                    </Button>
                  </div>

                  <div className="flex min-h-11 flex-wrap gap-2 rounded-xl border border-border bg-muted/30 p-2.5">
                    {selectedLanguages.length > 0 ? (
                      selectedLanguages.map((language) => {
                        const name = lookupName(language);
                        return (
                          <button
                            key={language.id}
                            type="button"
                            onClick={() => handleRemoveLanguage(language.id)}
                            aria-label={`Remove ${name}`}
                            className="inline-flex items-center gap-1.5 rounded-full bg-brand/15 px-3 py-1 text-xs font-medium text-brand transition-colors hover:bg-destructive/15 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {name}
                            <X className="h-3 w-3" aria-hidden="true" />
                          </button>
                        );
                      })
                    ) : (
                      <span className="px-1 py-1 text-xs text-muted-foreground">
                        No languages selected yet.
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>

              <CardFooter className="justify-end border-t border-border bg-muted/20 pt-5">
                <Button type="submit" isLoading={isSaving} disabled={isSaving}>
                  Save Changes
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
