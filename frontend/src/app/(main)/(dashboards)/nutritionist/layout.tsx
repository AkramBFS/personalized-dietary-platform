"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import {
  SharedSidebar,
  SidebarLink,
} from "@/components/dashboard/shared/Sidebar";
import { DashboardHeader } from "@/components/dashboard/shared/DashboardHeader";
import {
  MobileBottomNav,
  type BottomNavItem,
} from "@/components/dashboard/shared/MobileBottomNav";
import {
  LayoutDashboard,
  DollarSign,
  AlertCircle,
  AlertTriangle,
  Info,
  Store,
  CalendarClock,
  ClipboardList,
  HeartHandshake,
  HelpCircle,
  Settings,
  User,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ErrorState } from "@/components/ui/ErrorState";
import { getNutritionistProfile } from "@/lib/nutritionist/service";
import { getUserFacingErrorMessage } from "@/lib/errorMessages";

const nutritionistLinks: SidebarLink[] = [
  { title: "Overview", url: "/nutritionist", icon: LayoutDashboard },
  { title: "Schedule", url: "/nutritionist/schedule", icon: CalendarClock },
  { title: "Patients", url: "/nutritionist/patients", icon: HeartHandshake },
  { title: "Consultations", url: "/nutritionist/consultations", icon: ClipboardList },
  { title: "Marketplace Plans", url: "/nutritionist/marketplace-plans", icon: Store },
  { title: "Earnings", url: "/nutritionist/earnings", icon: DollarSign },
  { title: "Profile", url: "/nutritionist/profile", icon: User },
  { title: "Support", url: "/nutritionist/support", icon: HelpCircle },
  { title: "Settings", url: "/nutritionist/settings", icon: Settings },
];

const nutritionistMobileNav: BottomNavItem[] = [
  { label: "Overview", href: "/nutritionist", icon: LayoutDashboard, exact: true },
  { label: "Schedule", href: "/nutritionist/schedule", icon: CalendarClock },
  { label: "Patients", href: "/nutritionist/patients", icon: HeartHandshake },
  { label: "Plans", href: "/nutritionist/marketplace-plans", icon: Store },
];

// Recovery & account routes remain accessible even when pending or rejected
const APPROVAL_GATE_ALLOWLIST = [
  "/nutritionist/support",
  "/nutritionist/profile",
  "/nutritionist/settings",
];

