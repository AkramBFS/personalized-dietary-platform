"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { FileText, Pencil, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/Input";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TableSkeletonRows } from "@/components/ui/TableSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { MealPlanBuilder } from "@/components/nutritionist/MealPlanBuilder";
import { useDebounce } from "@/hooks/use-debounce";
import { formatCurrency, formatDate } from "@/lib/formatters";
import {
  deleteNutritionistPlan,
  getNutritionistPlans,
  type NutritionistPlan,
} from "@/lib/nutritionist";

function planStatusProps(status: NutritionistPlan["status"]): {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
} {
  switch (status) {
    case "approved":
      return { label: "Approved", tone: "success" };
    case "pending":
      return { label: "Pending Review", tone: "warning" };
    case "rejected":
      return { label: "Rejected", tone: "danger" };
    default:
      return { label: "Archived", tone: "neutral" };
  }
}

export default function MarketplacePlansPage() {
  const [plans, setPlans] = useState<NutritionistPlan[]>([]);
  const [isDesigning, setIsDesigning] = useState(false);
  const [editingPlan, setEditingPlan] = useState<NutritionistPlan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [planToDelete, setPlanToDelete] = useState<NutritionistPlan | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const loadPlans = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const payload = await getNutritionistPlans();
      setPlans(
        (Array.isArray(payload) ? payload : []).filter(
          (plan) => plan.plan_type === "public-predefined",
        ),
      );
    } catch {
      setError("We couldn't load your marketplace plans. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const filteredPlans = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return plans;
    return plans.filter(
      (plan) =>
        plan.title.toLowerCase().includes(q) ||
        (plan.description || "").toLowerCase().includes(q) ||
        (plan.category || "").toLowerCase().includes(q),
    );
  }, [plans, debouncedSearch]);

  const openNewDesigner = () => {
    setEditingPlan(null);
    setIsDesigning(true);
  };

  const openEditDesigner = (plan: NutritionistPlan) => {
    setEditingPlan(plan);
    setIsDesigning(true);
  };

  const closeDesigner = () => {
    setEditingPlan(null);
    setIsDesigning(false);
  };

  const confirmDeletePlan = async () => {
    if (!planToDelete) return;
    setIsDeleting(true);
    try {
      await deleteNutritionistPlan(planToDelete.id);
      setPlans((prev) => prev.filter((p) => p.id !== planToDelete.id));
      toast.success("Marketplace plan deleted.");
      setPlanToDelete(null);
    } catch {
      toast.error("Could not delete this plan. Please try again.");
    } finally {
      setIsDeleting(false);
    }
  };

  if (isDesigning) {
    return (
      <MealPlanBuilder
        mode="public-predefined"
        editingPlan={editingPlan}
        onBack={closeDesigner}
        onSaved={async () => {
          closeDesigner();
          await loadPlans();
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Marketplace Plans"
        description="Create reusable nutrition templates for clients to discover and purchase."
        action={
          <Button type="button" onClick={openNewDesigner}>
            <FileText className="h-4 w-4" aria-hidden="true" />
            Create Public Plan
          </Button>
        }
      />

      {/* Search Bar (always visible on mobile & desktop) */}
      <div className="relative w-full sm:max-w-xs">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          placeholder="Search plans..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error ? (
        <ErrorState
          title="Could not load marketplace plans"
          message={error}
          onRetry={() => void loadPlans()}
        />
      ) : (
        <Card className="overflow-hidden border-border shadow-xs">
          {/* Mobile Stacked Cards */}
          <div className="divide-y divide-border md:hidden">
            {isLoading ? (
              <div className="space-y-3 p-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-xl bg-muted"
                  />
                ))}
              </div>
            ) : filteredPlans.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<FileText className="h-6 w-6" aria-hidden="true" />}
                  title="No marketplace plans yet"
                  description={
                    search
                      ? "No plans match your search."
                      : "Create your first reusable meal plan to publish on the SVMB marketplace."
                  }
                  actionLabel={!search ? "Create Public Plan" : undefined}
                  onAction={!search ? openNewDesigner : undefined}
                />
              </div>
            ) : (
              filteredPlans.map((plan) => {
                const badge = planStatusProps(plan.status);
                return (
                  <div key={plan.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {plan.title}
                        </p>
                        <p className="mt-0.5 text-xs capitalize text-muted-foreground">
                          {plan.category} · {plan.duration_days} days
                        </p>
                      </div>
                      <StatusBadge
                        status={plan.status}
                        label={badge.label}
                        tone={badge.tone}
                      />
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-brand">
                        {plan.price === 0
                          ? "Free"
                          : formatCurrency(plan.price)}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(plan.created_at)}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDesigner(plan)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setPlanToDelete(plan)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Plan Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableSkeletonRows columns={7} rows={5} />
                ) : filteredPlans.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10">
                      <EmptyState
                        icon={<FileText className="h-6 w-6" aria-hidden="true" />}
                        title="No marketplace plans found"
                        description={
                          search
                            ? "Try adjusting your search query."
                            : "Create your first public nutrition plan to submit for marketplace review."
                        }
                        actionLabel={!search ? "Create Public Plan" : undefined}
                        onAction={!search ? openNewDesigner : undefined}
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPlans.map((plan) => {
                    const badge = planStatusProps(plan.status);
                    return (
                      <TableRow key={plan.id}>
                        <TableCell className="font-semibold text-foreground">
                          {plan.title}
                        </TableCell>
                        <TableCell className="capitalize text-muted-foreground">
                          {plan.category}
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums text-brand">
                          {plan.price === 0
                            ? "Free"
                            : formatCurrency(plan.price)}
                        </TableCell>
                        <TableCell>{plan.duration_days} days</TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(plan.created_at)}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={plan.status}
                            label={badge.label}
                            tone={badge.tone}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDesigner(plan)}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Delete ${plan.title}`}
                              className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => setPlanToDelete(plan)}
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={planToDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPlanToDelete(null);
        }}
        title="Delete marketplace plan?"
        description={
          planToDelete
            ? `Are you sure you want to delete "${planToDelete.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete Plan"
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={() => void confirmDeletePlan()}
      />
    </div>
  );
}
