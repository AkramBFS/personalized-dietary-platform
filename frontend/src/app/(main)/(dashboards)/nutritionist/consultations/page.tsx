"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, Clock, Search, Video } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { TableSkeletonRows } from "@/components/ui/TableSkeleton";
import {
  ConsultationDetailDialog,
  getConsultationStatusLabel,
  getConsultationStatusTone,
} from "@/components/nutritionist/ConsultationDetailDialog";
import {
  getNutritionistConsultations,
  type NutritionistConsultation,
} from "@/lib/nutritionist";
import {
  formatDate,
  formatSnakeLabel,
  formatTimeString,
} from "@/lib/formatters";

type FilterStatus = "all" | "upcoming" | "finished" | "cancelled";

export default function ConsultationsPage() {
  const [consultations, setConsultations] = useState<
    NutritionistConsultation[]
  >([]);
  const [selected, setSelected] = useState<NutritionistConsultation | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");

  const loadConsultations = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const payload = await getNutritionistConsultations();
      setConsultations(Array.isArray(payload) ? payload : []);
    } catch {
      setError("We couldn't load your consultations right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConsultations();
  }, [loadConsultations]);

  const filteredConsultations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return consultations.filter((item) => {
      const matchesStatus =
        statusFilter === "all"
          ? true
          : statusFilter === "upcoming"
            ? item.status === "scheduled" || item.status === "notified"
            : item.status === statusFilter;
      const matchesQuery =
        !q || (item.client_username || "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [consultations, statusFilter, search]);

  const handleUpdated = (updated: NutritionistConsultation) => {
    setConsultations((prev) =>
      prev.map((row) => (row.id === updated.id ? updated : row)),
    );
    setSelected(updated);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Consultations"
        description="Manage booked client sessions, share video meeting links, and record clinical notes."
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Filter consultations by status"
        >
          {(
            [
              { id: "all", label: "All" },
              { id: "upcoming", label: "Upcoming" },
              { id: "finished", label: "Completed" },
              { id: "cancelled", label: "Cancelled" },
            ] as const
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  active
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by client name..."
            className="pl-9"
          />
        </div>
      </div>

      {error ? (
        <ErrorState
          title="Could not load consultations"
          message={error}
          onRetry={() => void loadConsultations()}
        />
      ) : (
        <Card className="overflow-hidden border-border shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Appointments</CardTitle>
            <CardDescription>
              Open any session to manage meeting links, status, and follow-up
              notes.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0 sm:p-6 sm:pt-0">
            {/* Mobile Stacked Cards */}
            <div className="divide-y divide-border md:hidden">
              {isLoading ? (
                <div className="space-y-3 p-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-24 animate-pulse rounded-xl bg-muted"
                    />
                  ))}
                </div>
              ) : filteredConsultations.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={<Calendar className="h-6 w-6" aria-hidden="true" />}
                    title="No consultations found"
                    description={
                      search || statusFilter !== "all"
                        ? "Try adjusting your search or filter."
                        : "Booked client sessions will appear here."
                    }
                  />
                </div>
              ) : (
                filteredConsultations.map((consultation) => (
                  <div key={consultation.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {consultation.client_username || "Client"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatSnakeLabel(consultation.consultation_type)}
                        </p>
                      </div>
                      <StatusBadge
                        status={consultation.status}
                        label={getConsultationStatusLabel(consultation.status)}
                        tone={getConsultationStatusTone(consultation.status)}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDate(consultation.appointment_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatTimeString(consultation.start_time)} –{" "}
                        {formatTimeString(consultation.end_time)}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setSelected(consultation)}
                    >
                      Open Workspace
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
                    <TableHead>Client</TableHead>
                    <TableHead>Session Type</TableHead>
                    <TableHead>Date &amp; Time</TableHead>
                    <TableHead>Meeting Link</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableSkeletonRows columns={6} rows={5} />
                  ) : filteredConsultations.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10">
                        <EmptyState
                          icon={<Calendar className="h-6 w-6" aria-hidden="true" />}
                          title="No consultations found"
                          description={
                            search || statusFilter !== "all"
                              ? "Try clearing your search or choosing another status."
                              : "Booked client appointments will appear here."
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredConsultations.map((consultation) => (
                      <TableRow key={consultation.id}>
                        <TableCell className="font-semibold text-foreground">
                          {consultation.client_username || "Client"}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatSnakeLabel(consultation.consultation_type)}
                        </TableCell>
                        <TableCell className="text-sm">
                          <div className="font-medium text-foreground">
                            {formatDate(consultation.appointment_date)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {formatTimeString(consultation.start_time)} –{" "}
                            {formatTimeString(consultation.end_time)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {consultation.zoom_link ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
                              <Video className="h-3.5 w-3.5" aria-hidden="true" />
                              Link set
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Not added
                            </span>
                          )}
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            status={consultation.status}
                            label={getConsultationStatusLabel(
                              consultation.status,
                            )}
                            tone={getConsultationStatusTone(consultation.status)}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelected(consultation)}
                          >
                            Open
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

      <ConsultationDetailDialog
        consultation={selected}
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        onConsultationUpdated={handleUpdated}
      />
    </div>
  );
}
