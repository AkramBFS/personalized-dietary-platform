"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  ArrowLeft,
  Plus,
  Stethoscope,
  Trash2,
} from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileUploadDropzone } from "@/components/ui/FileUploadDropzone";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { resolveApiUrl } from "@/lib/api";
import {
  createEmptyMeal,
  createNutritionistPlan,
  deleteNutritionistPlan,
  updateNutritionistPlan,
  type MealContent,
  type MealIngredient,
  type NutritionistPlan,
  type PlanCategory,
} from "@/lib/nutritionist";

export interface ClinicalReferencePatient {
  client_id: number;
  name: string;
  age?: number;
  weight?: number;
  height?: number;
  bmi?: number;
  bmr?: number;
  goals?: string;
  healthHistory?: string;
}

interface DayDraft {
  breakfast: MealContent;
  lunch: MealContent;
  dinner: MealContent;
  snacks: MealContent;
  instructions: string;
}

const MEAL_KEYS = ["breakfast", "lunch", "dinner", "snacks"] as const;
type MealKey = (typeof MEAL_KEYS)[number];

const MEAL_LABELS: Record<MealKey, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snacks: "Snacks",
};

function freshIngredient(): MealIngredient {
  return { name: "", amount: "", unit: "" };
}

function freshDay(): DayDraft {
  return {
    breakfast: createEmptyMeal(),
    lunch: createEmptyMeal(),
    dinner: createEmptyMeal(),
    snacks: createEmptyMeal(),
    instructions: "",
  };
}

function normalizeMeal(raw: MealContent | string | undefined): MealContent {
  if (raw && typeof raw === "object") {
    return {
      name: raw.name ?? "",
      calories: Number(raw.calories) || 0,
      notes: raw.notes ?? "",
      ingredients: Array.isArray(raw.ingredients)
        ? raw.ingredients.map((i) => ({
            name: i.name ?? "",
            amount: i.amount ?? "",
            unit: i.unit ?? "",
          }))
        : [],
    };
  }
  return createEmptyMeal();
}

interface MealPlanBuilderProps {
  mode: "private-custom" | "public-predefined";
  editingPlan: NutritionistPlan | null;
  targetClient?: ClinicalReferencePatient | null;
  onBack: () => void;
  onSaved: (saved?: NutritionistPlan) => Promise<void> | void;
  onDeleted?: () => Promise<void> | void;
}

