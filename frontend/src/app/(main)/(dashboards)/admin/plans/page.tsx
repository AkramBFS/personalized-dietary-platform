"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Archive, Check, Eye, FileText, Search, X } from "lucide-react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/use-debounce";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TableSkeletonRows } from "@/components/ui/TableSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { formatCurrency, formatDate } from "@/lib/formatters";
import {
  approvePlan,
  archivePlan,
  getModerationPlans,
  getPlanDetail,
  rejectPlan,
  type ModerationPlan,
} from "@/lib/admin";
import {
  getMarketplacePlanDetail,
  getMarketplacePlans,
} from "@/lib/api";

interface AdminPlanRow {
  id: number;
  title: string;
  plan_type?: string;
  status?: string;
  price: number;
  category?: string;
  created_at?: string;
}

interface PlanMealSummary {
  name?: string;
  calories?: number;
}

interface PlanDaySummary {
  day_index: number;
  instructions?: string;
  breakfast?: PlanMealSummary;
  lunch?: PlanMealSummary;
  dinner?: PlanMealSummary;
  snacks?: PlanMealSummary;
}

interface PlanDetailRecord {
  id: number;
  title?: string;
  plan_type?: string;
  price?: number;
  creator?: string;
  nutritionist_username?: string;
  description?: string;
  content?: string;
  content_json?: PlanDaySummary[];
}

function formatPlanType(type?: string): string {
  if (!type) return "Public";
  return type.replace(/-/g, " ");
}

