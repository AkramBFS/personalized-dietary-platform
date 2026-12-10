"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ChevronDown,
  User,
  Settings,
  LogOut,
  Sun,
  Moon,
  Palette,
  LayoutDashboard,
  Globe,
  Loader2,
} from "lucide-react";
import { useTheme } from "next-themes";
import { clearAuthSession } from "@/lib/auth";

interface UserProfileDropdownProps {
  user: {
    username: string;
    email: string;
    avatarUrl?: string;
  };
  role: string;
}

export function UserProfileDropdown({ user, role }: UserProfileDropdownProps) {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const isLanding = pathname === "/";
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { theme, setTheme, resolvedTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await clearAuthSession(true);
      setIsOpen(false);
      router.push("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  const rolePath = role === "high_admin" ? "admin" : role;
  const initial = (user.username || user.email || "U").charAt(0).toUpperCase();
  const activeTheme = theme === "special" ? "special" : (resolvedTheme ?? "light");

  return (
    <DropdownMenu onOpenChange={setIsOpen} open={isOpen}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-11 items-center gap-2.5 rounded-full border border-border bg-card pl-1.5 pr-3 text-foreground hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
          aria-label="User profile menu"
          aria-expanded={isOpen}
        >
          <Avatar className="size-8">
            <AvatarImage src={user.avatarUrl} alt={user.username} />
            <AvatarFallback className="bg-primary text-primary-foreground font-semibold text-xs">
              {initial}
            </AvatarFallback>
          </Avatar>
          <span className="text-sm font-semibold hidden sm:inline-block max-w-[120px] truncate">
            {user.username}
          </span>
          <ChevronDown
            className={`size-4 text-muted-foreground transition-transform duration-150 ${
              isOpen ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-60 rounded-xl border border-border bg-card shadow-xl"
      >
        <DropdownMenuLabel className="font-normal py-3">
          <div className="flex flex-col space-y-1 text-sm">
            <p className="font-semibold text-foreground leading-none truncate">
              {user.username}
            </p>
            {user.email && (
              <p className="text-xs text-muted-foreground truncate mt-1">
                {user.email}
              </p>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="bg-border" />
        <DropdownMenuItem asChild className="cursor-pointer py-2.5">
          <Link href={`/${rolePath}`} className="flex items-center w-full">
            <LayoutDashboard className="mr-2 size-4 text-muted-foreground" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
        </DropdownMenuItem>

        {role !== "high_admin" && (
          <DropdownMenuItem asChild className="cursor-pointer py-2.5">
            <Link href={`/${rolePath}/profile`} className="flex items-center w-full">
              <User className="mr-2 size-4 text-muted-foreground" aria-hidden="true" />
              <span>Profile</span>
            </Link>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem asChild className="cursor-pointer py-2.5">
          <Link href={`/${rolePath}/settings`} className="flex items-center w-full">
            <Settings className="mr-2 size-4 text-muted-foreground" aria-hidden="true" />
            <span>Settings</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild className="cursor-pointer py-2.5">
          <Link href="/" className="flex items-center w-full">
            <Globe className="mr-2 size-4 text-muted-foreground" aria-hidden="true" />
            <span>View Public Site</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-border" />

        {!isLanding && mounted && (
          <>
            <DropdownMenuItem
              className="cursor-pointer py-2.5"
              onClick={() => {
                if (activeTheme === "light") setTheme("dark");
                else if (activeTheme === "dark") setTheme("special");
                else setTheme("light");
              }}
            >
              {activeTheme === "light" && (
                <>
                  <Moon className="mr-2 size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Switch to Dark Mode</span>
                </>
              )}
              {activeTheme === "dark" && (
                <>
                  <Palette className="mr-2 size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Switch to SVMB Teal</span>
                </>
              )}
              {activeTheme === "special" && (
                <>
                  <Sun className="mr-2 size-4 text-muted-foreground" aria-hidden="true" />
                  <span>Switch to Light Mode</span>
                </>
              )}
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-border" />
          </>
        )}

        <DropdownMenuItem
          asChild
          className="cursor-pointer text-destructive focus:bg-destructive/10 focus:text-destructive py-2.5"
        >
          <button
            type="button"
            disabled={isLoggingOut}
            onClick={handleLogout}
            className="flex items-center w-full text-left disabled:opacity-60"
          >
            {isLoggingOut ? (
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="mr-2 size-4" aria-hidden="true" />
            )}
            <span>{isLoggingOut ? "Logging out…" : "Log out"}</span>
          </button>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
