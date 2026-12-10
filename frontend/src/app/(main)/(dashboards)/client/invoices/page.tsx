"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CreditCard,
  Download,
  Eye,
  FileText,
  Receipt,
  Search,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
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
import {
  getClientInvoices,
  getInvoiceDetail,
  type ClientInvoice,
} from "@/lib/client";
import { printClientReceipt } from "@/lib/pdfReceipt";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatSnakeLabel,
} from "@/lib/formatters";

function getServiceLabel(itemType: string): string {
  switch (itemType) {
    case "consultation_advice":
      return "Consultation (Advice)";
    case "consultation_custom":
      return "Consultation + Plan";
    case "plan":
      return "Meal Plan";
    default:
      return formatSnakeLabel(itemType);
  }
}

export default function InvoicePage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invoices, setInvoices] = useState<ClientInvoice[]>([]);
  const [query, setQuery] = useState("");
  const [selectedInvoice, setSelectedInvoice] = useState<ClientInvoice | null>(
    null,
  );
  const [invoiceDetail, setInvoiceDetail] = useState<ClientInvoice | null>(
    null,
  );
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadInvoices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getClientInvoices();
      setInvoices(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to fetch invoices", err);
      setError(
        "Failed to load your invoices. Please check your connection and try again.",
      );
      toast.error("Failed to load invoices");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices
      .filter(
        (invoice) =>
          !q ||
          invoice.transaction_number.toLowerCase().includes(q) ||
          getServiceLabel(invoice.item_type).toLowerCase().includes(q),
      )
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      );
  }, [invoices, query]);

  const handleViewDetails = async (invoice: ClientInvoice) => {
    setSelectedInvoice(invoice);
    setInvoiceDetail(null);
    setDetailsLoading(true);
    try {
      const data = await getInvoiceDetail(invoice.id);
      setInvoiceDetail(data);
    } catch (err) {
      console.error("Failed to fetch invoice details", err);
      setInvoiceDetail(invoice);
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <PageHeader
        title="My Invoices"
        description="View your SVMB payment history and download PDF receipts."
        action={
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search invoices by transaction number"
              className="pl-9"
              placeholder="Search transaction #..."
            />
          </div>
        }
      />

      {loading ? (
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Transaction #</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableSkeletonRows columns={5} rows={5} />
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : error && invoices.length === 0 ? (
        <ErrorState
          title="Could not load invoices"
          message={error}
          onRetry={() => void loadInvoices()}
        />
      ) : filteredInvoices.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" aria-hidden="true" />}
          title={
            query ? "No matching invoices" : "No invoices yet"
          }
          description={
            query
              ? "Try a different transaction number or clear your search."
              : "Your receipts will appear here after you purchase a consultation, meal plan, or Pro subscription."
          }
          actionLabel={query ? "Clear Search" : undefined}
          onAction={query ? () => setQuery("") : undefined}
        />
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="space-y-3 sm:hidden">
            {filteredInvoices.map((invoice) => (
              <Card key={invoice.id} className="shadow-xs">
                <CardContent className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        {invoice.transaction_number}
                      </p>
                      <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                        {formatCurrency(invoice.total_paid)}
                      </p>
                    </div>
                    <StatusBadge
                      status="info"
                      label={getServiceLabel(invoice.item_type)}
                    />
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                    <span>{formatDate(invoice.created_at)}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleViewDetails(invoice)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      View Receipt
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Desktop Table */}
          <Card className="hidden overflow-hidden shadow-xs sm:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 hover:bg-muted/40">
                    <TableHead>Transaction #</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Amount Paid</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="font-mono text-xs text-foreground">
                        {invoice.transaction_number}
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          status="info"
                          label={getServiceLabel(invoice.item_type)}
                        />
                      </TableCell>
                      <TableCell className="font-semibold tabular-nums text-foreground">
                        {formatCurrency(invoice.total_paid)}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(invoice.created_at)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleViewDetails(invoice)}
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Radix Invoice Detail Dialog */}
      <Dialog
        open={Boolean(selectedInvoice)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedInvoice(null);
            setInvoiceDetail(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-brand">
                <Receipt className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <DialogTitle>Receipt Details</DialogTitle>
                <DialogDescription className="truncate font-mono text-xs">
                  #{selectedInvoice?.transaction_number}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {detailsLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-20 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            </div>
          ) : invoiceDetail ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-brand/25 bg-brand/5 p-5 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Total Paid
                </p>
                <p className="mt-1 font-display text-4xl font-bold tabular-nums text-foreground">
                  {formatCurrency(invoiceDetail.total_paid ?? 0)}
                </p>
                <div className="mt-2.5 flex justify-center">
                  <StatusBadge
                    status="paid"
                    label={getServiceLabel(invoiceDetail.item_type)}
                  />
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Calendar className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    Date Issued
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {formatDateTime(invoiceDetail.created_at)}
                  </dd>
                </div>

                <div className="rounded-lg border border-border bg-muted/30 p-3">
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <User className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    Provider
                  </dt>
                  <dd className="mt-1 font-medium text-foreground">
                    {invoiceDetail.nutritionist_username || "SVMB Platform"}
                  </dd>
                </div>

                <div className="rounded-lg border border-border bg-muted/30 p-3 sm:col-span-2">
                  <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <CreditCard className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
                    Transaction Reference
                  </dt>
                  <dd className="mt-1 break-all font-mono text-xs text-foreground">
                    {invoiceDetail.transaction_number}
                  </dd>
                </div>
              </dl>
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSelectedInvoice(null);
                setInvoiceDetail(null);
              }}
            >
              Close
            </Button>
            <Button
              type="button"
              disabled={detailsLoading || !(invoiceDetail || selectedInvoice)}
              onClick={() => {
                const target = invoiceDetail || selectedInvoice;
                if (target) printClientReceipt(target);
              }}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download PDF Receipt
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