function AdminPlansTable({
  plans,
  loading,
  dateColumnLabel,
  emptyTitle,
  emptyDescription,
  isPendingTab,
  onView,
  onRequestArchive,
}: {
  plans: AdminPlanRow[];
  loading: boolean;
  dateColumnLabel: string;
  emptyTitle: string;
  emptyDescription: string;
  isPendingTab?: boolean;
  onView: (plan: AdminPlanRow) => void;
  onRequestArchive?: (plan: AdminPlanRow) => void;
}) {
  return (
    <>
      {/* Mobile Cards */}
      <div className="divide-y divide-border md:hidden">
        {loading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileText className="h-6 w-6" aria-hidden="true" />}
              title={emptyTitle}
              description={emptyDescription}
            />
          </div>
        ) : (
          plans.map((plan) => (
            <div key={plan.id} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-foreground">
                    {plan.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {plan.created_at ? formatDate(plan.created_at) : "—"}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-brand">
                  {plan.price === 0 ? "Free" : formatCurrency(plan.price)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline" className="capitalize text-xs">
                  {formatPlanType(plan.plan_type)}
                </Badge>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onView(plan)}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {isPendingTab ? "Review" : "View"}
                  </Button>
                  {onRequestArchive ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => onRequestArchive(plan)}
                    >
                      <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                      Archive
                    </Button>
                  ) : null}
                </div>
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
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>{dateColumnLabel}</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeletonRows columns={5} rows={4} />
            ) : plans.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10">
                  <EmptyState
                    icon={<FileText className="h-6 w-6" aria-hidden="true" />}
                    title={emptyTitle}
                    description={emptyDescription}
                  />
                </TableCell>
              </TableRow>
            ) : (
              plans.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell className="font-semibold text-foreground">
                    {plan.title}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {formatPlanType(plan.plan_type)}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-medium tabular-nums">
                    {plan.price === 0 ? "Free" : formatCurrency(plan.price)}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {plan.created_at ? formatDate(plan.created_at) : "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onView(plan)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        {isPendingTab ? "Review" : "View"}
                      </Button>
                      {onRequestArchive ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => onRequestArchive(plan)}
                        >
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          Archive
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

export default function AdminPlansPage() {
  const [pendingPlans, setPendingPlans] = useState<AdminPlanRow[]>([]);
  const [livePlans, setLivePlans] = useState<AdminPlanRow[]>([]);
  const [seasonalPlans, setSeasonalPlans] = useState<AdminPlanRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  const [selectedPlan, setSelectedPlan] = useState<AdminPlanRow | null>(null);
  const [planDetails, setPlanDetails] = useState<PlanDetailRecord | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [confirmAction, setConfirmAction] = useState<
    | { type: "approve"; plan: AdminPlanRow }
    | { type: "reject"; plan: AdminPlanRow }
    | { type: "archive"; plan: AdminPlanRow }
    | null
  >(null);
  const [rejectionReason, setRejectionReason] = useState(
    "Plan does not meet marketplace standards.",
  );
  const [submitting, setSubmitting] = useState(false);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [moderationPlans, marketplacePayload] = await Promise.all([
        getModerationPlans(),
        getMarketplacePlans({ page_size: 200 }),
      ]);

      const pending: AdminPlanRow[] = (
        Array.isArray(moderationPlans) ? moderationPlans : []
      )
        .filter((p: ModerationPlan) => p.status === "pending")
        .map((p) => ({
          id: p.id,
          title: p.title,
          plan_type: p.plan_type,
          status: p.status,
          price: Number(p.price) || 0,
          category: p.category,
          created_at: p.created_at,
        }));
      setPendingPlans(pending);

      const approved: AdminPlanRow[] = (marketplacePayload?.results ?? []).map(
        (p) => ({
          id: p.id,
          title: p.title,
          plan_type: p.plan_type,
          status: "approved",
          price: Number(p.price) || 0,
          category: p.category,
          created_at: p.created_at,
        }),
      );

      setLivePlans(approved.filter((p) => p.category !== "seasonal"));
      setSeasonalPlans(approved.filter((p) => p.category === "seasonal"));
    } catch {
      setError("We couldn't load meal plans right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  const filterBySearch = useCallback(
    (rows: AdminPlanRow[]) => {
      const q = debouncedSearch.trim().toLowerCase();
      if (!q) return rows;
      return rows.filter((p) => (p.title || "").toLowerCase().includes(q));
    },
    [debouncedSearch],
  );

  const filteredPending = useMemo(
    () => filterBySearch(pendingPlans),
    [filterBySearch, pendingPlans],
  );
  const filteredLive = useMemo(
    () => filterBySearch(livePlans),
    [filterBySearch, livePlans],
  );
  const filteredSeasonal = useMemo(
    () => filterBySearch(seasonalPlans),
    [filterBySearch, seasonalPlans],
  );

  const handleViewPlan = async (plan: AdminPlanRow) => {
    setSelectedPlan(plan);
    setPlanDetails(null);
    setDetailsLoading(true);
    try {
      let data: PlanDetailRecord | null = null;
      try {
        data = (await getPlanDetail(plan.id)) as unknown as PlanDetailRecord;
      } catch {
        // Fall back to public marketplace detail when admin endpoint doesn't return live plans
      }
      if (!data) {
        data = (await getMarketplacePlanDetail(
          plan.id,
        )) as unknown as PlanDetailRecord;
      }
      setPlanDetails(data);
    } catch {
      setPlanDetails(null);
      toast.error("Could not load full plan details.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    setSubmitting(true);
    try {
      if (confirmAction.type === "approve") {
        await approvePlan(confirmAction.plan.id);
        const approvedPlan: AdminPlanRow = {
          ...confirmAction.plan,
          status: "approved",
        };
        setPendingPlans((prev) =>
          prev.filter((p) => p.id !== confirmAction.plan.id),
        );
        if (approvedPlan.category === "seasonal") {
          setSeasonalPlans((prev) => [approvedPlan, ...prev]);
        } else {
          setLivePlans((prev) => [approvedPlan, ...prev]);
        }
        setSelectedPlan(null);
        toast.success("Plan approved and published.");
      } else if (confirmAction.type === "reject") {
        const reason =
          rejectionReason.trim() || "Plan does not meet marketplace standards.";
        await rejectPlan(confirmAction.plan.id, reason);
        setPendingPlans((prev) =>
          prev.filter((p) => p.id !== confirmAction.plan.id),
        );
        setSelectedPlan(null);
        toast.success("Plan rejected.");
      } else if (confirmAction.type === "archive") {
        await archivePlan(confirmAction.plan.id);
        setLivePlans((prev) =>
          prev.filter((p) => p.id !== confirmAction.plan.id),
        );
        setSeasonalPlans((prev) =>
          prev.filter((p) => p.id !== confirmAction.plan.id),
        );
        if (selectedPlan?.id === confirmAction.plan.id) {
          setSelectedPlan(null);
        }
        toast.success("Plan archived.");
      }
      setConfirmAction(null);
    } catch {
      toast.error("Action failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Plan Management"
        description="Review submitted meal plans, oversee live marketplace listings, and archive outdated plans."
        action={
          <div className="relative w-full sm:w-64">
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
        }
      />

      {error ? (
        <ErrorState
          title="Could not load plans"
          message={error}
          onRetry={() => void loadPlans()}
        />
      ) : (
        <Tabs defaultValue="pending" className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:max-w-lg">
            <TabsTrigger value="pending">
              Pending ({pendingPlans.length})
            </TabsTrigger>
            <TabsTrigger value="live">
              Live ({livePlans.length})
            </TabsTrigger>
            <TabsTrigger value="seasonal">
              Seasonal ({seasonalPlans.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="mt-4">
            <Card className="overflow-hidden border-border shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Plans Awaiting Review
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 sm:p-6 sm:pt-0">
                <AdminPlansTable
                  plans={filteredPending}
                  loading={loading}
                  dateColumnLabel="Submitted"
                  emptyTitle="No pending plans"
                  emptyDescription={
                    search
                      ? "No pending plans match your search."
                      : "All submitted marketplace plans have been reviewed."
                  }
                  isPendingTab
                  onView={(plan) => void handleViewPlan(plan)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="live" className="mt-4">
            <Card className="overflow-hidden border-border shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Live Marketplace Plans
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0 sm:p-6 sm:pt-0">
                <AdminPlansTable
                  plans={filteredLive}
                  loading={loading}
                  dateColumnLabel="Published"
                  emptyTitle="No live marketplace plans"
                  emptyDescription={
                    search
                      ? "No live plans match your search."
                      : "Approved marketplace plans will appear here."
                  }
                  onView={(plan) => void handleViewPlan(plan)}
                  onRequestArchive={(plan) =>
                    setConfirmAction({ type: "archive", plan })
                  }
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="seasonal" className="mt-4">
            <Card className="overflow-hidden border-border shadow-xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Seasonal Plans</CardTitle>
              </CardHeader>
              <CardContent className="p-0 sm:p-6 sm:pt-0">
                <AdminPlansTable
                  plans={filteredSeasonal}
                  loading={loading}
                  dateColumnLabel="Published"
                  emptyTitle="No seasonal plans"
                  emptyDescription={
                    search
                      ? "No seasonal plans match your search."
                      : "Approved seasonal programs will appear here."
                  }
                  onView={(plan) => void handleViewPlan(plan)}
                  onRequestArchive={(plan) =>
                    setConfirmAction({ type: "archive", plan })
                  }
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {/* Plan Review Dialog */}
      <Dialog
        open={selectedPlan !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedPlan(null);
            setPlanDetails(null);
          }
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-3xl overflow-y-auto"
          data-lenis-prevent
        >
          <DialogHeader>
            <DialogTitle>{selectedPlan?.title || "Plan Review"}</DialogTitle>
            <DialogDescription>
              Inspect pricing, description, and day-by-day meal content.
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-44 w-full rounded-xl" />
            </div>
          ) : planDetails ? (
            <div className="space-y-5 py-2">
              <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-muted/20 p-4 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Type
                  </dt>
                  <dd className="mt-1 font-medium capitalize text-foreground">
                    {formatPlanType(planDetails.plan_type)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Price
                  </dt>
                  <dd className="mt-1 font-semibold tabular-nums text-foreground">
                    {formatCurrency(Number(planDetails.price) || 0)}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Author
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {planDetails.creator ||
                      planDetails.nutritionist_username ||
                      "Nutritionist"}
                  </dd>
                </div>
                <div className="col-span-2 border-t border-border pt-3 sm:col-span-4">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Description
                  </dt>
                  <dd className="mt-1 text-muted-foreground">
                    {planDetails.description || "No description provided."}
                  </dd>
                </div>
              </dl>

              {Array.isArray(planDetails.content_json) &&
              planDetails.content_json.length > 0 ? (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Day-by-Day Plan Content
                  </h3>
                  <div
                    className="max-h-80 space-y-4 overflow-y-auto rounded-xl border border-border bg-muted/30 p-4"
                    data-lenis-prevent
                  >
                    {planDetails.content_json.map((day) => (
                      <div
                        key={day.day_index}
                        className="border-b border-border pb-3 last:border-b-0 last:pb-0"
                      >
                        <h4 className="text-sm font-semibold text-foreground">
                          Day {day.day_index + 1}
                        </h4>
                        {day.instructions ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            {day.instructions}
                          </p>
                        ) : null}
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                          {(
                            [
                              ["Breakfast", day.breakfast],
                              ["Lunch", day.lunch],
                              ["Dinner", day.dinner],
                              ["Snacks", day.snacks],
                            ] as const
                          ).map(([label, meal]) =>
                            meal?.name ? (
                              <div
                                key={label}
                                className="rounded-lg border border-border bg-card p-2.5 text-xs"
                              >
                                <span className="block font-semibold text-brand">
                                  {label}
                                </span>
                                <span className="mt-0.5 block text-foreground">
                                  {meal.name}
                                </span>
                                {meal.calories ? (
                                  <span className="text-[11px] text-muted-foreground">
                                    {meal.calories} kcal
                                  </span>
                                ) : null}
                              </div>
                            ) : null,
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                  {planDetails.content || "No structured meal content available."}
                </div>
              )}
            </div>
          ) : (
            <p className="py-6 text-sm text-muted-foreground">
              Failed to load plan details.
            </p>
          )}

          <DialogFooter className="gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSelectedPlan(null);
                setPlanDetails(null);
              }}
            >
              Close
            </Button>
            {selectedPlan?.status === "pending" ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={submitting || detailsLoading}
                  onClick={() => {
                    setRejectionReason(
                      "Plan does not meet marketplace standards.",
                    );
                    setConfirmAction({ type: "reject", plan: selectedPlan });
                  }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Reject
                </Button>
                <Button
                  type="button"
                  disabled={submitting || detailsLoading}
                  onClick={() =>
                    setConfirmAction({ type: "approve", plan: selectedPlan })
                  }
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Approve
                </Button>
              </>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve / Reject / Archive Confirmation */}
      <ConfirmDialog
        open={confirmAction !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setConfirmAction(null);
        }}
        title={
          confirmAction?.type === "approve"
            ? "Approve and publish plan?"
            : confirmAction?.type === "reject"
              ? "Reject submitted plan?"
              : "Archive marketplace plan?"
        }
        description={
          confirmAction?.type === "approve"
            ? `"${confirmAction.plan.title}" will become visible to clients on the SVMB marketplace.`
            : confirmAction?.type === "reject"
              ? `Provide feedback for why "${confirmAction.plan.title}" was not approved.`
              : `Archiving "${confirmAction?.plan.title ?? "this plan"}" removes it from the public marketplace.`
        }
        confirmLabel={
          confirmAction?.type === "approve"
            ? "Approve Plan"
            : confirmAction?.type === "reject"
              ? "Reject Plan"
              : "Archive Plan"
        }
        variant={
          confirmAction?.type === "approve" ? "default" : "destructive"
        }
        isLoading={submitting}
        onConfirm={() => void executeConfirmedAction()}
      >
        {confirmAction?.type === "reject" ? (
          <div className="space-y-2 pt-2">
            <Label htmlFor="plan-reject-reason">Rejection Reason</Label>
            <Textarea
              id="plan-reject-reason"
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Explain what the nutritionist should update..."
            />
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
