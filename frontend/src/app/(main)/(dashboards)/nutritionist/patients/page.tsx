"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Clock,
  Eye,
  FileText,
  LineChart,
  Loader2,
  Search,
  Users,
  Utensils,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TableSkeletonRows } from "@/components/ui/TableSkeleton";
import { MealPlanBuilder } from "@/components/nutritionist/MealPlanBuilder";
import ProgressChart from "@/components/dashboard/client/ProgressChart";
import CalorieStats from "@/components/dashboard/client/CalorieStats";
import { useDebounce } from "@/hooks/use-debounce";
import { resolveApiUrl } from "@/lib/api";
import { formatDate, formatSnakeLabel } from "@/lib/formatters";
import {
  getNutritionistPatientPlans,
  getNutritionistPatientProfile,
  getNutritionistPatientProgress,
  getNutritionistPatients,
  getNutritionistPlans,
  type MealContent,
  type NutritionistPatientAssignedPlan,
  type NutritionistPatientProfile,
  type NutritionistPatientProgressResponse,
  type NutritionistPlan,
} from "@/lib/nutritionist";

interface PatientRecord {
  client_id: number;
  name: string;
  avatarUrl?: string;
  patientType: string;
  firstConsultationDate?: string;
  profileLoaded: boolean;
  age?: number;
  weight?: number;
  height?: number;
  bmi?: number;
  bmr?: number;
  goals?: string;
  healthHistory?: string;
}

type ViewState = "list" | "profile" | "designer" | "progress";

function extractMealName(meal: MealContent | string | undefined): string {
  if (!meal) return "Not specified";
  if (typeof meal === "string") return meal || "Not specified";
  return meal.name || "Not specified";
}

