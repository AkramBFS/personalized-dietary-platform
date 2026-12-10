"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  BookOpen,
  CheckCheck,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  PartyPopper,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  advanceMealPlanDay,
  ClientUserPlan,
  getClientUserPlan,
  getMealPlanDayContent,
  MealPlanDayContent,
} from "@/lib/client";
import { getUserFacingErrorMessage } from "@/lib/api";

interface MealItemData {
  name?: string;
  calories?: number;
  ingredients?: Array<{ name: string; amount: string | number; unit: string }>;
  notes?: string;
}

interface CheckedMeals {
  breakfast: boolean;
  lunch: boolean;
  dinner: boolean;
  snacks: boolean[];
}

function getMealCheckKey(planId: string | string[], dayIndex: number): string {
  return `meal_check_${planId}_day${dayIndex}`;
}

function normalizeSnacks(rawSnacks: unknown): MealItemData[] {
  if (!rawSnacks) return [];
  if (Array.isArray(rawSnacks)) {
    return rawSnacks.filter((s): s is MealItemData => Boolean(s && typeof s === "object"));
  }
  if (typeof rawSnacks === "object") {
    const obj = rawSnacks as MealItemData;
    if (obj.name || obj.calories || (obj.ingredients && obj.ingredients.length > 0)) {
      return [obj];
    }
  }
  return [];
}

function loadCheckedMeals(
  planId: string | string[],
  dayIndex: number,
  snackCount: number,
): CheckedMeals {
  try {
    const stored = localStorage.getItem(getMealCheckKey(planId, dayIndex));
    if (stored) {
      const parsed = JSON.parse(stored) as CheckedMeals;
      const snacks = Array.isArray(parsed.snacks)
        ? parsed.snacks
            .slice(0, snackCount)
            .concat(
              new Array(Math.max(0, snackCount - parsed.snacks.length)).fill(
                false,
              ),
            )
        : new Array(snackCount).fill(false);
      return {
        breakfast: Boolean(parsed.breakfast),
        lunch: Boolean(parsed.lunch),
        dinner: Boolean(parsed.dinner),
        snacks,
      };
    }
  } catch {
    // Ignore localStorage parse/access issues
  }
  return {
    breakfast: false,
    lunch: false,
    dinner: false,
    snacks: new Array(snackCount).fill(false),
  };
}

function saveCheckedMeals(
  planId: string | string[],
  dayIndex: number,
  checked: CheckedMeals,
): void {
  try {
    localStorage.setItem(
      getMealCheckKey(planId, dayIndex),
      JSON.stringify(checked),
    );
  } catch {
    // Ignore storage quota errors
  }
}