export default function NutritionistLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname() || "/nutritionist";
  const [approvalStatus, setApprovalStatus] = useState<
    "APPROVED" | "ACCOUNT_PENDING_APPROVAL" | "ACCOUNT_REJECTED" | "ERROR"
  >("APPROVED");
  const [rejectionReason, setRejectionReason] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const showDevOverride =
    process.env.NEXT_PUBLIC_ENABLE_NUTRITIONIST_APPROVAL_DEVTOOLS === "true";

  const checkApproval = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const profile = await getNutritionistProfile();
      if (profile.approval_status === "approved") {
        setApprovalStatus("APPROVED");
      } else if (profile.approval_status === "rejected") {
        setApprovalStatus("ACCOUNT_REJECTED");
        setRejectionReason(profile.rejection_reason ?? null);
      } else {
        setApprovalStatus("ACCOUNT_PENDING_APPROVAL");
      }
    } catch (err: unknown) {
      setApprovalStatus("ERROR");
      setLoadError(
        getUserFacingErrorMessage(
          err,
          "We could not verify your practitioner account status right now."
        )
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkApproval();
  }, [checkApproval]);

  const isAllowlistedRoute = APPROVAL_GATE_ALLOWLIST.some(
    (allowed) => pathname === allowed || pathname.startsWith(`${allowed}/`)
  );
  const isPending = approvalStatus === "ACCOUNT_PENDING_APPROVAL";
  const isRejected = approvalStatus === "ACCOUNT_REJECTED";
  const isError = approvalStatus === "ERROR";

  return (
    <SidebarProvider
      style={{ "--sidebar-width": "5.25rem" } as React.CSSProperties}
    >
      <div className="flex min-h-dvh w-full bg-background bg-main-app relative">
        <SharedSidebar links={nutritionistLinks} role="nutritionist" />
        <SidebarInset className="flex min-w-0 w-full flex-1 flex-col bg-transparent">
          <DashboardHeader role="nutritionist" />
          <main className="w-full flex-1 px-4 pt-3 pb-24 md:px-8 md:pb-10">
            <div className="mx-auto w-full max-w-[1240px]">
              {isAllowlistedRoute ? (
                children
              ) : isLoading ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="flex flex-col items-center justify-center py-28 px-4"
                >
                  <Loader2 className="size-9 animate-spin text-primary mb-4" aria-hidden="true" />
                  <p className="text-sm font-medium text-muted-foreground">
                    Verifying practitioner status…
                  </p>
                </div>
              ) : isError ? (
                <div className="py-12 max-w-lg mx-auto">
                  <ErrorState
                    title="Unable to verify practitioner status"
                    message={
                      loadError ||
                      "We could not verify your practitioner profile. Please try again."
                    }
                    onRetry={() => void checkApproval()}
                  />
                </div>
              ) : isPending ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-16 text-center shadow-xs">
                  <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-warning-bg text-warning">
                    <AlertCircle className="size-8" aria-hidden="true" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
                    Account Pending Verification
                  </h1>
                  <p className="text-muted-foreground max-w-lg mb-6 text-sm sm:text-base">
                    Your credentials and certification are under review by our moderation
                    team. You will be notified once approved.
                  </p>
                  <div className="mb-6 flex items-start gap-3 rounded-xl border border-border bg-muted/50 p-4 max-w-md text-left">
                    <Info className="size-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                    <p className="text-sm text-muted-foreground">
                      Reviews typically take 1–2 business days. While pending, you can
                      update your profile or contact support.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Button asChild variant="outline">
                      <Link href="/nutritionist/profile">Review Profile</Link>
                    </Button>
                    <Button asChild>
                      <Link href="/nutritionist/support">Contact Support</Link>
                    </Button>
                  </div>
                </div>
              ) : isRejected ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-card px-6 py-16 text-center shadow-xs">
                  <div className="mb-5 flex size-16 items-center justify-center rounded-full bg-destructive/15 text-destructive">
                    <AlertTriangle className="size-8" aria-hidden="true" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
                    Application Not Approved
                  </h1>
                  <p className="text-muted-foreground max-w-lg mb-4 text-sm sm:text-base">
                    Our moderation team could not verify your practitioner credentials.
                  </p>
                  {rejectionReason && (
                    <div className="mb-6 max-w-md rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-left">
                      <p className="text-xs font-semibold uppercase tracking-wider text-destructive mb-1">
                        Reason for Rejection
                      </p>
                      <p className="text-sm text-foreground">{rejectionReason}</p>
                    </div>
                  )}
                  <div className="mb-6 flex items-start gap-3 rounded-xl border border-border bg-muted/50 p-4 max-w-md text-left">
                    <Info className="size-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                    <p className="text-sm text-muted-foreground">
                      If you believe this was a mistake, update your profile details or
                      reach out to support with updated credentials.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <Button asChild variant="outline">
                      <Link href="/nutritionist/profile">Update Profile</Link>
                    </Button>
                    <Button asChild>
                      <Link href="/nutritionist/support">Contact Support</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                children
              )}
            </div>
          </main>
        </SidebarInset>

        <MobileBottomNav items={nutritionistMobileNav} />

        {showDevOverride && (
          <div className="fixed bottom-20 left-4 md:bottom-6 md:left-6 z-40 rounded-xl border border-border bg-card p-3.5 shadow-xl flex flex-col gap-2 min-w-[190px]">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Approval DevTools
            </p>
            <Button
              type="button"
              onClick={() => setApprovalStatus("APPROVED")}
              size="sm"
              variant={approvalStatus === "APPROVED" ? "default" : "outline"}
              className="w-full justify-start"
            >
              Simulate Approved
            </Button>
            <Button
              type="button"
              onClick={() => setApprovalStatus("ACCOUNT_PENDING_APPROVAL")}
              size="sm"
              variant={isPending ? "destructive" : "outline"}
              className="w-full justify-start"
            >
              Simulate Pending
            </Button>
          </div>
        )}
      </div>
    </SidebarProvider>
  );
}
