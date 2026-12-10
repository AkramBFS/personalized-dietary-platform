import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, HelpCircle, Home, Mail } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/layout/logo";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Application Under Review",
  description:
    "Your SVMB nutritionist application has been submitted and is currently under review.",
};

export default function PendingReviewPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>

        <div className="mb-5 flex justify-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
        </div>

        <h1 className="font-display text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl">
          Application Under Review
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Thank you for applying to practice on {BRAND_NAME}. Our review team is
          verifying your certifications and credentials — most applications are
          reviewed within{" "}
          <span className="font-semibold text-foreground">
            1–7 business days
          </span>
          .
        </p>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-border bg-muted/40 p-4 text-left">
          <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            You will be able to sign in to your nutritionist dashboard as soon
            as your account is approved. Watch your inbox for an update.
          </p>
        </div>

        <div className="mt-7 flex flex-col gap-3">
          <Button asChild className="w-full">
            <Link href="/">
              <Home className="h-4 w-4" aria-hidden="true" />
              Back to Home
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/faq">
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
              Questions? Visit FAQ
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
