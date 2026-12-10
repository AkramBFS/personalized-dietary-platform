import * as React from "react";
import { cn } from "@/lib/utils";
import { formatSnakeLabel } from "@/lib/formatters";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

const TONE_CLASSES: Record<StatusTone, string> = {
  success:
    "bg-success-bg text-success-foreground border-success/30",
  warning:
    "bg-warning-bg text-warning-foreground border-warning/30",
  danger:
    "bg-destructive/15 text-destructive border-destructive/30",
  info:
    "bg-accent text-accent-foreground border-primary/30",
  neutral:
    "bg-muted text-muted-foreground border-border",
};

export function resolveStatusTone(status: string | null | undefined): StatusTone {
  const normalized = (status || "").toLowerCase().trim();
  if (
    [
      "approved",
      "active",
      "completed",
      "finished",
      "paid",
      "confirmed",
      "resolved",
      "published",
      "verified",
      "succeeded",
      "active_plan",
    ].includes(normalized)
  ) {
    return "success";
  }
  if (
    [
      "pending",
      "pending_plan",
      "pending_review",
      "pending_user_review",
      "scheduled",
      "notified",
      "processing",
      "queued",
      "open",
      "in_progress",
      "under_review",
    ].includes(normalized)
  ) {
    return "warning";
  }
  if (
    [
      "rejected",
      "cancelled",
      "canceled",
      "banned",
      "failed",
      "expired",
      "declined",
      "hidden",
      "suspended",
    ].includes(normalized)
  ) {
    return "danger";
  }
  if (["seasonal", "pro", "premium", "monthly", "yearly"].includes(normalized)) {
    return "info";
  }
  return "neutral";
}

export interface StatusBadgeProps extends React.ComponentProps<"span"> {
  status: string;
  label?: string;
  tone?: StatusTone;
}

export function StatusBadge({
  status,
  label,
  tone,
  className,
  ...props
}: StatusBadgeProps) {
  const resolvedTone = tone ?? resolveStatusTone(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        TONE_CLASSES[resolvedTone],
        className
      )}
      {...props}
    >
      {label ?? formatSnakeLabel(status)}
    </span>
  );
}
