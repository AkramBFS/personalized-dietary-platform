"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Database,
  Eye,
  FileEdit,
  LayoutGrid,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { BRAND_NAME, PRIVACY_EMAIL } from "@/lib/brand";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/Button";

const NAV_LINKS = [
  { id: "overview", label: "01 Overview" },
  { id: "taxonomy", label: "02 Information Collected" },
  { id: "utility", label: "03 How We Use Data" },
  { id: "governance", label: "04 AI & Food Images" },
  { id: "sovereignty", label: "05 Sharing & Security" },
  { id: "agency", label: "06 Your Rights" },
  { id: "contact", label: "07 Contact" },
];

export default function PrivacyPolicy() {
  const [activeSection, setActiveSection] = useState<string>("overview");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-20% 0px -60% 0px",
        threshold: 0,
      },
    );

    const sections = document.querySelectorAll("article section[id]");
    sections.forEach((section) => observer.observe(section));

    return () => {
      sections.forEach((section) => observer.unobserve(section));
    };
  }, []);

  const jumpToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="mx-auto max-w-6xl bg-background px-6 pt-28 pb-24 text-foreground">
      {/* Header */}
      <header className="mb-14 max-w-3xl space-y-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          Data Protection Framework
        </p>
        <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Privacy <span className="text-brand">Policy</span>
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          How {BRAND_NAME} collects, processes, and safeguards personal and
          health-related information across our dietary assessment platform.
        </p>
        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span>Effective</span>
          <span className="h-px w-6 bg-border" aria-hidden="true" />
          <span className="text-foreground">April 2026</span>
        </div>
      </header>

      {/* Mobile TOC Selector */}
      <div className="mb-8 md:hidden">
        <label
          htmlFor="privacy-toc-mobile"
          className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Jump to section
        </label>
        <Select value={activeSection} onValueChange={jumpToSection}>
          <SelectTrigger id="privacy-toc-mobile" className="w-full bg-card">
            <SelectValue placeholder="Select a section" />
          </SelectTrigger>
          <SelectContent>
            {NAV_LINKS.map((link) => (
              <SelectItem key={link.id} value={link.id}>
                {link.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
        {/* Desktop Sticky TOC */}
        <aside className="hidden md:col-span-3 md:block">
          <nav
            aria-label="Privacy policy sections"
            className="sticky top-28 flex flex-col gap-3 border-l border-border pl-4"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.id;
              return (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpToSection(link.id);
                  }}
                  aria-current={isActive ? "location" : undefined}
                  className={`text-xs font-semibold uppercase tracking-wider transition-colors ${
                    isActive
                      ? "text-brand"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>
        </aside>

        {/* Sections */}
        <article className="max-w-3xl space-y-16 md:col-span-9">
          {/* 01 Overview */}
          <section id="overview" className="scroll-mt-28 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              01 / Introduction
            </p>
            <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
              Overview
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-muted-foreground">
              <p>
                At {BRAND_NAME}, we treat personal health information as deeply
                sensitive. This Privacy Policy explains how we collect, use, and
                protect information entrusted to us for personalized nutrition
                consultations, meal plans, and AI-assisted calorie tracking.
              </p>
              <p>
                By using {BRAND_NAME}, you agree to the practices described in
                this document. We do not sell personal data, and we do not run
                third-party behavioral advertising. Data is processed solely to
                deliver nutrition guidance, account features, and platform
                reliability.
              </p>
            </div>
          </section>

          {/* 02 Information Collected */}
          <section id="taxonomy" className="scroll-mt-28 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand">
                02 / Data Classification
              </p>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Information We Collect
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                {
                  title: "Personal & Account Data",
                  body: "Name, email address, age, gender, and credentials required for secure authentication, billing receipts, and consultation follow-up.",
                },
                {
                  title: "Health & Lifestyle Profile",
                  body: "Height, weight, activity level, dietary preferences, wellness goals, and disclosed health conditions used to personalize nutrition guidance.",
                },
                {
                  title: "Meal Photos for AI Analysis",
                  body: "Meal images voluntarily uploaded for AI food recognition and calorie estimation. Images are processed for analysis and kept under strict access controls.",
                },
                {
                  title: "Technical Metadata",
                  body: "Session identifiers, device/browser details, IP address, and operational logs required for security, abuse prevention, and diagnostics.",
                },
              ].map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-border bg-card p-5 space-y-2"
                >
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-brand">
                    {card.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 03 How We Use Information */}
          <section id="utility" className="scroll-mt-28 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand">
                03 / Purpose
              </p>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                How We Use Information
              </h2>
            </div>

            <ul className="space-y-3.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              {[
                "Deliver personalized dietary plans, consultations, and daily calorie tracking features.",
                "Operate and maintain AI-assisted food recognition and macronutrient estimation.",
                "Manage accounts, subscriptions, payments, and nutritionist credential verification.",
                "Support communication between clients, certified nutritionists, and platform support.",
                "Maintain security, prevent abuse, and improve platform reliability.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 04 AI Governance */}
          <section id="governance" className="scroll-mt-28">
            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-brand">
                  <Cpu className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-brand">
                    04 / AI Governance
                  </p>
                  <h2 className="font-display text-2xl font-bold text-card-foreground">
                    AI & Food Image Processing
                  </h2>
                </div>
              </div>

              <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
                <p>
                  {BRAND_NAME} uses computer vision and machine learning models
                  to help estimate meal calories and macronutrients. AI results
                  are intended for everyday awareness and self-monitoring — not
                  medical diagnosis.
                </p>
                <p>
                  Calorie estimates are approximate and can vary based on image
                  lighting, portion size, and preparation methods.
                </p>
                <div className="rounded-xl border border-brand/25 bg-brand/5 p-4 text-sm font-medium text-foreground">
                  Personal health records and uploaded meal photos are never
                  sold or used to train public third-party advertising models.
                </div>
              </div>
            </div>
          </section>

          {/* 05 Sharing & Security */}
          <section id="sovereignty" className="scroll-mt-28 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand">
                05 / Security
              </p>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Data Sharing & Security
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              We do not sell or commercialize personal or health data.
              Information is shared only when strictly required to operate{" "}
              {BRAND_NAME} or comply with applicable law.
            </p>

            <div className="space-y-4 rounded-xl border border-border bg-card p-6">
              {[
                {
                  icon: LayoutGrid,
                  title: "Infrastructure & Payment Providers",
                  body: "Cloud hosting and payment processors (such as Stripe) operating under strict confidentiality and security obligations.",
                },
                {
                  icon: ShieldCheck,
                  title: "Legal Compliance",
                  body: "Disclosure only when required by applicable laws, court orders, or regulatory obligations.",
                },
                {
                  icon: Database,
                  title: "Encryption & Access Controls",
                  body: "Data is protected in transit with HTTPS and guarded by role-based access controls and HttpOnly session cookies.",
                },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div key={row.title} className="flex items-start gap-3.5">
                    <Icon
                      className="mt-0.5 h-5 w-5 shrink-0 text-brand"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-sm font-semibold text-card-foreground">
                        {row.title}
                      </h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {row.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 06 Your Rights */}
          <section id="agency" className="scroll-mt-28 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-brand">
                06 / Your Control
              </p>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Your Privacy Rights
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              Depending on your jurisdiction, you may request the following
              actions regarding your personal data:
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  icon: Eye,
                  title: "Access",
                  desc: "Request a copy of the personal and health data stored on your account.",
                },
                {
                  icon: FileEdit,
                  title: "Correction",
                  desc: "Update inaccurate profile metrics directly in settings or by request.",
                },
                {
                  icon: Trash2,
                  title: "Deletion",
                  desc: "Request removal of your account and associated personal data.",
                },
              ].map((right) => {
                const Icon = right.icon;
                return (
                  <div
                    key={right.title}
                    className="rounded-xl border border-border bg-card p-5 text-center space-y-2"
                  >
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-brand">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-card-foreground">
                      {right.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {right.desc}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="space-y-5 pt-2">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  Cookies & Sessions
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {BRAND_NAME} uses essential cookies only to maintain secure
                  authenticated sessions and core functionality. No third-party
                  advertising cookies are set.
                </p>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  Age Eligibility
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {BRAND_NAME} is not intended for children. We do not knowingly
                  collect personal or health data from minors without proper
                  consent.
                </p>
              </div>
            </div>
          </section>

          {/* 07 Contact */}
          <section id="contact" className="scroll-mt-28">
            <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-bold text-card-foreground">
                  Privacy Inquiries
                </h2>
                <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                  For privacy questions, data access requests, or deletion
                  inquiries, contact our privacy team directly.
                </p>
              </div>
              <Button asChild className="shrink-0">
                <a href={`mailto:${PRIVACY_EMAIL}`}>{PRIVACY_EMAIL}</a>
              </Button>
            </div>
          </section>
        </article>
      </div>
    </div>
  );
}
