"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Flag,
  MessageSquare,
  ShieldAlert,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { getDashboardStats, type DashboardStats } from "@/lib/admin";

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch {
      setError(
        "We couldn't load platform metrics right now. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-10">
        <PageHeader
          title="Admin Overview"
          description="Platform metrics, approval queues, and moderation workflows."
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-40 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <PageHeader
          title="Admin Overview"
          description="Platform metrics, approval queues, and moderation workflows."
        />
        <ErrorState
          title="Could not load platform statistics"
          message={error || "Dashboard statistics are temporarily unavailable."}
          onRetry={() => void loadStats()}
        />
      </div>
    );
  }

  const pendingApprovals = stats.pending_approvals ?? 0;
  const pendingPlans = stats.pending_plans ?? 0;
  const openInquiries = stats.unresolved_inquiries ?? 0;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 pb-10">
      <PageHeader
        title="Admin Overview"
        description="Monitor platform growth, pending reviews, and open support inquiries."
        action={
          <Button asChild>
            <Link href="/admin/inquiries">
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Review Inquiries
            </Link>
          </Button>
        }
      />

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          title="Total Users"
          value={(stats.total_users ?? 0).toLocaleString()}
          description={`${(stats.total_clients ?? 0).toLocaleString()} registered clients`}
          icon={Users}
          href="/admin/users"
          linkLabel="Manage users →"
        />

        <StatCard
          title="Active Nutritionists"
          value={(stats.total_nutritionists ?? 0).toLocaleString()}
          description="Verified specialists"
          icon={UserCheck}
          href="/admin/users?role=nutritionist"
          linkLabel="View nutritionists →"
        />

        <StatCard
          title="Pending Approvals"
          value={pendingApprovals.toLocaleString()}
          description="Nutritionist applications"
          icon={UserCheck}
          href="/admin/approvals"
          linkLabel="Review queue →"
          badge={<QueueBadge count={pendingApprovals} />}
        />

        <StatCard
          title="Pending Plans"
          value={pendingPlans.toLocaleString()}
          description="Marketplace submissions"
          icon={ShieldAlert}
          href="/admin/plans"
          linkLabel="Moderate plans →"
          badge={<QueueBadge count={pendingPlans} />}
        />

        <StatCard
          title="Open Inquiries"
          value={openInquiries.toLocaleString()}
          description="Unresolved support tickets"
          icon={MessageSquare}
          href="/admin/inquiries"
          linkLabel="Open tickets →"
          badge={
            <QueueBadge
              count={openInquiries}
              clearLabel="All resolved"
              pendingLabel="Needs response"
            />
          }
        />
      </div>

      {/* Operations Quick Links */}
      <div className="space-y-3 pt-2">
        <h2 className="text-base font-bold text-foreground">
          Operations &amp; Content
        </h2>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <QuickActionItem
            href="/admin/approvals"
            title="Nutritionist Approvals"
            subtitle="Inspect credentials and verify new applicants"
            icon={UserCheck}
          />
          <QuickActionItem
            href="/admin/plans"
            title="Plan Management"
            subtitle="Approve, reject, or archive marketplace plans"
            icon={FileText}
          />
          <QuickActionItem
            href="/admin/moderation"
            title="Content Moderation"
            subtitle="Review community posts for policy compliance"
            icon={Flag}
          />
          <QuickActionItem
            href="/admin/blog"
            title="Blog Management"
            subtitle="Draft, edit, and publish SVMB articles"
            icon={BookOpen}
          />
          <QuickActionItem
            href="/admin/subscriptions"
            title="Subscription Pricing"
            subtitle="Configure monthly and annual SVMB Pro rates"
            icon={CreditCard}
          />
          <QuickActionItem
            href="/admin/users"
            title="User Directory"
            subtitle="Search accounts, review profiles, or manage access"
            icon={Users}
          />
        </div>
      </div>
    </div>
  );
}

function QueueBadge({
  count,
  clearLabel = "Queue clear",
  pendingLabel = "Needs review",
}: {
  count: number;
  clearLabel?: string;
  pendingLabel?: string;
}) {
  if (count > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-warning/30 bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning">
        <Clock className="h-3 w-3" aria-hidden="true" />
        {pendingLabel}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-success/30 bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success">
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      {clearLabel}
    </span>
  );
}

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  href,
  linkLabel,
  badge,
}: {
  title: string;
  value: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  linkLabel: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>

      <div className="my-4 flex flex-wrap items-baseline gap-2.5">
        <p className="text-4xl font-bold leading-none tracking-tight tabular-nums text-foreground">
          {value}
        </p>
        {badge}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs">
        <span className="text-muted-foreground">{description}</span>
        <Link
          href={href}
          className="whitespace-nowrap font-semibold text-brand hover:underline"
        >
          {linkLabel}
        </Link>
      </div>
    </div>
  );
}

function QuickActionItem({
  href,
  title,
  subtitle,
  icon: Icon,
}: {
  href: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-foreground shadow-xs transition-colors hover:border-brand/40 hover:bg-accent/50"
    >
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold leading-tight">
            {title}
          </div>
          <div className="mt-0.5 truncate text-xs text-muted-foreground">
            {subtitle}
          </div>
        </div>
      </div>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
        aria-hidden="true"
      />
    </Link>
  );
}