export default function NutritionistPatientsPage() {
  const [viewState, setViewState] = useState<ViewState>("list");
  const [patients, setPatients] = useState<PatientRecord[]>([]);
  const [isListLoading, setIsListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [selectedPatient, setSelectedPatient] = useState<PatientRecord | null>(
    null,
  );
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [assignedPlan, setAssignedPlan] = useState<NutritionistPlan | null>(
    null,
  );
  const [isPlanLoading, setIsPlanLoading] = useState(false);

  const [isProgressLoading, setIsProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [progressData, setProgressData] =
    useState<NutritionistPatientProgressResponse | null>(null);
  const [patientPlans, setPatientPlans] = useState<
    NutritionistPatientAssignedPlan[]
  >([]);
  const [isPlanDetailsOpen, setIsPlanDetailsOpen] = useState(false);

  const loadPatients = useCallback(async () => {
    setIsListLoading(true);
    setListError(null);
    try {
      const apiPatients = await getNutritionistPatients();
      setPatients(
        (Array.isArray(apiPatients) ? apiPatients : []).map((p) => ({
          client_id: p.client_id,
          name: p.username,
          avatarUrl: p.profile_picture_url
            ? resolveApiUrl(p.profile_picture_url)
            : undefined,
          patientType: p.patient_type || "consultation",
          firstConsultationDate: p.first_consultation_date,
          profileLoaded: false,
        })),
      );
    } catch {
      setListError("We couldn't load your patients list. Please try again.");
    } finally {
      setIsListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  const filteredPatients = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(q) ||
        String(patient.client_id).includes(q) ||
        patient.patientType.toLowerCase().includes(q),
    );
  }, [patients, debouncedSearch]);

  const openPatientProfile = useCallback(async (patient: PatientRecord) => {
    setSelectedPatient(patient);
    setViewState("profile");
    setProfileError(null);
    setAssignedPlan(null);
    setIsProfileLoading(!patient.profileLoaded);
    setIsPlanLoading(true);

    let updated = patient;

    if (!patient.profileLoaded) {
      try {
        const profile: NutritionistPatientProfile =
          await getNutritionistPatientProfile(patient.client_id);
        updated = {
          ...patient,
          profileLoaded: true,
          age: profile.age,
          weight: profile.weight,
          height: profile.height,
          bmi: profile.bmi,
          bmr: profile.bmr,
          goals: profile.goal_name,
          healthHistory: profile.health_history,
        };
        setSelectedPatient(updated);
        setPatients((prev) =>
          prev.map((p) => (p.client_id === patient.client_id ? updated : p)),
        );
      } catch {
        setProfileError(
          "We couldn't load this patient's full biometric and clinical details.",
        );
      } finally {
        setIsProfileLoading(false);
      }
    }

    try {
      const allPlans = await getNutritionistPlans();
      const customPlan = (Array.isArray(allPlans) ? allPlans : []).find(
        (plan) =>
          plan.target_client_id === patient.client_id &&
          plan.plan_type === "private-custom",
      );
      setAssignedPlan(customPlan ?? null);
    } catch {
      toast.error("Could not check assigned custom plans for this patient.");
    } finally {
      setIsPlanLoading(false);
    }
  }, []);

  const openPatientProgress = useCallback(async () => {
    if (!selectedPatient) return;
    setViewState("progress");
    setIsProgressLoading(true);
    setProgressError(null);
    setIsPlanDetailsOpen(false);

    try {
      const [progressResponse, plansResponse] = await Promise.all([
        getNutritionistPatientProgress(selectedPatient.client_id),
        getNutritionistPatientPlans(selectedPatient.client_id),
      ]);
      setProgressData(progressResponse);
      setPatientPlans(Array.isArray(plansResponse) ? plansResponse : []);
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 403) {
        setProgressError(
          "You are not authorized to view this patient's progress data.",
        );
      } else {
        setProgressError(
          "We couldn't load this patient's progress data. Please try again.",
        );
      }
    } finally {
      setIsProgressLoading(false);
    }
  }, [selectedPatient]);

  if (viewState === "designer" && selectedPatient) {
    return (
      <MealPlanBuilder
        mode="private-custom"
        editingPlan={assignedPlan}
        targetClient={{
          client_id: selectedPatient.client_id,
          name: selectedPatient.name,
          age: selectedPatient.age,
          weight: selectedPatient.weight,
          height: selectedPatient.height,
          bmi: selectedPatient.bmi,
          bmr: selectedPatient.bmr,
          goals: selectedPatient.goals,
          healthHistory: selectedPatient.healthHistory,
        }}
        onBack={() => setViewState("profile")}
        onSaved={async () => {
          await openPatientProfile(selectedPatient);
          setViewState("profile");
        }}
        onDeleted={async () => {
          await openPatientProfile(selectedPatient);
          setViewState("profile");
        }}
      />
    );
  }

  if (viewState === "progress" && selectedPatient) {
    const progressSeries =
      progressData?.intake_vs_target?.map((point) => ({
        name: point.day_label,
        intake: point.intake_calories,
        target: point.target_calories,
      })) ?? [];
    const latestPoint =
      progressData?.intake_vs_target?.[
        progressData.intake_vs_target.length - 1
      ];
    const activePlan =
      patientPlans.find((plan) => plan.status === "active") ?? patientPlans[0];
    const currentPlanDay = activePlan ? activePlan.current_day_index + 1 : 0;
    const currentDayContent = activePlan?.content_json?.find(
      (day) => day.day_index === activePlan.current_day_index,
    );

    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            onClick={() => setViewState("profile")}
            className="-ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Profile
          </Button>
          <Badge variant="outline" className="font-mono text-xs">
            Client #{selectedPatient.client_id}
          </Badge>
        </div>

        <PageHeader
          title={`Progress: ${selectedPatient.name}`}
          description="Daily calorie intake vs. target and meal plan adherence."
        />

        {isProgressLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-72 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        ) : progressError ? (
          <ErrorState
            title="Could not load progress"
            message={progressError}
            onRetry={() => void openPatientProgress()}
          />
        ) : (
          <>
            <CalorieStats
              intakeCalories={latestPoint?.intake_calories ?? 0}
              targetCalories={latestPoint?.target_calories ?? 0}
            />
            <ProgressChart data={progressSeries} />

            <Card className="border-border shadow-xs">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Utensils className="h-4 w-4 text-brand" aria-hidden="true" />
                  Meal Plan Progression
                </CardTitle>
                <CardDescription>
                  Active plan completion and current day overview.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!activePlan ? (
                  <EmptyState
                    icon={<FileText className="h-6 w-6" aria-hidden="true" />}
                    title="No assigned meal plan yet"
                    description="Create a personalized plan from the patient profile to start tracking adherence."
                  />
                ) : (
                  <>
                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <p className="font-semibold text-foreground">
                          {activePlan.title}
                        </p>
                        <StatusBadge status={activePlan.status} />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Day {currentPlanDay} of {activePlan.duration_days}
                      </p>
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-brand transition-all"
                          style={{
                            width: `${Math.min(100, Math.max(0, activePlan.progress_percent))}%`,
                          }}
                        />
                      </div>
                      <p className="mt-1.5 text-right text-xs font-semibold text-foreground">
                        {Math.round(activePlan.progress_percent)}% complete
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsPlanDetailsOpen((prev) => !prev)}
                    >
                      {isPlanDetailsOpen
                        ? "Hide Current Day Meals"
                        : "Show Current Day Meals"}
                    </Button>

                    {isPlanDetailsOpen ? (
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <Card className="border-border">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm">
                              Day {currentPlanDay} Meals
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2 text-sm">
                            <p>
                              <span className="font-semibold">Breakfast: </span>
                              <span className="text-muted-foreground">
                                {extractMealName(currentDayContent?.breakfast)}
                              </span>
                            </p>
                            <p>
                              <span className="font-semibold">Lunch: </span>
                              <span className="text-muted-foreground">
                                {extractMealName(currentDayContent?.lunch)}
                              </span>
                            </p>
                            <p>
                              <span className="font-semibold">Dinner: </span>
                              <span className="text-muted-foreground">
                                {extractMealName(currentDayContent?.dinner)}
                              </span>
                            </p>
                            <p>
                              <span className="font-semibold">Snacks: </span>
                              <span className="text-muted-foreground">
                                {extractMealName(currentDayContent?.snacks)}
                              </span>
                            </p>
                          </CardContent>
                        </Card>

                        <Card className="border-border">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm">
                              Day {currentPlanDay} Instructions
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="text-sm text-muted-foreground">
                            {currentDayContent?.instructions ||
                              "No specific instructions recorded for this day."}
                          </CardContent>
                        </Card>
                      </div>
                    ) : null}
                  </>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    );
  }

  if (viewState === "profile" && selectedPatient) {
    const canDraftCustomPlan = Boolean(selectedPatient.firstConsultationDate);

    return (
      <div className="mx-auto max-w-4xl space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="ghost"
            onClick={() => setViewState("list")}
            className="-ml-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Patients
          </Button>
          <Badge variant="outline" className="font-mono text-xs">
            Client #{selectedPatient.client_id}
          </Badge>
        </div>

        <Card className="border-border shadow-xs">
          <CardContent className="p-6 sm:p-8">
            <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16 border border-border sm:h-20 sm:w-20">
                  {selectedPatient.avatarUrl ? (
                    <AvatarImage
                      src={selectedPatient.avatarUrl}
                      alt={selectedPatient.name}
                    />
                  ) : null}
                  <AvatarFallback className="bg-brand/10 text-xl font-bold text-brand">
                    {selectedPatient.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">
                    {selectedPatient.name}
                  </h1>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {selectedPatient.firstConsultationDate
                      ? `First consultation: ${formatDate(selectedPatient.firstConsultationDate)}`
                      : "No consultation date recorded"}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void openPatientProgress()}
                >
                  <LineChart className="h-4 w-4" aria-hidden="true" />
                  View Progress
                </Button>

                {isPlanLoading ? (
                  <Button type="button" disabled>
                    <Loader2
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
                    Checking Plans...
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => setViewState("designer")}
                    disabled={!canDraftCustomPlan}
                    title={
                      !canDraftCustomPlan
                        ? "Patient must have a consultation before a custom plan can be assigned."
                        : undefined
                    }
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    {assignedPlan ? "Edit Custom Plan" : "Create Custom Plan"}
                  </Button>
                )}
              </div>
            </div>

            {profileError ? (
              <ErrorState
                title="Clinical details unavailable"
                message={profileError}
                onRetry={() =>
                  void openPatientProfile({
                    ...selectedPatient,
                    profileLoaded: false,
                  })
                }
              />
            ) : isProfileLoading ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                  <Skeleton className="h-24 w-full rounded-xl" />
                </div>
                <div className="space-y-4">
                  <Skeleton className="h-28 w-full rounded-xl" />
                  <Skeleton className="h-28 w-full rounded-xl" />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Biometrics
                  </h2>
                  <div className="grid grid-cols-2 gap-3.5">
                    <div className="rounded-xl border border-border bg-muted/30 p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        Age
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                        {selectedPatient.age ? selectedPatient.age : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        BMI
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-brand">
                        {selectedPatient.bmi ? selectedPatient.bmi : "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        Weight
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                        {selectedPatient.weight ? (
                          <>
                            {selectedPatient.weight}{" "}
                            <span className="text-sm font-normal text-muted-foreground">
                              kg
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>
                    <div className="rounded-xl border border-border bg-muted/30 p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        Height
                      </p>
                      <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                        {selectedPatient.height ? (
                          <>
                            {selectedPatient.height}{" "}
                            <span className="text-sm font-normal text-muted-foreground">
                              cm
                            </span>
                          </>
                        ) : (
                          "—"
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Clinical Profile
                  </h2>
                  <div className="space-y-3.5">
                    <div className="rounded-xl border border-brand/20 bg-brand/5 p-4">
                      <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-foreground">
                        <Activity
                          className="h-4 w-4 text-brand"
                          aria-hidden="true"
                        />
                        Primary Goal
                      </div>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {selectedPatient.goals || "No goal recorded yet."}
                      </p>
                    </div>

                    <div className="rounded-xl border border-border bg-background p-4">
                      <h3 className="mb-1.5 text-sm font-semibold text-foreground">
                        Medical History &amp; Allergies
                      </h3>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                        {selectedPatient.healthHistory ||
                          "No medical history or allergies recorded."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Patients"
        description="Review client profiles, monitor calorie progress, and assign personalized meal plans."
        action={
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              placeholder="Search patients..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        }
      />

      {listError ? (
        <ErrorState
          title="Could not load patients"
          message={listError}
          onRetry={() => void loadPatients()}
        />
      ) : (
        <Card className="overflow-hidden border-border shadow-xs">
          {/* Mobile Stacked Cards */}
          <div className="divide-y divide-border md:hidden">
            {isListLoading ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-xl bg-muted"
                  />
                ))}
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Users className="h-6 w-6" aria-hidden="true" />}
                  title="No patients found"
                  description={
                    search
                      ? "Try searching with a different name or client ID."
                      : "Clients who book consultations with you will appear here."
                  }
                />
              </div>
            ) : (
              filteredPatients.map((patient) => (
                <div key={patient.client_id} className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="h-10 w-10 border border-border">
                        {patient.avatarUrl ? (
                          <AvatarImage
                            src={patient.avatarUrl}
                            alt={patient.name}
                          />
                        ) : null}
                        <AvatarFallback className="bg-brand/10 font-semibold text-brand">
                          {patient.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {patient.name}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          Client #{patient.client_id}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {formatSnakeLabel(patient.patientType)}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {patient.firstConsultationDate
                        ? formatDate(patient.firstConsultationDate)
                        : "No consultation date"}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => void openPatientProfile(patient)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View Profile
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Patient</TableHead>
                  <TableHead>Relationship</TableHead>
                  <TableHead>First Consultation</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isListLoading ? (
                  <TableSkeletonRows columns={4} rows={5} />
                ) : filteredPatients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="py-10">
                      <EmptyState
                        icon={<Users className="h-6 w-6" aria-hidden="true" />}
                        title="No patients found"
                        description={
                          search
                            ? "Try another name or client ID."
                            : "Clients who book consultations with you will appear here."
                        }
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPatients.map((patient) => (
                    <TableRow key={patient.client_id}>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => void openPatientProfile(patient)}
                          className="flex items-center gap-3 rounded-lg p-1 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Avatar className="h-9 w-9 border border-border">
                            {patient.avatarUrl ? (
                              <AvatarImage
                                src={patient.avatarUrl}
                                alt={patient.name}
                              />
                            ) : null}
                            <AvatarFallback className="bg-brand/10 font-semibold text-brand">
                              {patient.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="text-sm font-semibold text-foreground">
                              {patient.name}
                            </div>
                            <div className="font-mono text-xs text-muted-foreground">
                              ID #{patient.client_id}
                            </div>
                          </div>
                        </button>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {formatSnakeLabel(patient.patientType)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {patient.firstConsultationDate
                          ? formatDate(patient.firstConsultationDate)
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => void openPatientProfile(patient)}
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          Patient Profile
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}
    </div>
  );
}
