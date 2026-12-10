"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Loader2,
  Save,
  Target,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { getCookie, getSessionUser } from "@/lib/auth";
import {
  ClientProfile,
  getClientProfile,
  patchClientProfile,
  patchClientProgressTargets,
} from "@/lib/client";
import {
  bootstrapLookups,
  getActivityLevels,
  getCountries,
  getDiets,
  getGoals,
  LookupItem,
} from "@/lib/lookups";
import { resolveApiUrl } from "@/lib/api";
import { MAX_PROFILE_PHOTO_MB } from "@/lib/constants";

const ACTIVITY_FALLBACK: LookupItem[] = [
  { id: -1, value: "sedentary", label: "Sedentary" },
  { id: -2, value: "moderate", label: "Moderate" },
  { id: -3, value: "very active", label: "Very Active" },
];

const DIET_FALLBACK: LookupItem[] = [
  { id: -1, value: "omnivore", label: "Omnivore" },
  { id: -2, value: "vegetarian", label: "Vegetarian" },
  { id: -3, value: "vegan", label: "Vegan" },
  { id: -4, value: "keto", label: "Keto" },
  { id: -5, value: "paleo", label: "Paleo" },
];

function optionLabel(item: LookupItem): string {
  return item.label ?? item.name ?? item.value ?? String(item.id);
}

function optionValue(item: LookupItem): string {
  return item.value ?? item.name ?? item.label ?? String(item.id);
}

