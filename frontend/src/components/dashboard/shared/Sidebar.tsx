"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LucideIcon, Pin, PinOff } from "lucide-react";
import { Sidebar as BaseSidebar, useSidebar } from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Logo, LogoIcon } from "@/components/layout/logo";
import { cn } from "@/lib/utils";
import { BRAND_NAME } from "@/lib/brand";

export interface SidebarLink {
  title: string;
  url: string;
  icon: LucideIcon;
}

interface SidebarProps {
  links: SidebarLink[];
  role: "client" | "nutritionist" | "high_admin";
}

interface RoleGroupSpec {
  id: string;
  label?: string;
  matchSuffixes: string[];
}

interface NavGroup {
  id: string;
  label?: string;
  items: SidebarLink[];
}

const PIN_STORAGE_KEY = "svmb_sidebar_pinned";
const HOVER_OPEN_DELAY_MS = 280;
const HOVER_CLOSE_DELAY_MS = 180;

const ROLE_GROUP_SPECS: Record<SidebarProps["role"], RoleGroupSpec[]> = {
  high_admin: [
    { id: "overview", label: "Overview", matchSuffixes: ["/admin"] },
    {
      id: "people",
      label: "People",
      matchSuffixes: ["/users", "/approvals"],
    },
    {
      id: "content",
      label: "Content",
      matchSuffixes: ["/plans", "/moderation", "/blog"],
    },
    {
      id: "business",
      label: "Business",
      matchSuffixes: ["/subscriptions"],
    },
    {
      id: "support",
      label: "Support",
      matchSuffixes: ["/inquiries", "/support"],
    },
    {
      id: "system",
      label: "System",
      matchSuffixes: ["/settings"],
    },
  ],
  client: [
    { id: "overview", label: "Overview", matchSuffixes: ["/client"] },
    {
      id: "nutrition",
      label: "Nutrition & Care",
      matchSuffixes: ["/meal-plans", "/consultations", "/calorie-tracker"],
    },
    {
      id: "community",
      label: "Community",
      matchSuffixes: ["/community"],
    },
    {
      id: "billing",
      label: "Billing",
      matchSuffixes: ["/subscription", "/invoices"],
    },
    {
      id: "account",
      label: "Account & Support",
      matchSuffixes: ["/profile", "/support", "/settings"],
    },
  ],
  nutritionist: [
    { id: "overview", label: "Overview", matchSuffixes: ["/nutritionist"] },
    {
      id: "practice",
      label: "Practice",
      matchSuffixes: [
        "/schedule",
        "/patients",
        "/consultations",
        "/marketplace-plans",
      ],
    },
    {
      id: "finance",
      label: "Finance",
      matchSuffixes: ["/earnings"],
    },
    {
      id: "account",
      label: "Account & Support",
      matchSuffixes: ["/profile", "/support", "/settings"],
    },
  ],
};

function groupNavigationLinks(
  allLinks: SidebarLink[],
  role: SidebarProps["role"],
): NavGroup[] {
  const specs = ROLE_GROUP_SPECS[role] ?? [];
  const usedUrls = new Set<string>();
  const groups: NavGroup[] = [];

  for (const spec of specs) {
    const matched = allLinks.filter((link) =>
      spec.matchSuffixes.some((suffix) => link.url.endsWith(suffix)),
    );
    if (matched.length > 0) {
      matched.forEach((item) => usedUrls.add(item.url));
      groups.push({
        id: spec.id,
        label: spec.label,
        items: matched,
      });
    }
  }

  const remaining = allLinks.filter((link) => !usedUrls.has(link.url));
  if (remaining.length > 0) {
    groups.push({
      id: "other",
      label: "Other",
      items: remaining,
    });
  }

  return groups;
}

