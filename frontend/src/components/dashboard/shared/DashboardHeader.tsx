"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { UserProfileDropdown } from "./UserProfileDropdown";
import { NotificationDropdown } from "./NotificationDropdown";
import { getProfileIdentity } from "@/lib/profile";
import { getSessionUser } from "@/lib/auth";
import { formatClientName, formatNutritionistName } from "@/lib/utils";
import { BRAND_NAME } from "@/lib/brand";

type RoleType = "client" | "nutritionist" | "high_admin";

interface Crumb {
  label: string;
  href?: string;
}

function buildBreadcrumbs(pathname: string, role: RoleType): Crumb[] {
  const roleRoot = role === "high_admin" ? "/admin" : `/${role}`;
  const roleLabel =
    role === "high_admin"
      ? "Admin"
      : role === "nutritionist"
      ? "Nutritionist"
      : "Client";

  const crumbs: Crumb[] = [{ label: `${BRAND_NAME} ${roleLabel}`, href: roleRoot }];
  const trimmed = pathname.replace(/\/+$/, "");

  if (trimmed === roleRoot || !trimmed.startsWith(roleRoot)) {
    return [{ label: `${BRAND_NAME} ${roleLabel}` }, { label: "Overview" }];
  }

  const segments = trimmed.slice(roleRoot.length + 1).split("/").filter(Boolean);
  const labelMap: Record<string, string> = {
    users: "Users",
    approvals: "Approvals",
    plans: "Plans",
    moderation: "Moderation",
    blog: "Blog",
    subscriptions: "Subscriptions",
    subscription: "My Subscription",
    inquiries: "Inquiries",
    "meal-plans": "Meal Plans",
    "marketplace-plans": "Marketplace Plans",
    "calorie-tracker": "Calorie Tracker",
    history: "History",
    consultations: "Consultations",
    schedule: "Schedule",
    patients: "Patients",
    earnings: "Earnings",
    community: "Community",
    invoices: "Invoices",
    profile: "Profile",
    support: "Support",
    settings: "Settings",
  };

  let acc = roleRoot;
  segments.forEach((seg, idx) => {
    acc += `/${seg}`;
    const isLast = idx === segments.length - 1;
    const label = labelMap[seg] ?? (/^\d+$/.test(seg) ? `#${seg}` : seg.replaceAll("-", " "));
    crumbs.push({
      label: label.charAt(0).toUpperCase() + label.slice(1),
      href: isLast ? undefined : acc,
    });
  });

  return crumbs;
}

export function DashboardHeader({ role }: { role: RoleType }) {
  const pathname = usePathname() || "/";
  const [user, setUser] = useState<{
    username: string;
    email: string;
    avatarUrl?: string;
  }>(() => {
    const session = typeof window !== "undefined" ? getSessionUser() : null;
    if (session) {
      let displayName = session.username || "User";
      if (role === "client") displayName = formatClientName(session.username);
      else if (role === "nutritionist")
        displayName = formatNutritionistName(session.username);
      return {
        username: displayName,
        email: session.email || "",
      };
    }
    return {
      username: role === "high_admin" ? "Admin" : role === "nutritionist" ? "Nutritionist" : "Client",
      email: "",
    };
  });

  useEffect(() => {
    let isMounted = true;

    const session = getSessionUser();
    if (session) {
      let displayName = session.username || "User";
      if (role === "client") displayName = formatClientName(session.username);
      else if (role === "nutritionist")
        displayName = formatNutritionistName(session.username);
      setUser((prev) => ({
        ...prev,
        username: displayName,
        email: session.email || prev.email,
      }));
    }

    const loadIdentity = async () => {
      try {
        const identity = await getProfileIdentity(role);
        if (isMounted && identity) {
          setUser({
            username: identity.username,
            email: identity.email,
            avatarUrl: identity.avatarUrl,
          });
        }
      } catch {
        // Keep current session identity fallback without placeholder emails
      }
    };

    void loadIdentity();

    return () => {
      isMounted = false;
    };
  }, [role]);

  const breadcrumbs = buildBreadcrumbs(pathname, role);

  return (
    <header className="w-full px-4 pt-4 pb-2 md:px-8 md:pt-5">
      <div className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <SidebarTrigger
            aria-label="Open navigation sidebar"
            className="size-11 shrink-0 rounded-full border border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground md:hidden"
          />

          <nav
            aria-label="Workspace breadcrumb"
            className="flex items-center gap-1.5 text-xs sm:text-sm text-muted-foreground truncate"
          >
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={`${crumb.label}-${idx}`}>
                {idx > 0 && (
                  <ChevronRight className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
                )}
                {crumb.href ? (
                  <Link
                    href={crumb.href}
                    className="truncate hover:text-foreground transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="truncate font-semibold text-foreground">
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <NotificationDropdown role={role} />
          <UserProfileDropdown user={user} role={role} />
        </div>
      </div>
    </header>
  );
}
