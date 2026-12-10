"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  ChevronRight,
  HelpCircle,
  Mail,
  MessageSquare,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { BRAND_NAME, SUPPORT_EMAIL } from "@/lib/brand";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";

export default function NutritionistSupportPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await api.post("/client/feedback/", {
        subject: subject.trim(),
        message: message.trim(),
      });
      toast.success(
        "Support ticket submitted. Our team will follow up by email.",
      );
      setSubject("");
      setMessage("");
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response
        ?.status;
      if (status === 403) {
        const msg = `In-app support ticket submission is currently restricted to client accounts on the server. Please email ${SUPPORT_EMAIL} directly — your message has been kept below so you can send it in one click.`;
        setSubmitError(msg);
        toast.error(
          "In-app submission is unavailable for nutritionist accounts. Please use direct email.",
        );
      } else {
        const msg =
          "We couldn't send your support ticket right now. Your message has been preserved — please try again or email us directly.";
        setSubmitError(msg);
        toast.error("Could not submit support ticket.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    subject.trim() || `${BRAND_NAME} Nutritionist Support`,
  )}&body=${encodeURIComponent(message.trim())}`;

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <PageHeader
        title="Support"
        description={`Need help with your ${BRAND_NAME} practice account, schedule, or marketplace plans? Reach out below.`}
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="border-border shadow-xs md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageSquare
                className="h-5 w-5 text-brand"
                aria-hidden="true"
              />
              Submit a Support Ticket
            </CardTitle>
            <CardDescription>
              Describe your issue and our team will reply to your registered
              email address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {submitError ? (
              <div
                role="alert"
                className="mb-5 flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <p className="leading-relaxed">{submitError}</p>
                </div>
                <div>
                  <Button asChild size="sm" variant="outline">
                    <a href={mailtoHref}>
                      <Mail className="h-4 w-4" aria-hidden="true" />
                      Send via Email ({SUPPORT_EMAIL})
                    </a>
                  </Button>
                </div>
              </div>
            ) : null}

            <form onSubmit={submitFeedback} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nutritionist-support-subject">
                  Subject / Topic
                </Label>
                <Input
                  id="nutritionist-support-subject"
                  required
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  placeholder="e.g. Plan approval question, Schedule issue"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="nutritionist-support-message">Message</Label>
                <Textarea
                  id="nutritionist-support-message"
                  required
                  rows={6}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (submitError) setSubmitError(null);
                  }}
                  placeholder="Share relevant details so we can help quickly..."
                />
              </div>
              <Button
                type="submit"
                disabled={submitting || !subject.trim() || !message.trim()}
                isLoading={submitting}
                className="w-full"
              >
                {!submitting ? (
                  <Send className="h-4 w-4" aria-hidden="true" />
                ) : null}
                Submit Support Ticket
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-border shadow-xs">
            <CardContent className="space-y-3 p-5">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <HelpCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                Quick Links
              </h2>
              <div className="space-y-2">
                <Link
                  href="/faq"
                  className="group flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3 text-sm transition-colors hover:border-brand/40 hover:bg-muted/60"
                >
                  <BookOpen
                    className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-brand"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-foreground">
                    FAQ &amp; Help Center
                  </span>
                  <ChevronRight
                    className="ml-auto h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
                <Link
                  href="/services"
                  className="group flex items-center gap-3 rounded-xl border border-border bg-muted/30 p-3 text-sm transition-colors hover:border-brand/40 hover:bg-muted/60"
                >
                  <BookOpen
                    className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-brand"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-foreground">
                    {BRAND_NAME} Services Guide
                  </span>
                  <ChevronRight
                    className="ml-auto h-4 w-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border shadow-xs">
            <CardContent className="space-y-2.5 p-5 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="text-xs text-muted-foreground">
                Prefer direct email?
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="block break-all text-sm font-semibold text-brand hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