export function MealPlanBuilder({
  mode,
  editingPlan,
  targetClient,
  onBack,
  onSaved,
  onDeleted,
}: MealPlanBuilderProps) {
  const isCustom = mode === "private-custom";

  const [title, setTitle] = useState(editingPlan?.title ?? "");
  const [description, setDescription] = useState(editingPlan?.description ?? "");
  const [duration, setDuration] = useState<number>(
    editingPlan?.duration_days ?? 7,
  );
  const [price, setPrice] = useState<number>(editingPlan?.price ?? 0);
  const [category, setCategory] = useState<PlanCategory>(
    isCustom ? "personalized" : (editingPlan?.category ?? "predefined"),
  );
  const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
  const [existingCoverUrl, setExistingCoverUrl] = useState<string | null>(
    editingPlan?.cover_image_url
      ? (resolveApiUrl(editingPlan.cover_image_url) ?? null)
      : null,
  );
  const [days, setDays] = useState<DayDraft[]>(() => {
    if (editingPlan && editingPlan.content_json?.length > 0) {
      return editingPlan.content_json.map((day) => ({
        breakfast: normalizeMeal(day.breakfast),
        lunch: normalizeMeal(day.lunch),
        dinner: normalizeMeal(day.dinner),
        snacks: normalizeMeal(day.snacks),
        instructions: day.instructions ?? "",
      }));
    }
    return [freshDay()];
  });

  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [isDirty, setIsDirty] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useUnsavedChangesGuard(isDirty && !isSubmitting && !isDeleting);

  const safeDayIndex = Math.min(activeDayIndex, Math.max(0, days.length - 1));
  const activeDay = days[safeDayIndex] ?? days[0];

  const activeDayCalories = useMemo(() => {
    if (!activeDay) return 0;
    return MEAL_KEYS.reduce(
      (sum, key) => sum + (Number(activeDay[key].calories) || 0),
      0,
    );
  }, [activeDay]);

  const markDirty = () => {
    if (!isDirty) setIsDirty(true);
    if (formError) setFormError(null);
  };

  const updateActiveDayMeal = (
    mealKey: MealKey,
    updater: (meal: MealContent) => MealContent,
  ) => {
    markDirty();
    setDays((prev) =>
      prev.map((day, idx) =>
        idx === safeDayIndex ? { ...day, [mealKey]: updater(day[mealKey]) } : day,
      ),
    );
  };

  const handleAddDay = () => {
    markDirty();
    setDays((prev) => [...prev, freshDay()]);
    setActiveDayIndex(days.length);
  };

  const handleRemoveDay = (indexToRemove: number) => {
    if (days.length <= 1) return;
    markDirty();
    setDays((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setActiveDayIndex((prev) => Math.max(0, Math.min(prev, days.length - 2)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Please enter a plan title.");
      toast.error("Please enter a plan title.");
      return;
    }
    if (!days[0]?.breakfast.name.trim()) {
      setFormError("Please provide at least Day 1 breakfast details.");
      toast.error("Please provide at least Day 1 breakfast details.");
      setActiveDayIndex(0);
      return;
    }
    if (duration < 1) {
      setFormError("Duration must be at least 1 day.");
      return;
    }
    if (!isCustom && price < 0) {
      setFormError("Price cannot be negative.");
      return;
    }

    setFormError(null);
    setIsSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description:
          description.trim() ||
          (isCustom && targetClient
            ? `Custom plan for ${targetClient.name}`
            : "Public predefined plan"),
        plan_type: mode,
        price: isCustom ? 0 : price,
        duration_days: duration,
        category: isCustom ? ("personalized" as PlanCategory) : category,
        target_client_id: isCustom ? targetClient?.client_id : undefined,
        cover_image: coverImageFile || undefined,
        content_json: days.map((day, index) => ({
          day_index: index,
          breakfast: day.breakfast,
          lunch: day.lunch,
          dinner: day.dinner,
          snacks: day.snacks,
          instructions: day.instructions,
        })),
      };

      let savedPlan: NutritionistPlan | undefined;
      if (editingPlan) {
        await updateNutritionistPlan(editingPlan.id, payload);
        savedPlan = {
          ...editingPlan,
          title: payload.title,
          description: payload.description,
          duration_days: payload.duration_days,
          price: payload.price,
          category: payload.category,
          content_json: payload.content_json,
        };
        toast.success(
          isCustom ? "Personalized plan updated." : "Marketplace plan updated.",
        );
      } else {
        savedPlan = await createNutritionistPlan(payload);
        toast.success(
          isCustom
            ? "Personalized plan assigned to the client."
            : "Public plan submitted for admin approval.",
        );
      }
      setIsDirty(false);
      await onSaved(savedPlan);
    } catch {
      toast.error("Could not save the meal plan. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!editingPlan) return;
    setIsDeleting(true);
    try {
      await deleteNutritionistPlan(editingPlan.id);
      toast.success("Plan deleted.");
      setIsDirty(false);
      setIsDeleteConfirmOpen(false);
      await onDeleted?.();
    } catch {
      toast.error("Could not delete this plan. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          className="-ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isCustom ? "Back to Patient Profile" : "Back to Marketplace Plans"}
        </Button>
        {isCustom && targetClient ? (
          <Badge variant="outline" className="px-3 py-1 text-xs">
            Client: {targetClient.name}
          </Badge>
        ) : null}
      </div>

      <div
        className={
          isCustom && targetClient
            ? "grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px] lg:items-start"
            : "space-y-6"
        }
      >
        <Card className="border-border shadow-xs">
          <form onSubmit={handleSubmit}>
            <CardHeader className="border-b border-border pb-5">
              <CardTitle className="text-xl sm:text-2xl">
                {editingPlan
                  ? isCustom
                    ? "Edit Personalized Plan"
                    : "Edit Marketplace Plan"
                  : isCustom
                    ? "New Personalized Plan"
                    : "New Marketplace Plan"}
              </CardTitle>
              <CardDescription>
                {isCustom && targetClient
                  ? `Design a tailored daily nutrition plan for ${targetClient.name}.`
                  : "Create a structured nutrition template for clients to purchase in the SVMB marketplace."}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-8 pt-6">
              {formError ? (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
                >
                  {formError}
                </div>
              ) : null}

              {/* Plan Metadata */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="plan-title">
                    Plan Title <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="plan-title"
                    value={title}
                    onChange={(e) => {
                      markDirty();
                      setTitle(e.target.value);
                    }}
                    placeholder={
                      isCustom
                        ? "e.g. 30-Day Balanced Weight Management"
                        : "e.g. 30-Day Mediterranean Meal Plan"
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="plan-duration">Duration (Days)</Label>
                  <Input
                    id="plan-duration"
                    type="number"
                    min={1}
                    max={365}
                    value={duration}
                    onChange={(e) => {
                      markDirty();
                      setDuration(Math.max(1, parseInt(e.target.value, 10) || 1));
                    }}
                  />
                </div>

                <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                  <Label htmlFor="plan-description">Description</Label>
                  <Textarea
                    id="plan-description"
                    rows={3}
                    value={description}
                    onChange={(e) => {
                      markDirty();
                      setDescription(e.target.value);
                    }}
                    placeholder="Summarize the plan structure, dietary focus, and who it is best suited for."
                  />
                </div>

                {!isCustom ? (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="plan-price">
                        Price (USD) <span className="text-destructive">*</span>
                      </Label>
                      <div className="relative">
                        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                          $
                        </span>
                        <Input
                          id="plan-price"
                          type="number"
                          step="0.01"
                          min={0}
                          value={price}
                          onChange={(e) => {
                            markDirty();
                            setPrice(Math.max(0, parseFloat(e.target.value) || 0));
                          }}
                          className="pl-7"
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Enter 0 to publish as a free plan.
                      </p>
                    </div>

                    <div className="space-y-2 sm:col-span-1 lg:col-span-2">
                      <Label htmlFor="plan-category">Plan Category</Label>
                      <Select
                        value={category}
                        onValueChange={(value) => {
                          markDirty();
                          setCategory(value as PlanCategory);
                        }}
                      >
                        <SelectTrigger id="plan-category">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="predefined">Predefined</SelectItem>
                          <SelectItem value="seasonal">Seasonal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </>
                ) : null}

                <div className="sm:col-span-2 lg:col-span-3">
                  <FileUploadDropzone
                    id="plan-cover-image"
                    label="Plan Cover Image"
                    helperText="Optional cover image (JPG, PNG, or WebP, max 5 MB)."
                    variant="card"
                    maxSizeMB={5}
                    value={coverImageFile}
                    existingPreviewUrl={existingCoverUrl}
                    onChange={(file) => {
                      markDirty();
                      setCoverImageFile(file);
                    }}
                    onRemoveExisting={() => {
                      markDirty();
                      setExistingCoverUrl(null);
                    }}
                  />
                </div>
              </div>

              {/* Daily Meal Schedule */}
              <div className="space-y-4 border-t border-border pt-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      Daily Meal Schedule
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Day {safeDayIndex + 1} total:{" "}
                      <span className="font-semibold text-foreground">
                        {activeDayCalories.toLocaleString()} kcal
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {days.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => handleRemoveDay(safeDayIndex)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Remove Day {safeDayIndex + 1}
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddDay}
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Add Day
                    </Button>
                  </div>
                </div>

                {/* Day Switcher Tabs */}
                <div
                  className="flex flex-wrap gap-2"
                  role="tablist"
                  aria-label="Meal plan days"
                >
                  {days.map((_, idx) => {
                    const isSelected = idx === safeDayIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setActiveDayIndex(idx)}
                        className={`rounded-lg border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isSelected
                            ? "border-brand bg-brand text-brand-foreground"
                            : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        Day {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Active Day Meals */}
                <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4 sm:p-5">
                  {MEAL_KEYS.map((mealKey) => {
                    const meal = activeDay[mealKey];
                    return (
                      <div
                        key={mealKey}
                        className="space-y-3 rounded-xl border border-border bg-card p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            {MEAL_LABELS[mealKey]}
                            {safeDayIndex === 0 && mealKey === "breakfast" ? (
                              <span className="ml-1 text-destructive">*</span>
                            ) : null}
                          </h4>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
                          <Input
                            aria-label={`Day ${safeDayIndex + 1} ${MEAL_LABELS[mealKey]} name`}
                            placeholder={`${MEAL_LABELS[mealKey]} meal name`}
                            value={meal.name}
                            onChange={(e) =>
                              updateActiveDayMeal(mealKey, (m) => ({
                                ...m,
                                name: e.target.value,
                              }))
                            }
                          />
                          <Input
                            aria-label={`Day ${safeDayIndex + 1} ${MEAL_LABELS[mealKey]} calories`}
                            type="number"
                            min={0}
                            placeholder="Calories (kcal)"
                            value={meal.calories || ""}
                            onChange={(e) =>
                              updateActiveDayMeal(mealKey, (m) => ({
                                ...m,
                                calories: Math.max(
                                  0,
                                  parseInt(e.target.value, 10) || 0,
                                ),
                              }))
                            }
                          />
                        </div>

                        {/* Ingredients */}
                        {meal.ingredients.length > 0 ? (
                          <div className="space-y-2">
                            {meal.ingredients.map((ing, ingIdx) => (
                              <div
                                key={ingIdx}
                                className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_88px_88px_auto] sm:items-center"
                              >
                                <Input
                                  aria-label="Ingredient name"
                                  placeholder="Ingredient"
                                  value={ing.name}
                                  onChange={(e) =>
                                    updateActiveDayMeal(mealKey, (m) => {
                                      const next = [...m.ingredients];
                                      next[ingIdx] = {
                                        ...next[ingIdx],
                                        name: e.target.value,
                                      };
                                      return { ...m, ingredients: next };
                                    })
                                  }
                                />
                                <div className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:contents">
                                  <Input
                                    aria-label="Ingredient amount"
                                    placeholder="Qty"
                                    value={ing.amount}
                                    onChange={(e) =>
                                      updateActiveDayMeal(mealKey, (m) => {
                                        const next = [...m.ingredients];
                                        next[ingIdx] = {
                                          ...next[ingIdx],
                                          amount: e.target.value,
                                        };
                                        return { ...m, ingredients: next };
                                      })
                                    }
                                  />
                                  <Input
                                    aria-label="Ingredient unit"
                                    placeholder="Unit"
                                    value={ing.unit}
                                    onChange={(e) =>
                                      updateActiveDayMeal(mealKey, (m) => {
                                        const next = [...m.ingredients];
                                        next[ingIdx] = {
                                          ...next[ingIdx],
                                          unit: e.target.value,
                                        };
                                        return { ...m, ingredients: next };
                                      })
                                    }
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Remove ingredient"
                                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                    onClick={() =>
                                      updateActiveDayMeal(mealKey, (m) => ({
                                        ...m,
                                        ingredients: m.ingredients.filter(
                                          (_, i) => i !== ingIdx,
                                        ),
                                      }))
                                    }
                                  >
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : null}

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            updateActiveDayMeal(mealKey, (m) => ({
                              ...m,
                              ingredients: [...m.ingredients, freshIngredient()],
                            }))
                          }
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Ingredient
                        </Button>

                        <Textarea
                          aria-label={`Day ${safeDayIndex + 1} ${MEAL_LABELS[mealKey]} notes`}
                          rows={2}
                          placeholder="Preparation notes or substitutions (optional)"
                          value={meal.notes}
                          onChange={(e) =>
                            updateActiveDayMeal(mealKey, (m) => ({
                              ...m,
                              notes: e.target.value,
                            }))
                          }
                        />
                      </div>
                    );
                  })}

                  <div className="space-y-2">
                    <Label htmlFor="day-instructions">
                      Day {safeDayIndex + 1} Coaching Notes
                    </Label>
                    <Textarea
                      id="day-instructions"
                      rows={2}
                      placeholder="Hydration reminders, meal timing tips, or daily guidance..."
                      value={activeDay.instructions}
                      onChange={(e) => {
                        markDirty();
                        setDays((prev) =>
                          prev.map((item, idx) =>
                            idx === safeDayIndex
                              ? { ...item, instructions: e.target.value }
                              : item,
                          ),
                        );
                      }}
                    />
                  </div>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col items-stretch justify-between gap-4 border-t border-border bg-muted/30 pt-5 sm:flex-row sm:items-center">
              <p className="text-xs text-muted-foreground">
                {isCustom
                  ? "Personalized plans become active immediately for the assigned client."
                  : "Public plans are reviewed by an administrator before appearing in the marketplace."}
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {isCustom && editingPlan ? (
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={isSubmitting || isDeleting}
                    onClick={() => setIsDeleteConfirmOpen(true)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Delete Plan
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmitting || isDeleting}
                  onClick={onBack}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || isDeleting}
                  isLoading={isSubmitting}
                >
                  {editingPlan
                    ? "Save Changes"
                    : isCustom
                      ? "Assign Plan"
                      : "Submit for Review"}
                </Button>
              </div>
            </CardFooter>
          </form>
        </Card>

        {/* Sticky Clinical Reference Sidebar for Custom Plans */}
        {isCustom && targetClient ? (
          <Card className="border-border shadow-xs lg:sticky lg:top-24">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Stethoscope className="h-4 w-4 text-brand" aria-hidden="true" />
                Clinical Reference
              </CardTitle>
              <CardDescription>
                Keep {targetClient.name}&apos;s health profile in view while
                building meals.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Age
                  </p>
                  <p className="font-semibold text-foreground">
                    {targetClient.age ? `${targetClient.age} yrs` : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    BMI
                  </p>
                  <p className="font-semibold text-brand">
                    {targetClient.bmi || "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Weight
                  </p>
                  <p className="font-semibold text-foreground">
                    {targetClient.weight ? `${targetClient.weight} kg` : "—"}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/40 p-2.5">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Height
                  </p>
                  <p className="font-semibold text-foreground">
                    {targetClient.height ? `${targetClient.height} cm` : "—"}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-brand/20 bg-brand/5 p-3">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-brand">
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  Primary Goal
                </div>
                <p className="text-xs leading-relaxed text-foreground">
                  {targetClient.goals || "No primary goal recorded."}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="mb-1 text-xs font-semibold text-foreground">
                  Medical History &amp; Allergies
                </p>
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                  {targetClient.healthHistory || "None recorded."}
                </p>
              </div>
            </CardContent>
          </Card>
        ) : null}
      </div>

      <ConfirmDialog
        open={isDeleteConfirmOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isDeleting) setIsDeleteConfirmOpen(false);
        }}
        title="Delete personalized plan?"
        description="This removes the assigned meal plan from the client's dashboard. This action cannot be undone."
        confirmLabel="Delete Plan"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
