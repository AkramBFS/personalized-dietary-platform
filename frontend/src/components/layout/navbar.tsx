"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  Camera,
  ChevronDown,
  LayoutGrid,
  LogOut,
  Menu,
  Sparkles,
  Store,
  Users,
  Video,
} from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { UserProfileDropdown } from "@/components/dashboard/shared/UserProfileDropdown";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { getProfileIdentity, CurrentProfileIdentity } from "@/lib/profile";
import { clearAuthSession } from "@/lib/auth";
import { BRAND_NAME } from "@/lib/brand";

const SERVICE_ITEMS = [
  {
    name: "AI Calorie Estimation",
    description: "Photo-based calorie and macro breakdown in seconds.",
    href: "/services/ai-calorie-estimation",
    icon: Camera,
  },
  {
    name: "Online Consultations",
    description: "1-on-1 video sessions with certified nutritionists.",
    href: "/consultations",
    icon: Video,
  },
  {
    name: "Personalized Plans",
    description: "Custom multi-day nutrition programs built around your profile.",
    href: "/services/personalized-plans",
    icon: Sparkles,
  },
  {
    name: "Plan Marketplace",
    description: "Ready-to-follow protocols authored by verified practitioners.",
    href: "/marketplace",
    icon: Store,
  },
  {
    name: "Seasonal Programs",
    description: "Structured plans for Ramadan fasting and seasonal shifts.",
    href: "/services/seasonal-programs",
    icon: Calendar,
  },
];

const DIRECT_NAV_ITEMS = [
  { name: "Marketplace", href: "/marketplace" },
  { name: "Consultations", href: "/consultations" },
  { name: "Pricing", href: "/subscription" },
  { name: "Blog", href: "/blog" },
  { name: "Community", href: "/community" },
  { name: "About", href: "/about" },
];

function getDashboardPath(role: string): string {
  if (role === "high_admin") return "/admin";
  if (role === "nutritionist") return "/nutritionist";
  return "/client";
}

