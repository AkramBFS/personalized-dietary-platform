import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/layout/logo";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Page Not Found",
};

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6 py-24 text-foreground">
      <div className="mx-auto max-w-md text-center space-y-6">
        <div className="flex justify-center">
          <Logo />
        </div>
        <div className="space-y-3">
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">
            Error 404
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Page not found
          </h1>
          <p className="text-base text-muted-foreground">
            The page you requested on {BRAND_NAME} does not exist or has moved.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href="/">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Go back home
            </Link>
          </Button>

          <Button asChild variant="outline" size="lg" className="w-full sm:w-auto">
            <Link href="/faq">
              <HelpCircle className="size-4" aria-hidden="true" />
              Visit Help &amp; FAQ
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
