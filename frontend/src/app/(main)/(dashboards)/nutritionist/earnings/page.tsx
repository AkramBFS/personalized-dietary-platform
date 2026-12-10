"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BadgePercent,
  Calendar,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  Info,
  Loader2,
  Receipt,
  TrendingUp,
  User,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/Button";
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
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  getNutritionistEarnings,
  groupTransactionsByMonth,
  type NutritionistEarningsSummary,
  type NutritionistEarningsTransaction,
} from "@/lib/nutritionist";
import {
  getInvoiceDetail,
  getNutritionistInvoices,
  type NutritionistInvoice,
} from "@/lib/api";
import { printNutritionistStatement } from "@/lib/pdfReceipt";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatSnakeLabel,
} from "@/lib/formatters";

const DEFAULT_COMMISSION_RATE = 20;

function serviceBadge(service: string) {
  switch (service) {
    case "consultation_advice":
      return (
        <Badge variant="outline" className="border-brand/30 bg-brand/10 text-brand">
          Advice Session
        </Badge>
      );
    case "consultation_custom":
      return (
        <Badge
          variant="outline"
          className="border-border bg-accent text-foreground"
        >
          Custom Plan Session
        </Badge>
      );
    case "plan":
      return (
        <Badge variant="outline" className="border-success/30 bg-success/10 text-success">
          Plan Sale
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="text-muted-foreground">
          {formatSnakeLabel(service)}
        </Badge>
      );
  }
}

const ChartTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-card p-3 text-sm text-card-foreground shadow-lg">
      <p className="mb-1.5 font-semibold">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="flex justify-between gap-6">
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-semibold tabular-nums">
            {formatCurrency(entry.value)}
          </span>
        </p>
      ))}
    </div>
  );
};