export function getRoleDashboardPath(role?: string | null): string {
  if (role === "high_admin") return "/admin";
  if (role === "nutritionist") return "/nutritionist";
  return "/client";
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ClientProfile | null>(null);
  const [dashboardHref, setDashboardHref] = useState<string>(() =>
    getRoleDashboardPath(getCookie("user_role") ?? getSessionUser()?.role),
  );
  const [countries, setCountries] = useState<LookupItem[]>([]);
  const [goals, setGoals] = useState<LookupItem[]>([]);
  const [activityLevels, setActivityLevels] = useState<LookupItem[]>([]);
  const [diets, setDiets] = useState<LookupItem[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingTargets, setSavingTargets] = useState(false);

  const [profileForm, setProfileForm] = useState({
    age: "",
    height: "",
    weight: "",
    country_id: "",
    goal_id: "",
    activity_level: "",
    diet: "",
    health_history: "",
  });

  const [targetsForm, setTargetsForm] = useState({
    target_calories: "",
    target_protein: "",
    target_carbs: "",
    target_fats: "",
  });

  const loadProfileData = useCallback(async () => {
    const loadedProfile = await getClientProfile();
    setProfile(loadedProfile);
    setSelectedPhoto(null);
    setProfileForm({
      age: loadedProfile.age?.toString() ?? "",
      height: loadedProfile.height?.toString() ?? "",
      weight: loadedProfile.weight?.toString() ?? "",
      country_id: loadedProfile.country_id?.toString() ?? "",
      goal_id: loadedProfile.goal_id?.toString() ?? "",
      activity_level: loadedProfile.activity_level ?? "",
      diet: loadedProfile.diet ?? "",
      health_history: loadedProfile.health_history ?? "",
    });
    setTargetsForm({
      target_calories: loadedProfile.target_calories?.toString() ?? "",
      target_protein: loadedProfile.target_protein?.toString() ?? "",
      target_carbs: loadedProfile.target_carbs?.toString() ?? "",
      target_fats: loadedProfile.target_fats?.toString() ?? "",
    });
  }, []);

  const initLoad = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await bootstrapLookups();
      setCountries(getCountries());
      setGoals(getGoals());
      setActivityLevels(getActivityLevels());
      setDiets(getDiets());
      await loadProfileData();
    } catch {
      setError("Could not load your profile details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [loadProfileData]);

  useEffect(() => {
    void initLoad();
  }, [initLoad]);

  useEffect(() => {
    setDashboardHref(
      getRoleDashboardPath(getCookie("user_role") ?? getSessionUser()?.role),
    );
  }, []);

  const avatarUrl = useMemo(
    () => resolveApiUrl(profile?.profile_photo_url),
    [profile?.profile_photo_url],
  );

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      await patchClientProfile({
        age: profileForm.age ? Number(profileForm.age) : undefined,
        weight: profileForm.weight ? Number(profileForm.weight) : undefined,
        height: profileForm.height ? Number(profileForm.height) : undefined,
        health_history: profileForm.health_history,
        goal_id: profileForm.goal_id ? Number(profileForm.goal_id) : undefined,
        country_id: profileForm.country_id
          ? Number(profileForm.country_id)
          : undefined,
        activity_level: profileForm.activity_level || undefined,
        diet: profileForm.diet || undefined,
        profile_photo: selectedPhoto ?? undefined,
      });
      await loadProfileData();
      toast.success("Health profile updated.");
    } catch {
      toast.error("Failed to save profile changes. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveTargets = async (event: React.FormEvent) => {
    event.preventDefault();
    const fields = [
      targetsForm.target_calories,
      targetsForm.target_protein,
      targetsForm.target_carbs,
      targetsForm.target_fats,
    ];
    if (fields.some((v) => v.trim() === "" || Number(v) <= 0)) {
      toast.error(
        "Please enter positive values for calories, protein, carbs, and fat targets.",
      );
      return;
    }

    setSavingTargets(true);
    try {
      await patchClientProgressTargets({
        target_calories: Number(targetsForm.target_calories),
        target_protein: Number(targetsForm.target_protein),
        target_carbs: Number(targetsForm.target_carbs),
        target_fats: Number(targetsForm.target_fats),
      });
      await loadProfileData();
      toast.success("Daily nutrition targets updated.");
    } catch {
      toast.error("Failed to save nutrition targets. Please try again.");
    } finally {
      setSavingTargets(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-7 w-7 animate-spin text-brand" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto max-w-xl py-10 space-y-4">
        <ErrorState
          title="Profile unavailable"
          message={error || "We could not load your profile."}
          onRetry={() => void initLoad()}
        />
        <div className="text-center">
          <Button variant="outline" asChild>
            <Link href={dashboardHref}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="My Profile"
        description="Manage your health metrics, preferences, and daily nutrition targets."
        action={
          <Button variant="outline" size="sm" asChild>
            <Link href={dashboardHref} aria-label="Back to dashboard">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Dashboard
            </Link>
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Summary Card */}
        <div className="lg:col-span-4">
          <Card className="shadow-xs">
            <CardHeader className="pb-4 text-center">
              <div className="mx-auto mb-2 flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 border-border bg-muted text-muted-foreground">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={profile.username}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-9 w-9" aria-hidden="true" />
                )}
              </div>
              <CardTitle className="text-card-foreground">
                {profile.username}
              </CardTitle>
              <CardDescription>{profile.email}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-brand/20 bg-brand/5 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  Calculated Metrics
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">BMI</span>
                  <span className="font-bold tabular-nums text-foreground">
                    {profile.bmi ?? "N/A"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Est. BMR</span>
                  <span className="font-bold tabular-nums text-foreground">
                    {profile.bmr ? `${profile.bmr} kcal` : "N/A"}
                  </span>
                </div>
              </div>

              <dl className="divide-y divide-border rounded-xl border border-border bg-muted/20 px-4 text-sm">
                {[
                  { label: "Goal", value: profile.goal_name ?? "Not set" },
                  { label: "Country", value: profile.country_name ?? "Not set" },
                  {
                    label: "Calories",
                    value: profile.target_calories
                      ? `${profile.target_calories} kcal`
                      : "Not set",
                  },
                  {
                    label: "Protein",
                    value: profile.target_protein
                      ? `${profile.target_protein} g`
                      : "Not set",
                  },
                  {
                    label: "Carbs",
                    value: profile.target_carbs
                      ? `${profile.target_carbs} g`
                      : "Not set",
                  },
                  {
                    label: "Fat",
                    value: profile.target_fats
                      ? `${profile.target_fats} g`
                      : "Not set",
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 py-2.5"
                  >
                    <dt className="text-muted-foreground">{row.label}</dt>
                    <dd className="text-right font-medium text-foreground">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </div>

        {/* Right Tabbed Forms */}
        <div className="lg:col-span-8">
          <Tabs defaultValue="health" className="w-full space-y-4">
            <TabsList className="grid w-full grid-cols-2 sm:w-fit">
              <TabsTrigger value="health" className="gap-2">
                <User className="h-4 w-4" aria-hidden="true" />
                Personal & Health Info
              </TabsTrigger>
              <TabsTrigger value="targets" className="gap-2">
                <Target className="h-4 w-4" aria-hidden="true" />
                Daily Nutrition Targets
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Personal & Health Info */}
            <TabsContent value="health">
              <Card className="shadow-xs">
                <CardHeader>
                  <CardTitle className="text-card-foreground">
                    Personal & Health Information
                  </CardTitle>
                  <CardDescription>
                    Updating your height, weight, or age automatically refreshes
                    BMI and BMR on the server.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveProfile} className="space-y-5">
                    <FileUploadDropzone
                      id="client-profile-photo"
                      variant="avatar"
                      label="Profile Photo"
                      helperText={`JPG, PNG, or WebP up to ${MAX_PROFILE_PHOTO_MB} MB.`}
                      maxSizeMB={MAX_PROFILE_PHOTO_MB}
                      value={selectedPhoto}
                      existingPreviewUrl={avatarUrl}
                      onChange={setSelectedPhoto}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="age">Age (years)</Label>
                        <Input
                          id="age"
                          type="number"
                          min={16}
                          max={100}
                          value={profileForm.age}
                          onChange={(e) =>
                            setProfileForm((p) => ({ ...p, age: e.target.value }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="height">Height (cm)</Label>
                        <Input
                          id="height"
                          type="number"
                          min={100}
                          max={250}
                          value={profileForm.height}
                          onChange={(e) =>
                            setProfileForm((p) => ({
                              ...p,
                              height: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="weight">Weight (kg)</Label>
                        <Input
                          id="weight"
                          type="number"
                          min={20}
                          max={350}
                          step="0.1"
                          value={profileForm.weight}
                          onChange={(e) =>
                            setProfileForm((p) => ({
                              ...p,
                              weight: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="profile-country">Country</Label>
                        <Select
                          value={profileForm.country_id}
                          onValueChange={(val) =>
                            setProfileForm((p) => ({ ...p, country_id: val }))
                          }
                        >
                          <SelectTrigger
                            id="profile-country"
                            className="h-10 w-full bg-background"
                          >
                            <SelectValue placeholder="Select country" />
                          </SelectTrigger>
                          <SelectContent className="max-h-60">
                            {countries.map((c) => (
                              <SelectItem key={c.id} value={String(c.id)}>
                                {optionLabel(c)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="profile-goal">Health Goal</Label>
                        <Select
                          value={profileForm.goal_id}
                          onValueChange={(val) =>
                            setProfileForm((p) => ({ ...p, goal_id: val }))
                          }
                        >
                          <SelectTrigger
                            id="profile-goal"
                            className="h-10 w-full bg-background"
                          >
                            <SelectValue placeholder="Select goal" />
                          </SelectTrigger>
                          <SelectContent>
                            {goals.map((g) => (
                              <SelectItem key={g.id} value={String(g.id)}>
                                {optionLabel(g)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="profile-activity">Activity Level</Label>
                        <Select
                          value={profileForm.activity_level}
                          onValueChange={(val) =>
                            setProfileForm((p) => ({
                              ...p,
                              activity_level: val,
                            }))
                          }
                        >
                          <SelectTrigger
                            id="profile-activity"
                            className="h-10 w-full bg-background"
                          >
                            <SelectValue placeholder="Select activity level" />
                          </SelectTrigger>
                          <SelectContent>
                            {(activityLevels.length > 0
                              ? activityLevels
                              : ACTIVITY_FALLBACK
                            ).map((a) => (
                              <SelectItem
                                key={String(a.id)}
                                value={optionValue(a)}
                              >
                                {optionLabel(a)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="profile-diet">Diet Preference</Label>
                        <Select
                          value={profileForm.diet}
                          onValueChange={(val) =>
                            setProfileForm((p) => ({ ...p, diet: val }))
                          }
                        >
                          <SelectTrigger
                            id="profile-diet"
                            className="h-10 w-full bg-background"
                          >
                            <SelectValue placeholder="Select diet" />
                          </SelectTrigger>
                          <SelectContent>
                            {(diets.length > 0 ? diets : DIET_FALLBACK).map(
                              (d) => (
                                <SelectItem
                                  key={String(d.id)}
                                  value={optionValue(d)}
                                >
                                  {optionLabel(d)}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="health_history">
                        Health History & Dietary Restrictions
                      </Label>
                      <Textarea
                        id="health_history"
                        rows={4}
                        value={profileForm.health_history}
                        onChange={(e) =>
                          setProfileForm((p) => ({
                            ...p,
                            health_history: e.target.value,
                          }))
                        }
                        placeholder="List any allergies, medical conditions, or dietary restrictions..."
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button type="submit" isLoading={savingProfile}>
                        <Save className="h-4 w-4" aria-hidden="true" />
                        Save Health Profile
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Tab 2: Daily Nutrition Targets */}
            <TabsContent value="targets">
              <Card className="shadow-xs">
                <CardHeader>
                  <CardTitle className="text-card-foreground">
                    Daily Nutrition Targets
                  </CardTitle>
                  <CardDescription>
                    These targets power your dashboard progress ring, remaining
                    calories, and meal history bars.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveTargets} className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="target_calories">
                          Daily Calories (kcal)
                        </Label>
                        <Input
                          id="target_calories"
                          type="number"
                          min={1}
                          step="1"
                          value={targetsForm.target_calories}
                          onChange={(e) =>
                            setTargetsForm((p) => ({
                              ...p,
                              target_calories: e.target.value,
                            }))
                          }
                          placeholder="e.g., 2000"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="target_protein">Protein (g)</Label>
                        <Input
                          id="target_protein"
                          type="number"
                          min={1}
                          step="0.5"
                          value={targetsForm.target_protein}
                          onChange={(e) =>
                            setTargetsForm((p) => ({
                              ...p,
                              target_protein: e.target.value,
                            }))
                          }
                          placeholder="e.g., 140"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="target_carbs">Carbohydrates (g)</Label>
                        <Input
                          id="target_carbs"
                          type="number"
                          min={1}
                          step="0.5"
                          value={targetsForm.target_carbs}
                          onChange={(e) =>
                            setTargetsForm((p) => ({
                              ...p,
                              target_carbs: e.target.value,
                            }))
                          }
                          placeholder="e.g., 220"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="target_fats">Fats (g)</Label>
                        <Input
                          id="target_fats"
                          type="number"
                          min={1}
                          step="0.5"
                          value={targetsForm.target_fats}
                          onChange={(e) =>
                            setTargetsForm((p) => ({
                              ...p,
                              target_fats: e.target.value,
                            }))
                          }
                          placeholder="e.g., 65"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <Button type="submit" isLoading={savingTargets}>
                        <Save className="h-4 w-4" aria-hidden="true" />
                        Save Daily Targets
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
