"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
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
import { formatDate } from "@/lib/formatters";
import {
  getAdminInquiries,
  respondToInquiry,
  type InquiryTicket,
} from "@/lib/admin";

type TicketFilter = "all" | "open" | "resolved";

export default function AdminInquiriesPage() {
  const [tickets, setTickets] = useState<InquiryTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<TicketFilter>("all");

  const [selected, setSelected] = useState<InquiryTicket | null>(null);
  const [adminResponse, setAdminResponse] = useState("");
  const [responseError, setResponseError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminInquiries();
      setTickets(Array.isArray(data) ? data : []);
    } catch {
      setError("We couldn't load support inquiries. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const filteredTickets = useMemo(() => {
    if (filter === "all") return tickets;
    return tickets.filter((t) => t.status === filter);
  }, [tickets, filter]);

  const openTicket = (ticket: InquiryTicket) => {
    setSelected(ticket);
    setAdminResponse(ticket.admin_response ?? "");
    setResponseError(null);
  };

  const closeTicket = () => {
    setSelected(null);
    setAdminResponse("");
    setResponseError(null);
  };

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const trimmed = adminResponse.trim();
    if (!trimmed) {
      setResponseError("Please write a response before marking this inquiry resolved.");
      return;
    }

    setResponseError(null);
    setSubmitting(true);
    try {
      await respondToInquiry(selected.id, trimmed);
      setTickets((prev) =>
        prev.map((ticket) =>
          ticket.id === selected.id
            ? {
                ...ticket,
                status: "resolved",
                admin_response: trimmed,
              }
            : ticket,
        ),
      );
      toast.success("Response saved and inquiry marked resolved.");
      closeTicket();
    } catch {
      toast.error("Could not resolve this inquiry. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-10">
      <PageHeader
        title="Support Inquiries"
        description="Review user tickets, reply to open questions, and mark issues resolved."
      />

      <div
        className="flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Filter support inquiries by status"
      >
        {(
          [
            { id: "all", label: `All (${tickets.length})` },
            {
              id: "open",
              label: `Open (${tickets.filter((t) => t.status === "open").length})`,
            },
            {
              id: "resolved",
              label: `Resolved (${tickets.filter((t) => t.status === "resolved").length})`,
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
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

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title="Could not load support inquiries"
          message={error}
          onRetry={() => void loadTickets()}
        />
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="h-6 w-6" aria-hidden="true" />}
          title="No inquiries found"
          description={
            filter === "open"
              ? "Every support ticket has been answered."
              : "User support submissions will appear here."
          }
        />
      ) : (
        <div className="grid gap-4">
          {filteredTickets.map((ticket) => (
            <Card key={ticket.id} className="border-border shadow-xs">
              <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
                <div className="min-w-0">
                  <CardTitle className="text-base leading-snug">
                    {ticket.subject}
                  </CardTitle>
                  {ticket.created_at ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Submitted {formatDate(ticket.created_at)}
                    </p>
                  ) : null}
                </div>
                <StatusBadge
                  status={ticket.status}
                  label={ticket.status === "open" ? "Open" : "Resolved"}
                  tone={ticket.status === "open" ? "warning" : "success"}
                />
              </CardHeader>

              <CardContent className="space-y-4">
                <p className="line-clamp-2 text-sm text-muted-foreground">
                  {ticket.message}
                </p>
                {ticket.admin_response ? (
                  <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      Response:{" "}
                    </span>
                    <span className="line-clamp-1">{ticket.admin_response}</span>
                  </div>
                ) : null}
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openTicket(ticket)}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    {ticket.status === "open" ? "Review & Reply" : "View Ticket"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Ticket Detail Dialog */}
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !submitting) closeTicket();
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
          data-lenis-prevent
        >
          <form onSubmit={handleResolve}>
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 pr-6">
                <DialogTitle>Inquiry Details</DialogTitle>
                {selected ? (
                  <StatusBadge
                    status={selected.status}
                    label={selected.status === "open" ? "Open" : "Resolved"}
                    tone={selected.status === "open" ? "warning" : "success"}
                  />
                ) : null}
              </div>
              <DialogDescription>
                Review the user&apos;s message and send an administrative reply.
              </DialogDescription>
            </DialogHeader>

            {selected ? (
              <div className="space-y-5 py-5">
                <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-4">
                  <h3 className="text-base font-semibold text-foreground">
                    {selected.subject}
                  </h3>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {selected.message}
                  </p>
                </div>

                {selected.status === "resolved" && selected.admin_response ? (
                  <div className="space-y-1.5 rounded-xl border border-success/30 bg-success/5 p-4 text-sm">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Recorded Admin Response
                    </p>
                    <p className="whitespace-pre-wrap leading-relaxed text-foreground">
                      {selected.admin_response}
                    </p>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="inquiry-admin-response">
                    {selected.status === "resolved"
                      ? "Update Response"
                      : "Admin Response"}
                  </Label>
                  <Textarea
                    id="inquiry-admin-response"
                    rows={5}
                    value={adminResponse}
                    onChange={(e) => {
                      setAdminResponse(e.target.value);
                      if (responseError) setResponseError(null);
                    }}
                    placeholder="Write a clear response for this support ticket..."
                    aria-invalid={Boolean(responseError)}
                  />
                  {responseError ? (
                    <p
                      className="text-xs font-medium text-destructive"
                      role="alert"
                    >
                      {responseError}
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
                onClick={closeTicket}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting || !adminResponse.trim()}
                isLoading={submitting}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {selected?.status === "resolved"
                  ? "Update Resolution"
                  : "Send & Mark Resolved"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