export function SharedSidebar({ links, role }: SidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const prevPathname = useRef(pathname);

  const [isPinned, setIsPinned] = useState(false);
  const [isHoverExpanded, setIsHoverExpanded] = useState(false);
  const [isFocusExpanded, setIsFocusExpanded] = useState(false);
  const [canScrollUp, setCanScrollUp] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);

  const asideRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);
  const scrollContentRef = useRef<HTMLDivElement | null>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPointerDownRef = useRef(false);

  useEffect(() => {
    let frameId: number | null = null;
    try {
      const stored = window.localStorage.getItem(PIN_STORAGE_KEY);
      if (stored === "true") {
        frameId = window.requestAnimationFrame(() => {
          setIsPinned(true);
        });
      }
    } catch {
      // Ignore storage read errors
    }
    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (isMobile && prevPathname.current !== pathname) {
      setOpenMobile(false);
    }
    prevPathname.current = pathname;
  }, [pathname, isMobile, setOpenMobile]);

  const isExpanded =
    !isMobile && (isPinned || isHoverExpanded || isFocusExpanded);
  const showFullLabels = isMobile || isExpanded;

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    setCanScrollUp(scrollTop > 2);
    setCanScrollDown(scrollTop + clientHeight < scrollHeight - 2);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    const contentEl = scrollContentRef.current;
    if (!el) return;

    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(updateScrollState);
      resizeObserver.observe(el);
      if (contentEl) resizeObserver.observe(contentEl);
    }

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
      resizeObserver?.disconnect();
    };
  }, [updateScrollState, showFullLabels, links]);

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (isMobile || e.pointerType === "touch") return;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (!isHoverExpanded && !openTimerRef.current) {
      openTimerRef.current = setTimeout(() => {
        openTimerRef.current = null;
        setIsHoverExpanded(true);
      }, HOVER_OPEN_DELAY_MS);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    if (isMobile || e.pointerType === "touch") return;
    if (openTimerRef.current) {
      clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setIsHoverExpanded(false);
    }, HOVER_CLOSE_DELAY_MS);
  };

  const handlePointerDownCapture = () => {
    isPointerDownRef.current = true;
    setTimeout(() => {
      isPointerDownRef.current = false;
    }, 200);
  };

  const handleFocusCapture = (e: React.FocusEvent<HTMLElement>) => {
    if (isMobile || isPointerDownRef.current) return;
    const target = e.target;
    if (target instanceof HTMLElement && target.matches(":focus-visible")) {
      setIsFocusExpanded(true);
    }
  };

  const handleBlurCapture = (e: React.FocusEvent<HTMLElement>) => {
    if (isMobile) return;
    if (!asideRef.current?.contains(e.relatedTarget as Node)) {
      setIsFocusExpanded(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && (isFocusExpanded || isHoverExpanded)) {
      if (openTimerRef.current) clearTimeout(openTimerRef.current);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      setIsFocusExpanded(false);
      setIsHoverExpanded(false);
    }
  };

  const handleTogglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PIN_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      if (!next) setIsFocusExpanded(false);
      return next;
    });
  };

  const handleScrollToBottom = () => {
    const el = scrollRef.current;
    if (!el) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  };

  const rolePath = role === "high_admin" ? "admin" : role;

  const isLinkActive = (url: string) =>
    url === `/${rolePath}`
      ? pathname === url
      : pathname === url || pathname.startsWith(`${url}/`);

  const safeLinks = useMemo(() => (Array.isArray(links) ? links : []), [links]);
  const navGroups = useMemo(
    () => groupNavigationLinks(safeLinks, role),
    [safeLinks, role],
  );

  const renderLinkItem = (link: SidebarLink) => {
    const isActive = isLinkActive(link.url);

    const linkElement = (
      <Link
        key={link.url}
        href={link.url}
        aria-label={link.title}
        aria-current={isActive ? "page" : undefined}
        onFocus={(e) => {
          e.currentTarget.scrollIntoView({ block: "nearest" });
        }}
        className={cn(
          "group/nav flex h-11 w-full shrink-0 items-center rounded-xl px-1.5 transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ring",
          showFullLabels
            ? isActive
              ? "bg-primary text-primary-foreground font-semibold shadow-xs"
              : "font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            : isActive
              ? "font-semibold text-foreground"
              : "font-medium text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg transition-colors duration-150 motion-reduce:transition-none",
            showFullLabels
              ? isActive
                ? "text-primary-foreground"
                : "text-muted-foreground group-hover/nav:text-accent-foreground"
              : isActive
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground group-hover/nav:bg-accent group-hover/nav:text-accent-foreground",
          )}
        >
          <link.icon className="size-5 stroke-[1.9]" aria-hidden="true" />
        </span>
        <span
          className={cn(
            "truncate whitespace-nowrap text-sm transition-[opacity,transform,max-width] duration-200 ease-out motion-reduce:transition-none",
            showFullLabels
              ? "ms-2.5 max-w-[172px] opacity-100 translate-x-0"
              : "ms-0 max-w-0 opacity-0 -translate-x-1 overflow-hidden pointer-events-none",
          )}
        >
          {link.title}
        </span>
      </Link>
    );

    if (isMobile) return linkElement;

    return (
      <Tooltip key={link.url} open={showFullLabels ? false : undefined}>
        <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={12} className="font-medium">
          {link.title}
        </TooltipContent>
      </Tooltip>
    );
  };

  const renderAsideContent = () => (
    <aside
      ref={asideRef}
      aria-label={`${BRAND_NAME} ${rolePath} navigation`}
      data-expanded={showFullLabels ? "true" : "false"}
      data-pinned={isPinned ? "true" : "false"}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      onPointerDownCapture={handlePointerDownCapture}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex h-full max-h-full min-h-0 w-full flex-col overflow-hidden border border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width,box-shadow] duration-200 ease-out motion-reduce:transition-none",
        isMobile
          ? "rounded-e-2xl border-s-0 px-4 py-5 gap-3 shadow-md"
          : cn(
              "rounded-2xl px-2.5 py-3.5 gap-2",
              isExpanded && !isPinned ? "shadow-xl" : "shadow-xs",
            ),
      )}
    >
      {/* ZONE 1: Brand Logo links to dashboard home (never ejects user to marketing landing page) */}
      <div className="w-full shrink-0">
        <Link
          href={`/${rolePath}`}
          aria-label={`${BRAND_NAME} dashboard overview`}
          className={cn(
            "flex h-12 w-full items-center justify-center rounded-xl bg-accent/60 transition-opacity hover:opacity-90 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            showFullLabels ? "px-3.5" : "px-1.5",
          )}
        >
          {showFullLabels ? (
            <Logo className="justify-center shrink-0 [&_img]:h-5 [&_img]:w-auto" />
          ) : (
            <LogoIcon className="size-6 shrink-0" />
          )}
        </Link>
      </div>

      {/* ZONE 2: Scrollable Navigation Groups */}
      <div className="relative flex w-full flex-1 min-h-0 flex-col overflow-hidden">
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-sidebar via-sidebar/85 to-transparent transition-opacity duration-200 motion-reduce:transition-none",
            canScrollUp ? "opacity-100" : "opacity-0",
          )}
        />

        <nav
          ref={scrollRef}
          aria-label={`${rolePath} primary navigation`}
          className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y py-0.5 custom-scrollbar"
        >
          <div ref={scrollContentRef} className="flex w-full flex-col pb-1">
            {navGroups.map((group, groupIndex) => (
              <div key={group.id} className="flex w-full flex-col">
                {groupIndex > 0 && (
                  <div
                    role="separator"
                    className="my-2 mx-2 h-px shrink-0 bg-sidebar-border"
                  />
                )}
                {showFullLabels && group.label && (
                  <div className="px-3 pt-1 pb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground truncate select-none">
                    {group.label}
                  </div>
                )}
                <div className="flex w-full flex-col gap-1">
                  {group.items.map((link) => renderLinkItem(link))}
                </div>
              </div>
            ))}
          </div>
        </nav>

        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-gradient-to-t from-sidebar via-sidebar/85 to-transparent transition-opacity duration-200 motion-reduce:transition-none",
            canScrollDown ? "opacity-100" : "opacity-0",
          )}
        />

        {canScrollDown && (
          <button
            type="button"
            onClick={handleScrollToBottom}
            aria-label="Scroll to bottom of navigation"
            className="absolute bottom-1 left-1/2 -translate-x-1/2 z-20 flex size-7 items-center justify-center rounded-full border border-border bg-accent text-accent-foreground shadow-xs transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-ring cursor-pointer"
          >
            <ChevronDown className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* ZONE 3: Pin Toggle */}
      {!isMobile && (
        <div className="mt-auto flex w-full shrink-0 flex-col border-t border-sidebar-border pt-2">
          <Tooltip open={showFullLabels ? false : undefined}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={handleTogglePin}
                aria-label={isPinned ? "Unpin sidebar" : "Pin sidebar"}
                aria-pressed={isPinned}
                className={cn(
                  "group/pin flex h-10 w-full items-center rounded-xl px-1.5 text-muted-foreground transition-colors duration-150 motion-reduce:transition-none hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-ring cursor-pointer",
                  isPinned && "text-primary font-semibold",
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg">
                  {isPinned ? (
                    <PinOff className="size-4 stroke-[2]" aria-hidden="true" />
                  ) : (
                    <Pin className="size-4 stroke-[2]" aria-hidden="true" />
                  )}
                </span>
                <span
                  className={cn(
                    "truncate whitespace-nowrap text-xs font-semibold transition-[opacity,transform,max-width] duration-200 ease-out motion-reduce:transition-none",
                    showFullLabels
                      ? "ms-2.5 max-w-[168px] opacity-100 translate-x-0"
                      : "ms-0 max-w-0 opacity-0 -translate-x-1 overflow-hidden pointer-events-none",
                  )}
                >
                  {isPinned ? "Unpin sidebar" : "Pin sidebar"}
                </span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={12} className="font-medium">
              {isPinned ? "Unpin sidebar" : "Pin sidebar"}
            </TooltipContent>
          </Tooltip>
        </div>
      )}
    </aside>
  );

  if (isMobile) {
    return (
      <BaseSidebar className="border-r-0! bg-transparent p-0 [&_[data-slot=sidebar-inner]]:bg-transparent">
        {renderAsideContent()}
      </BaseSidebar>
    );
  }

  return (
    <TooltipProvider delayDuration={400}>
      <div
        className="group peer hidden text-sidebar-foreground md:block"
        data-state={isExpanded ? "expanded" : "collapsed"}
        data-pinned={isPinned ? "true" : "false"}
        data-slot="sidebar"
      >
        <div
          data-slot="sidebar-gap"
          className={cn(
            "relative shrink-0 bg-transparent transition-[width] duration-200 ease-in-out motion-reduce:transition-none",
            isPinned ? "w-[264px]" : "w-[84px]",
          )}
        />
        <div
          data-slot="sidebar-container"
          className={cn(
            "fixed inset-y-0 start-0 z-30 hidden h-dvh max-h-dvh py-4 ps-4 pe-0 transition-[width] duration-200 ease-in-out motion-reduce:transition-none md:flex",
            isExpanded ? "w-[264px]" : "w-[84px]",
          )}
        >
          <div
            data-sidebar="sidebar"
            data-slot="sidebar-inner"
            className="flex h-full max-h-full min-h-0 w-full flex-col overflow-hidden bg-transparent"
          >
            {renderAsideContent()}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