function MealPlanMealCard({
  id,
  slotLabel,
  meal,
  checked,
  onCheckedChange,
}: {
  id: string;
  slotLabel: string;
  meal?: MealItemData | null;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <Card
      className={`transition-colors ${
        checked ? "border-brand/40 bg-muted/40" : ""
      }`}
    >
      <CardHeader className="border-b border-border p-0">
        <label
          htmlFor={id}
          className="flex cursor-pointer items-center justify-between gap-3 px-5 py-3.5 hover:bg-accent/40 transition-colors"
        >
          <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {slotLabel}
          </CardTitle>
          <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(val) => onCheckedChange(Boolean(val))}
          />
        </label>
      </CardHeader>
      <CardContent className={`space-y-3 pt-4 ${checked ? "opacity-65" : ""}`}>
        <h3
          className={`text-base font-bold ${
            checked ? "text-muted-foreground line-through" : "text-foreground"
          }`}
        >
          {meal?.name || `${slotLabel} not specified`}
        </h3>

        {meal?.calories !== undefined ? (
          <span className="inline-block rounded-md bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">
            {meal.calories} kcal
          </span>
        ) : null}

        {meal?.ingredients && meal.ingredients.length > 0 ? (
          <div className="border-t border-border pt-2.5 text-xs text-muted-foreground">
            <p className="mb-1.5 font-semibold uppercase tracking-wider text-foreground/80">
              Ingredients
            </p>
            <ul className="space-y-1">
              {meal.ingredients.map((ing, idx) => (
                <li key={`${ing.name}-${idx}`}>
                  {ing.amount} {ing.unit} {ing.name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {meal?.notes ? (
          <p className="border-t border-border pt-2.5 text-xs italic text-muted-foreground">
            &ldquo;{meal.notes}&rdquo;
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function MealPlanDetailPage() {
  const { id } = useParams();
  const [content, setContent] = useState<MealPlanDayContent | null>(null);
  const [planDetail, setPlanDetail] = useState<ClientUserPlan | null>(null);
  const [currentDayIndex, setCurrentDayIndex] = useState<number>(0);
  const [viewingDayIndex, setViewingDayIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [confirmAdvanceOpen, setConfirmAdvanceOpen] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [isFullyCompleted, setIsFullyCompleted] = useState(false);
  const [checkedMeals, setCheckedMeals] = useState<CheckedMeals>({
    breakfast: false,
    lunch: false,
    dinner: false,
    snacks: [],
  });

  const fetchContent = useCallback(
    async (dayIdx?: number) => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        if (dayIdx === undefined) {
          try {
            const detail = await getClientUserPlan(Number(id));
            setPlanDetail(detail || null);
          } catch (err) {
            console.error("Failed to load plan detail", err);
          }
        }

        const data = await getMealPlanDayContent(Number(id), dayIdx);
        setContent(data);
        if (dayIdx === undefined) {
          setCurrentDayIndex(data.day_index);
          setViewingDayIndex(data.day_index);
        }

        const snacksList = normalizeSnacks(
          (data as unknown as { snacks?: unknown })?.snacks,
        );
        const effectiveDayIndex = dayIdx ?? data.day_index;
        setCheckedMeals(loadCheckedMeals(id, effectiveDayIndex, snacksList.length));
      } catch (err) {
        console.error("Failed to fetch plan content", err);
        setError(
          getUserFacingErrorMessage(
            err,
            "Failed to load your meal plan day. Please try again.",
          ),
        );
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    void fetchContent();
  }, [fetchContent]);

  const snacksList = normalizeSnacks(
    (content as unknown as { snacks?: unknown })?.snacks,
  );

  const handleAdvance = async () => {
    if (!id) return;

    if (planDetail?.status === "completed") {
      setIsFullyCompleted(true);
      setShowCelebration(true);
      setConfirmAdvanceOpen(false);
      return;
    }

    setAdvancing(true);
    try {
      const res = await advanceMealPlanDay(Number(id));
      if (res.status === "error") {
        toast.error(
          res.message || "Could not advance this day. Please try again.",
        );
        return;
      }

      const newIndex =
        res.current_day_index ?? res.day_index ?? currentDayIndex + 1;
      const reachedEnd =
        res.status === "completed" &&
        (planDetail?.plan_duration
          ? currentDayIndex >= planDetail.plan_duration - 1
          : newIndex === currentDayIndex);

      setCurrentDayIndex(newIndex);
      setViewingDayIndex(newIndex);
      setPlanDetail((prev) =>
        prev
          ? {
              ...prev,
              current_day_index: newIndex,
              progress_percent: res.progress_percent ?? prev.progress_percent,
              status: res.status === "completed" ? "completed" : prev.status,
            }
          : null,
      );

      setConfirmAdvanceOpen(false);

      if (reachedEnd) {
        setIsFullyCompleted(true);
        setShowCelebration(true);
      } else {
        toast.success(`Advanced to Day ${newIndex + 1}!`);
        await fetchContent(newIndex);
      }
    } catch (err) {
      console.error("Failed to advance", err);
      toast.error(
        getUserFacingErrorMessage(
          err,
          "We couldn't advance to the next day. Please try again.",
        ),
      );
    } finally {
      setAdvancing(false);
    }
  };

  const handleNavigate = (direction: "prev" | "next") => {
    if (viewingDayIndex === null) return;
    const nextIdx =
      direction === "next" ? viewingDayIndex + 1 : viewingDayIndex - 1;
    if (nextIdx < 0) return;
    setViewingDayIndex(nextIdx);
    void fetchContent(nextIdx);
  };

  const updateChecked = (next: CheckedMeals) => {
    setCheckedMeals(next);
    if (id && viewingDayIndex !== null) {
      saveCheckedMeals(id, viewingDayIndex, next);
    }
  };

  const handleMealChange = (
    meal: "breakfast" | "lunch" | "dinner",
    checked: boolean,
  ) => {
    updateChecked({ ...checkedMeals, [meal]: checked });
  };

  const handleSnackChange = (index: number, checked: boolean) => {
    const nextSnacks = [...checkedMeals.snacks];
    nextSnacks[index] = checked;
    updateChecked({ ...checkedMeals, snacks: nextSnacks });
  };

  const handleCheckAll = () => {
    updateChecked({
      breakfast: true,
      lunch: true,
      dinner: true,
      snacks: new Array(snacksList.length).fill(true),
    });
  };

  const snacksComplete =
    snacksList.length === 0 ||
    (checkedMeals.snacks.length === snacksList.length &&
      checkedMeals.snacks.every(Boolean));

  const isAllComplete =
    Boolean(content) &&
    checkedMeals.breakfast &&
    checkedMeals.lunch &&
    checkedMeals.dinner &&
    snacksComplete;

  const isViewingCurrentDay = viewingDayIndex === currentDayIndex;
  const planTitle =
    planDetail?.plan_title ?? planDetail?.plan?.title ?? `Plan #${id}`;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !content) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <ErrorState
          title="Could not load meal plan day"
          message={error || "Day content is unavailable."}
          onRetry={() => void fetchContent(viewingDayIndex ?? undefined)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title={`Day ${(viewingDayIndex ?? 0) + 1}${planDetail?.plan_duration ? ` of ${planDetail.plan_duration}` : ""}`}
        description={
          isViewingCurrentDay
            ? "Check off each meal as you complete today's schedule."
            : "Viewing another day in your schedule."
        }
        breadcrumbs={[
          { label: "Meal Plans", href: "/client/meal-plans" },
          { label: planTitle },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Previous day"
                onClick={() => handleNavigate("prev")}
                disabled={viewingDayIndex === 0 || loading || isFullyCompleted}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Next day"
                onClick={() => handleNavigate("next")}
                disabled={
                  loading ||
                  isFullyCompleted ||
                  (viewingDayIndex !== null && planDetail?.plan_duration
                    ? viewingDayIndex >= planDetail.plan_duration - 1
                    : false)
                }
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            {!isAllComplete ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCheckAll}
              >
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                Check All Meals
              </Button>
            ) : null}

            {isViewingCurrentDay && !isFullyCompleted ? (
              <Button
                type="button"
                onClick={() => setConfirmAdvanceOpen(true)}
                disabled={!isAllComplete || advancing}
                isLoading={advancing}
              >
                <CheckCircle className="h-4 w-4" aria-hidden="true" />
                Mark Day Complete
              </Button>
            ) : null}
          </div>
        }
      />

      {content.instructions ? (
        <Card className="border-brand/25 bg-brand/5 shadow-xs">
          <CardContent className="flex items-start gap-3.5 p-5">
            <BookOpen
              className="mt-0.5 h-5 w-5 shrink-0 text-brand"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Nutritionist Notes
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {content.instructions}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MealPlanMealCard
          id="meal-check-breakfast"
          slotLabel="Breakfast"
          meal={content.breakfast}
          checked={checkedMeals.breakfast}
          onCheckedChange={(val) => handleMealChange("breakfast", val)}
        />
        <MealPlanMealCard
          id="meal-check-lunch"
          slotLabel="Lunch"
          meal={content.lunch}
          checked={checkedMeals.lunch}
          onCheckedChange={(val) => handleMealChange("lunch", val)}
        />
        <MealPlanMealCard
          id="meal-check-dinner"
          slotLabel="Dinner"
          meal={content.dinner}
          checked={checkedMeals.dinner}
          onCheckedChange={(val) => handleMealChange("dinner", val)}
        />
        {snacksList.length > 0 ? (
          snacksList.map((snack, idx) => (
            <MealPlanMealCard
              key={`snack-${idx}`}
              id={`meal-check-snack-${idx}`}
              slotLabel={
                snacksList.length > 1 ? `Snack ${idx + 1}` : "Snacks"
              }
              meal={snack}
              checked={Boolean(checkedMeals.snacks[idx])}
              onCheckedChange={(val) => handleSnackChange(idx, val)}
            />
          ))
        ) : (
          <Card className="border-dashed bg-muted/20">
            <CardHeader className="border-b border-border pb-3">
              <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Snacks
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 text-sm text-muted-foreground">
              No snacks scheduled for this day.
            </CardContent>
          </Card>
        )}
      </div>

      <ConfirmDialog
        open={confirmAdvanceOpen}
        onOpenChange={setConfirmAdvanceOpen}
        title={`Complete Day ${(viewingDayIndex ?? 0) + 1}?`}
        description="Marking this day complete records your progress and advances your plan to the next day."
        confirmLabel="Complete Day"
        variant="default"
        isLoading={advancing}
        onConfirm={() => void handleAdvance()}
      />

      <Dialog open={showCelebration} onOpenChange={setShowCelebration}>
        <DialogContent className="text-center sm:max-w-md">
          <DialogHeader className="items-center text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-brand/15 text-brand">
              <PartyPopper className="h-7 w-7" aria-hidden="true" />
            </div>
            <DialogTitle className="text-2xl font-bold">
              Plan Completed!
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm">
              You finished every day of {planTitle}. Great work staying
              consistent with your nutrition goals.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 sm:justify-center">
            <Button onClick={() => setShowCelebration(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
