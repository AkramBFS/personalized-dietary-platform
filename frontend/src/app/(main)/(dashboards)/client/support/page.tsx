"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  FileText,
  HelpCircle,
  Mail,
  MessageSquare,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import api, { getUserFacingErrorMessage } from "@/lib/api";
import { SUPPORT_EMAIL } from "@/lib/brand";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";

export default function SupportPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setSubmitting(true);
    try {
      await api.post("/client/feedback/", {
        subject: subject.trim(),
        message: message.trim(),
      });
      toast.success("Support inquiry submitted. Our team will respond soon.");
      setSubject("");
      setMessage("");
    } catch (err) {
      console.error("Failed to submit client support inquiry:", err);
      toast.error(
        getUserFacingErrorMessage(
          err,
          "Could not submit your inquiry right now. Your message has been kept below so you can try again.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Support"
        description="Submit a question or issue directly to the SVMB support team."
      />

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="shadow-xs md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-card-foreground">
              <MessageSquare className="h-5 w-5 text-brand" aria-hidden="true" />
              Submit an Inquiry
            </CardTitle>
            <CardDescription>
              Describe your question and we will reply to your account email.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submitFeedback} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="client-support-subject">Subject</Label>
                <Input
                  id="client-support-subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Billing question, Meal plan access"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="client-support-message">Message</Label>
                <Textarea
                  id="client-support-message"
                  required
                  rows={6}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Provide as much detail as possible so we can help quickly..."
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
                Submit Inquiry
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="shadow-xs">
            <CardContent className="space-y-3 p-5">
              <h2 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <HelpCircle className="h-4 w-4 text-brand" aria-hidden="true" />
                Helpful Resources
              </h2>
              <div className="space-y-2">
                {[
                  { href: "/faq", label: "FAQ & Knowledge Base" },
                  { href: "/privacypolicy", label: "Privacy Policy" },
                  { href: "/terms", label: "Terms of Service" },
                ].map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="flex items-center gap-2.5 rounded-lg border border-border bg-background p-3 text-sm font-medium text-foreground transition-colors hover:border-brand/40 hover:text-brand"
                  >
                    <FileText
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <span>{link.label}</span>
                    <ExternalLink
                      className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-xs">
            <CardContent className="space-y-2.5 p-5 text-center">
              <Mail className="mx-auto h-7 w-7 text-brand" aria-hidden="true" />
              <p className="text-xs text-muted-foreground">
                Prefer email? Reach our team directly:
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-block text-sm font-semibold text-brand hover:underline"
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
