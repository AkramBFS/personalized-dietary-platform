"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { BRAND_NAME } from "@/lib/brand";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(`[${BRAND_NAME}] Route error:`, error);
  }, [error]);

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6 py-24 text-foreground">
      <div className="mx-auto max-w-md text-center space-y-6 rounded-xl border border-border bg-card p-8 shadow-xs">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/15 text-destructive">
          <AlertTriangle className="size-7" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            {BRAND_NAME}
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Something went wrong
          </h1>
          <p className="text-sm text-muted-foreground">
            An unexpected error interrupted this page. Your session and saved data are safe.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button type="button" onClick={reset} className="w-full sm:w-auto">
            <RefreshCw className="size-4" aria-hidden="true" />
            Try again
          </Button>
          <Button asChild variant="outline" className="w-full sm:w-auto">
            <Link href="/">
              <Home className="size-4" aria-hidden="true" />
              Back to home
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