export default function EarningsPage() {
  const [earnings, setEarnings] =
    useState<NutritionistEarningsSummary | null>(null);
  const [invoices, setInvoices] = useState<NutritionistInvoice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedInvoice, setSelectedInvoice] =
    useState<NutritionistInvoice | null>(null);
  const [invoiceDetail, setInvoiceDetail] =
    useState<NutritionistInvoice | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [earningsData, invoicesData] = await Promise.all([
        getNutritionistEarnings(),
        getNutritionistInvoices(),
      ]);
      setEarnings(earningsData);
      setInvoices(Array.isArray(invoicesData) ? invoicesData : []);
    } catch {
      setError("We couldn't load your earnings data right now. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleViewDetails = async (invoice: NutritionistInvoice) => {
    setSelectedInvoice(invoice);
    setInvoiceDetail(null);
    setDetailsLoading(true);
    try {
      const data = await getInvoiceDetail(invoice.id);
      setInvoiceDetail(data);
    } catch {
      setInvoiceDetail(invoice);
    } finally {
      setDetailsLoading(false);
    }
  };

  const monthlyIncome = useMemo(() => {
    if (!invoices.length) return [];
    const normalized: NutritionistEarningsTransaction[] = invoices.map((inv) => ({
      transaction_number: inv.transaction_number,
      total_paid: inv.total_paid ?? 0,
      net_earnings: inv.net_earnings ?? 0,
      item_type: (inv.item_type as NutritionistEarningsTransaction["item_type"]) || "plan",
      created_at: inv.created_at,
    }));
    return groupTransactionsByMonth(normalized);
  }, [invoices]);

  const effectiveCommissionRate = useMemo(() => {
    if (earnings && earnings.total_gross > 0) {
      return Math.round((earnings.total_commission / earnings.total_gross) * 100);
    }
    return DEFAULT_COMMISSION_RATE;
  }, [earnings]);

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand" />
      </div>
    );
  }

  if (error || !earnings) {
    return (
      <div className="mx-auto max-w-6xl py-8">
        <ErrorState
          title="Could not load earnings"
          message={error || "Earnings data is currently unavailable."}
          onRetry={() => void loadData()}
        />
      </div>
    );
  }

  const detailRate =
    invoiceDetail?.commission_rate ?? effectiveCommissionRate;
  const detailGross = invoiceDetail?.total_paid ?? 0;
  const detailNet = invoiceDetail?.net_earnings ?? 0;
  const detailFee = Math.max(0, detailGross - detailNet);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-10">
      <PageHeader
        title="Earnings & Statements"
        description="Track consultation and marketplace revenue, platform fees, and downloadable statements."
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-border shadow-xs">
          <CardContent className="flex items-start gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Total Net Earnings
              </p>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {formatCurrency(earnings.total_net)}
              </p>
              <p className="text-xs text-muted-foreground">
                After {effectiveCommissionRate}% platform commission
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs">
          <CardContent className="flex items-start gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground">
              <TrendingUp className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Gross Revenue (All-Time)
              </p>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {formatCurrency(earnings.total_gross)}
              </p>
              <p className="text-xs text-muted-foreground">
                Before platform fees
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border shadow-xs sm:col-span-2 lg:col-span-1">
          <CardContent className="flex items-start gap-4 p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
              <BadgePercent className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Platform Commission
              </p>
              <p className="text-2xl font-bold tabular-nums text-foreground">
                {formatCurrency(earnings.total_commission)}
              </p>
              <p className="text-xs font-medium text-warning">
                {effectiveCommissionRate}% SVMB service fee
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Income Chart */}
      <Card className="border-border shadow-xs">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Monthly Revenue</CardTitle>
          <CardDescription>
            Gross client payments compared with your net earnings per month.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {monthlyIncome.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-6 w-6" aria-hidden="true" />}
              title="No revenue chart data yet"
              description="Once clients purchase your consultations or meal plans, monthly totals will appear here."
            />
          ) : (
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyIncome}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--border)"
                    className="opacity-50"
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip
                    content={<ChartTooltip />}
                    cursor={{ fill: "var(--muted)", fillOpacity: 0.4 }}
                  />
                  <Legend
                    verticalAlign="top"
                    align="right"
                    iconType="circle"
                    iconSize={8}
                    wrapperStyle={{
                      fontSize: 12,
                      paddingBottom: 12,
                    }}
                  />
                  <Bar
                    dataKey="gross"
                    name="Gross"
                    fill="var(--muted-foreground)"
                    fillOpacity={0.45}
                    radius={[6, 6, 0, 0]}
                    barSize={24}
                  />
                  <Bar
                    dataKey="net"
                    name="Net Earnings"
                    fill="var(--brand)"
                    radius={[6, 6, 0, 0]}
                    barSize={24}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payout Info Notice (replaces fabricated mockPayouts table) */}
      <div className="flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-brand"
          aria-hidden="true"
        />
        <p className="text-muted-foreground">
          <span className="font-semibold text-foreground">
            Payout disbursements:{" "}
          </span>
          Bank transfers and payout schedules are coordinated directly with SVMB
          operations. Download any transaction statement below for your
          accounting records.
        </p>
      </div>

      {/* Transactions */}
      <Card className="overflow-hidden border-border shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Transactions</CardTitle>
          <CardDescription>
            {invoices.length} recorded transaction
            {invoices.length === 1 ? "" : "s"}
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0 sm:p-6 sm:pt-0">
          {/* Mobile Cards */}
          <div className="divide-y divide-border md:hidden">
            {invoices.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Receipt className="h-6 w-6" aria-hidden="true" />}
                  title="No transactions yet"
                  description="Completed consultations and marketplace plan sales will appear here."
                />
              </div>
            ) : (
              invoices.map((invoice) => (
                <div key={invoice.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">
                        {invoice.client_username
                          ? `@${invoice.client_username}`
                          : "Client"}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {invoice.transaction_number}
                      </p>
                    </div>
                    <p className="shrink-0 font-bold tabular-nums text-brand">
                      +{formatCurrency(invoice.net_earnings ?? 0)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {serviceBadge(invoice.item_type)}
                      <span className="text-xs text-muted-foreground">
                        {formatDate(invoice.created_at)}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleViewDetails(invoice)}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      Statement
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
                  <TableHead>Date</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead className="text-right">Net Earnings</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10">
                      <EmptyState
                        icon={<Receipt className="h-6 w-6" aria-hidden="true" />}
                        title="No transactions yet"
                        description="Completed consultations and marketplace plan sales will appear here."
                      />
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((invoice) => (
                    <TableRow key={invoice.id}>
                      <TableCell className="text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatDateTime(invoice.created_at)}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {invoice.transaction_number}
                      </TableCell>
                      <TableCell className="font-semibold text-foreground">
                        {invoice.client_username
                          ? `@${invoice.client_username}`
                          : "—"}
                      </TableCell>
                      <TableCell>{serviceBadge(invoice.item_type)}</TableCell>
                      <TableCell className="text-right font-bold tabular-nums text-brand">
                        +{formatCurrency(invoice.net_earnings ?? 0)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => void handleViewDetails(invoice)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          View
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

      {/* Invoice Detail Dialog */}
      <Dialog
        open={selectedInvoice !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedInvoice(null);
            setInvoiceDetail(null);
          }
        }}
      >
        <DialogContent
          className="max-h-[90vh] max-w-lg overflow-y-auto"
          data-lenis-prevent
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-brand" aria-hidden="true" />
              Earning Statement
            </DialogTitle>
            <DialogDescription className="font-mono text-xs">
              #{selectedInvoice?.transaction_number}
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="space-y-4 py-4">
              <Skeleton className="h-24 w-full rounded-xl" />
              <div className="grid grid-cols-2 gap-3">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : invoiceDetail ? (
            <div className="space-y-5 py-2">
              <div className="rounded-xl border border-brand/20 bg-brand/5 p-5 text-center">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand">
                  Your Net Earnings
                </p>
                <p className="mt-1 text-4xl font-bold tabular-nums text-foreground">
                  {formatCurrency(detailNet)}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-muted/30 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    Date Issued
                  </p>
                  <p className="mt-1 text-sm font-medium text-foreground">
                    {formatDateTime(invoiceDetail.created_at)}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    Service
                  </p>
                  <div className="mt-1">
                    {serviceBadge(invoiceDetail.item_type)}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <CreditCard className="h-3 w-3" aria-hidden="true" />
                    Reference
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-foreground">
                    {invoiceDetail.transaction_number}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-muted/30 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    <User className="h-3 w-3" aria-hidden="true" />
                    Client
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    @{invoiceDetail.client_username || "Unknown"}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-border bg-muted/20 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Gross Payment
                  </span>
                  <span className="font-medium tabular-nums">
                    {formatCurrency(detailGross)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Platform Fee ({detailRate}%)
                  </span>
                  <span className="font-medium tabular-nums text-destructive">
                    -{formatCurrency(detailFee)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-2.5">
                  <span className="font-semibold text-foreground">
                    Net Earning
                  </span>
                  <span className="text-base font-bold tabular-nums text-brand">
                    {formatCurrency(detailNet)}
                  </span>
                </div>
              </div>
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:justify-between">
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
            {invoiceDetail ? (
              <Button
                type="button"
                onClick={() => printNutritionistStatement(invoiceDetail)}
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download Statement
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