export const HeroHeader = ({ isLanding = false }: { isLanding?: boolean }) => {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [profileIdentity, setProfileIdentity] =
    useState<CurrentProfileIdentity | null>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadIdentity = async () => {
      const identity = await getProfileIdentity();
      if (isMounted) setProfileIdentity(identity);
    };
    void loadIdentity();
    return () => {
      isMounted = false;
    };
  }, [pathname]);

  const isRouteActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const isServicesActive = pathname === "/services" || pathname.startsWith("/services/");

  const handleMobileLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await clearAuthSession(true);
      setProfileIdentity(null);
      setMobileMenuOpen(false);
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-50 transition-all duration-200",
        isScrolled
          ? "border-b border-border/80 bg-background/90 backdrop-blur-md shadow-xs"
          : isLanding
          ? "border-b border-transparent bg-gradient-to-b from-background/85 via-background/45 to-transparent"
          : "border-b border-border/50 bg-background/80 backdrop-blur-md"
      )}
    >
      <nav
        aria-label={`${BRAND_NAME} main navigation`}
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        {/* Brand Logo */}
        <Link
          href="/"
          aria-label={`${BRAND_NAME} home`}
          className="flex shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Logo />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden lg:flex lg:items-center lg:gap-1">
          <DropdownMenu open={servicesOpen} onOpenChange={setServicesOpen}>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className={cn(
                  "inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                  isServicesActive
                    ? "bg-accent text-accent-foreground font-semibold"
                    : "text-foreground/85 hover:bg-accent/60 hover:text-foreground"
                )}
                aria-expanded={servicesOpen}
              >
                <span>Services</span>
                <ChevronDown
                  className={cn(
                    "size-4 transition-transform duration-150",
                    servicesOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={8}
              className="w-[340px] rounded-xl border border-border bg-card p-2 shadow-xl"
            >
              <DropdownMenuItem asChild className="rounded-lg p-2.5 cursor-pointer">
                <Link
                  href="/services"
                  onClick={() => setServicesOpen(false)}
                  className="flex items-center gap-3 w-full"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <LayoutGrid className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">All Services</p>
                    <p className="text-xs text-muted-foreground">
                      Explore the full {BRAND_NAME} nutrition ecosystem
                    </p>
                  </div>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1.5" />
              {SERVICE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <DropdownMenuItem
                    key={item.href}
                    asChild
                    className="rounded-lg p-2.5 cursor-pointer"
                  >
                    <Link
                      href={item.href}
                      onClick={() => setServicesOpen(false)}
                      className="flex items-start gap-3 w-full"
                    >
                      <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
                        <Icon className="size-4 text-primary" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-foreground leading-tight">
                          {item.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground leading-snug">
                          {item.description}
                        </p>
                      </div>
                    </Link>
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {DIRECT_NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-accent text-accent-foreground font-semibold"
                    : "text-foreground/85 hover:bg-accent/60 hover:text-foreground"
                )}
              >
                {item.name}
              </Link>
            );
          })}
        </div>

        {/* Desktop Right Actions — Login NEVER disappears on scroll */}
        <div className="hidden lg:flex lg:items-center lg:gap-2.5">
          <ThemeToggle />
          {profileIdentity ? (
            <UserProfileDropdown
              user={{
                username: profileIdentity.username,
                email: profileIdentity.email,
                avatarUrl: profileIdentity.avatarUrl,
              }}
              role={profileIdentity.role}
            />
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link href="/login">Login</Link>
              </Button>
              <Button asChild>
                <Link href="/register">Sign Up</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile Actions */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <ThemeToggle />
          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Open navigation menu"
                className="size-11"
              >
                <Menu className="size-6" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[320px] max-w-[90vw] overflow-y-auto bg-card p-6"
            >
              <SheetHeader className="border-b border-border pb-4 text-left">
                <SheetTitle className="flex items-center">
                  <Link
                    href="/"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label={`${BRAND_NAME} home`}
                  >
                    <Logo />
                  </Link>
                </SheetTitle>
              </SheetHeader>

              <div className="mt-5 flex flex-col gap-6">
                {/* Services Group */}
                <div className="space-y-1.5">
                  <p className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Services
                  </p>
                  <Link
                    href="/services"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-current={pathname === "/services" ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      pathname === "/services"
                        ? "bg-accent text-accent-foreground font-semibold"
                        : "text-foreground hover:bg-muted"
                    )}
                  >
                    <LayoutGrid className="size-4 text-primary" aria-hidden="true" />
                    All Services
                  </Link>
                  {SERVICE_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = isRouteActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-accent text-accent-foreground font-semibold"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        <Icon className="size-4 text-primary" aria-hidden="true" />
                        {item.name}
                      </Link>
                    );
                  })}
                </div>

                {/* Explore Group */}
                <div className="space-y-1.5 border-t border-border pt-4">
                  <p className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Explore
                  </p>
                  {[
                    { name: "Pricing", href: "/subscription" },
                    { name: "Blog", href: "/blog" },
                    { name: "Community", href: "/community" },
                    { name: "About", href: "/about" },
                    { name: "FAQ", href: "/faq" },
                  ].map((item) => {
                    const active = isRouteActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                          active
                            ? "bg-accent text-accent-foreground font-semibold"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        {item.name === "Community" && (
                          <Users className="size-4 text-primary" aria-hidden="true" />
                        )}
                        {item.name}
                      </Link>
                    );
                  })}
                </div>

                {/* Account Actions */}
                <div className="border-t border-border pt-4 space-y-3">
                  {profileIdentity ? (
                    <>
                      <div className="flex items-center gap-3 px-2 pb-1">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold">
                          {(profileIdentity.username || "U").charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {profileIdentity.username}
                          </p>
                          {profileIdentity.email && (
                            <p className="truncate text-xs text-muted-foreground">
                              {profileIdentity.email}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button asChild className="w-full">
                        <Link
                          href={getDashboardPath(profileIdentity.role)}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          Open Dashboard
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        isLoading={isLoggingOut}
                        onClick={handleMobileLogout}
                        className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/30"
                      >
                        <LogOut className="size-4" aria-hidden="true" />
                        Log out
                      </Button>
                    </>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      <Button asChild variant="outline" className="w-full">
                        <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                          Login
                        </Link>
                      </Button>
                      <Button asChild className="w-full">
                        <Link href="/register" onClick={() => setMobileMenuOpen(false)}>
                          Sign Up
                        </Link>
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
};
