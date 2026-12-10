"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, FileCheck2, UserCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TableSkeletonRows } from "@/components/ui/TableSkeleton";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  approveNutritionist,
  getNutritionistDetail,
  getPendingNutritionists,
  rejectNutritionist,
  type PendingNutritionist,
} from "@/lib/admin";
import { resolveApiUrl } from "@/lib/api";
import { formatCurrency, formatDateTime } from "@/lib/formatters";

export default function AdminApprovalsPage() {
  const [records, setRecords] = useState<PendingNutritionist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<PendingNutritionist | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionError, setRejectionError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<
    "approve" | "reject" | null
  >(null);
  const [submitting, setSubmitting] = useState(false);

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getPendingNutritionists();
      setRecords(Array.isArray(data) ? data : []);
    } catch {
      setError(
        "We couldn't load pending nutritionist applications. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const openReview = async (item: PendingNutritionist) => {
    setSelected(item);
    setRejectionReason("");
    setRejectionError(null);
    setPendingAction(null);
    setDetailsLoading(true);
    try {
      const data = await getNutritionistDetail(item.nutritionist_id);
      setSelected(data);
    } catch {
      // Keep summary record in modal and warn lightly
      toast.error("Some applicant details could not be loaded.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeReview = () => {
    setSelected(null);
    setRejectionReason("");
    setRejectionError(null);
    setPendingAction(null);
  };

  const handleRequestReject = () => {
    if (!rejectionReason.trim()) {
      setRejectionError("Please provide a reason before rejecting this applicant.");
      return;
    }
    setRejectionError(null);
    setPendingAction("reject");
  };

  const confirmDecision = async () => {
    if (!selected || !pendingAction) return;
    setSubmitting(true);
    try {
      if (pendingAction === "approve") {
        await approveNutritionist(selected.nutritionist_id);
        toast.success(`${selected.username} approved as a verified nutritionist.`);
      } else {
        await rejectNutritionist(
          selected.nutritionist_id,
          rejectionReason.trim(),
        );
        toast.success(`Application from ${selected.username} rejected.`);
      }
      setRecords((prev) =>
        prev.filter((r) => r.nutritionist_id !== selected.nutritionist_id),
      );
      closeReview();
    } catch {
      toast.error(
        pendingAction === "approve"
          ? "Could not approve this application. Please retry."
          : "Could not reject this application. Please retry.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Nutritionist Approvals"
        description="Verify credentials, review submitted documents, and approve or reject specialist applications."
      />

      {error ? (
        <ErrorState
          title="Could not load pending applications"
          message={error}
          onRetry={() => void loadApplications()}
        />
      ) : (
        <Card className="overflow-hidden border-border shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Pending Applications ({records.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 sm:p-6 sm:pt-0">
            {/* Mobile Cards */}
            <div className="divide-y divide-border md:hidden">
              {loading ? (
                <div className="space-y-3 p-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-xl" />
                  ))}
                </div>
              ) : records.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<UserCheck className="h-6 w-6" aria-hidden="true" />}
                    title="No pending applications"
                    description="All nutritionist applications have been reviewed."
                  />
                </div>
              ) : (
                records.map((item) => (
                  <div key={item.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {item.username}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {item.email}
                        </p>
                      </div>
                      <StatusBadge
                        status={item.approval_status || "pending"}
                        label="Pending"
                        tone="warning"
                      />
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>{item.specialization_name || "No specialization"}</span>
                      <span>
                        {item.years_experience != null
                          ? `${item.years_experience} yrs exp`
                          : "Experience N/A"}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => void openReview(item)}
                    >
                      <FileCheck2 className="h-4 w-4" aria-hidden="true" />
                      Review Application
                    </Button>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Applicant</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Specialization</TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>Certification Ref</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableSkeletonRows columns={6} rows={4} />
                  ) : records.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10">
                        <EmptyState
                          icon={<UserCheck className="h-6 w-6" aria-hidden="true" />}
                          title="No pending applications"
                          description="New nutritionist applications will appear here for verification."
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    records.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="font-semibold text-foreground">
                          {item.username}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {item.email}
                        </TableCell>
                        <TableCell>
                          {item.specialization_name || "Not specified"}
                        </TableCell>
                        <TableCell>
                          {item.years_experience != null
                            ? `${item.years_experience} yrs`
                            : "Not specified"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {item.certification_ref || "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => void openReview(item)}
                          >
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Applicant Review Dialog */}
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) closeReview();
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
          data-lenis-prevent
        >
          <DialogHeader>
            <DialogTitle>Applicant Review</DialogTitle>
            <DialogDescription>
              Inspect submitted details and certification before making a
              decision.
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : selected ? (
            <div className="space-y-5 py-2">
              <dl className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-muted/20 p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Username
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {selected.username}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Email
                  </dt>
                  <dd className="mt-1 break-all font-medium text-foreground">
                    {selected.email}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Country
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {selected.country_name || "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Languages
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {selected.languages?.length
                      ? selected.languages.join(", ")
                      : "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Specialization
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {selected.specialization_name || "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Experience
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {selected.years_experience != null
                      ? `${selected.years_experience} ${selected.years_experience === 1 ? "year" : "years"}`
                      : "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Consultation Rate
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {selected.consultation_price != null
                      ? formatCurrency(selected.consultation_price)
                      : "Not specified"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Submitted
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {formatDateTime(selected.created_at)}
                  </dd>
                </div>

                <div className="border-t border-border pt-3 sm:col-span-2">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Professional Bio
                  </dt>
                  <dd className="mt-1 whitespace-pre-wrap leading-relaxed text-foreground">
                    {selected.bio || "No biography provided."}
                  </dd>
                </div>

                <div className="space-y-2 border-t border-border pt-3 sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Certification Reference
                    </dt>
                    <dd className="rounded bg-muted px-2 py-0.5 font-mono text-xs font-medium text-foreground">
                      {selected.certification_ref || "Not provided"}
                    </dd>
                  </div>

                  {selected.cert_image_url ? (
                    <a
                      href={resolveApiUrl(selected.cert_image_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:underline"
                    >
                      Open Certification Document
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  ) : null}
                </div>
              </dl>

              <div className="space-y-2">
                <Label htmlFor="applicant-rejection-reason">
                  Rejection Reason{" "}
                  <span className="font-normal text-muted-foreground">
                    (required if rejecting)
                  </span>
                </Label>
                <Input
                  id="applicant-rejection-reason"
                  value={rejectionReason}
                  onChange={(e) => {
                    setRejectionReason(e.target.value);
                    if (rejectionError) setRejectionError(null);
                  }}
                  placeholder="Explain what needs correction or why the application cannot be approved..."
                  aria-invalid={Boolean(rejectionError)}
                />
                {rejectionError ? (
                  <p className="text-xs font-medium text-destructive" role="alert">
                    {rejectionError}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          <DialogFooter className="gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={closeReview}
            >
              Close
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={submitting || detailsLoading}
              className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={handleRequestReject}
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              Reject
            </Button>
            <Button
              type="button"
              disabled={submitting || detailsLoading}
              onClick={() => setPendingAction("approve")}
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Approve Applicant
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={pendingAction !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) setPendingAction(null);
        }}
        title={
          pendingAction === "approve"
            ? "Approve nutritionist application?"
            : "Reject nutritionist application?"
        }
        description={
          pendingAction === "approve"
            ? `Approve ${selected?.username ?? "this applicant"} so they can publish plans and accept client consultations on SVMB.`
            : `Reject ${selected?.username ?? "this applicant"} with reason: "${rejectionReason.trim()}".`
        }
        confirmLabel={
          pendingAction === "approve" ? "Approve" : "Reject Application"
        }
        variant={pendingAction === "reject" ? "destructive" : "default"}
        isLoading={submitting}
        onConfirm={() => void confirmDecision()}
      />
    </div>
  );
}
