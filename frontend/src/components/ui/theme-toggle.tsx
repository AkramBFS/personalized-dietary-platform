"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Moon, Sun, Palette } from "lucide-react";

const THEME_LABELS: Record<string, string> = {
  light: "Light",
  dark: "Dark",
  special: "SVMB Teal",
};

export function ThemeToggle() {
  const pathname = usePathname();
  const [mounted, setMounted] = React.useState(false);
  const { theme, setTheme, resolvedTheme } = useTheme();

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (pathname === "/") {
    return null;
  }

  if (!mounted) {
    return <div className="size-10 rounded-md bg-muted animate-pulse" />;
  }

  const activeTheme = theme === "special" ? "special" : (resolvedTheme ?? "light");

  const toggleTheme = () => {
    if (activeTheme === "light") setTheme("dark");
    else if (activeTheme === "dark") setTheme("special");
    else setTheme("light");
  };

  const nextTheme =
    activeTheme === "light"
      ? "Dark"
      : activeTheme === "dark"
      ? "SVMB Teal"
      : "Light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={`Theme: ${THEME_LABELS[activeTheme] ?? activeTheme}. Switch to ${nextTheme}`}
      className="inline-flex size-10 items-center justify-center rounded-md text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`Current theme: ${THEME_LABELS[activeTheme] ?? activeTheme}. Switch to ${nextTheme}.`}
    >
      {activeTheme === "light" && <Sun className="size-5" aria-hidden="true" />}
      {activeTheme === "dark" && <Moon className="size-5" aria-hidden="true" />}
      {activeTheme === "special" && <Palette className="size-5" aria-hidden="true" />}
    </button>
  );
}
