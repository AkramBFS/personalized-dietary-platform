"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, HelpCircle, Plus } from "lucide-react";
import { BRAND_NAME, SUPPORT_EMAIL } from "@/lib/brand";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FaqItem {
  q: string;
  a: string;
  link?: { href: string; label: string };
}

interface FaqCategory {
  id: string;
  label: string;
  title: string;
  items: FaqItem[];
}

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: "general",
    label: "01 General",
    title: "General",
    items: [
      {
        q: `What is ${BRAND_NAME}?`,
        a: `${BRAND_NAME} is a personalized dietary assessment platform combining online 1-on-1 consultations with certified nutritionists, structured meal plans, and AI-assisted calorie tracking.`,
      },
      {
        q: `Who is ${BRAND_NAME} built for?`,
        a: `${BRAND_NAME} supports anyone pursuing sustainable nutrition habits — including individuals navigating weight management, metabolic or hormonal considerations, postpartum transitions, or busy daily schedules.`,
      },
      {
        q: "Is this a medical diagnosis service?",
        a: `No. ${BRAND_NAME} does not provide medical diagnosis or medical treatment. Consultations are delivered by qualified nutrition professionals, and AI meal estimates are for educational awareness and self-monitoring only.`,
      },
    ],
  },
  {
    id: "ai-tracking",
    label: "02 AI Tracking",
    title: "AI-Assisted Calorie Tracking",
    items: [
      {
        q: "How does AI calorie estimation work?",
        a: "Upload a photo of your meal and our vision pipeline identifies visible ingredients, estimates portions, and returns an editable calorie and macronutrient summary before you save it to your daily log.",
        link: {
          href: "/services/ai-calorie-estimation",
          label: "Learn more about AI Calorie Estimation",
        },
      },
      {
        q: "How accurate are AI calorie estimates?",
        a: "Photo-based estimates are approximate and depend on lighting, portion visibility, and cooking methods. Every detected ingredient remains editable before saving so you stay in control.",
      },
      {
        q: "Can I track calories without a nutritionist?",
        a: "Yes. Manual logging is included with every free client account, and SVMB Pro unlocks AI photo estimation independently of consultations or marketplace plans.",
      },
    ],
  },
  {
    id: "consultations",
    label: "03 Consultations",
    title: "Online Nutrition Consultations",
    items: [
      {
        q: "How do online consultations work?",
        a: "Browse verified SVMB nutritionists by specialty, language, and session rate, pick an open time slot, and meet 1-on-1 online. You can book advice-only sessions or consultations with a custom plan included.",
        link: {
          href: "/consultations",
          label: "Explore Online Consultations",
        },
      },
      {
        q: "Are consultations available internationally?",
        a: "Yes. Sessions take place online via video call, so you can work with certified practitioners regardless of location.",
      },
      {
        q: "Can my personalized plan be updated over time?",
        a: "Yes. Nutritionists can monitor client progress and adjust multi-day plans based on your feedback and changing routines.",
      },
    ],
  },
  {
    id: "services-payments",
    label: "04 Services & Payments",
    title: "Services, Plans & Payments",
    items: [
      {
        q: `What services are available on ${BRAND_NAME}?`,
        a: `${BRAND_NAME} offers AI calorie estimation, online 1-on-1 consultations, personalized dietary plans, a ready-made plan marketplace, and seasonal programs.`,
        link: {
          href: "/services",
          label: "Browse all SVMB Services",
        },
      },
      {
        q: "Do I need a subscription to buy a meal plan or consultation?",
        a: "No. Consultations and marketplace meal plans are paid individually as one-time purchases. SVMB Pro is an optional subscription for AI photo calorie tracking.",
      },
      {
        q: "Are seasonal programs such as Ramadan plans available?",
        a: "Yes. Seasonal programs are offered as standalone plans inside the SVMB Plan Marketplace.",
        link: {
          href: "/services/seasonal-programs",
          label: "View Seasonal Programs",
        },
      },
    ],
  },
  {
    id: "accounts",
    label: "05 Accounts",
    title: "Accounts & Access",
    items: [
      {
        q: "Do I need an account to browse?",
        a: "You can browse services, marketplace previews, nutritionists, blog articles, and the public community without an account. Creating a free account is required to log meals, book consultations, or purchase plans.",
      },
      {
        q: "How do nutritionists join the platform?",
        a: "Certified practitioners can submit an application with their credentials and license documentation. Our review team verifies every application before approving dashboard access.",
        link: {
          href: "/register/nutritionist",
          label: "Apply as a Nutritionist",
        },
      },
    ],
  },
  {
    id: "privacy",
    label: "06 Privacy & Support",
    title: "Privacy & Support",
    items: [
      {
        q: "How is my personal and health data protected?",
        a: "Personal and health metrics are used solely to deliver your nutrition experience and are safeguarded using encrypted connections and strict access controls.",
        link: {
          href: "/privacypolicy",
          label: "Read our Privacy Policy",
        },
      },
      {
        q: "How can I contact support?",
        a: `Signed-in users can submit inquiries directly from their dashboard Support page, or reach our team at ${SUPPORT_EMAIL}.`,
      },
    ],
  },
];

export default function FAQPage() {
  const [activeSection, setActiveSection] = useState("general");
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({
    "general-0": true,
  });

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

  const toggleItem = (key: string) => {
    setOpenItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="mx-auto max-w-6xl bg-background px-6 pt-28 pb-24 text-foreground">
      {/* Header */}
      <header className="mb-14 max-w-3xl space-y-5">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand">
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          Knowledge Base
        </div>
        <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Frequently Asked <span className="text-brand">Questions</span>
        </h1>
        <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
          Clear answers about {BRAND_NAME} consultations, meal plans, AI calorie
          tracking, accounts, and privacy.
        </p>
      </header>

      {/* Mobile Category Dropdown */}
      <div className="mb-8 md:hidden">
        <label
          htmlFor="faq-toc-mobile"
          className="mb-2 block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          Jump to topic
        </label>
        <Select value={activeSection} onValueChange={jumpToSection}>
          <SelectTrigger id="faq-toc-mobile" className="w-full bg-card">
            <SelectValue placeholder="Choose a topic" />
          </SelectTrigger>
          <SelectContent>
            {FAQ_CATEGORIES.map((category) => (
              <SelectItem key={category.id} value={category.id}>
                {category.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
        {/* Desktop Sticky TOC */}
        <aside className="hidden md:col-span-3 md:block">
          <nav
            aria-label="FAQ categories"
            className="sticky top-28 flex flex-col gap-3 border-l border-border pl-4"
          >
            {FAQ_CATEGORIES.map((category) => {
              const isActive = activeSection === category.id;
              return (
                <a
                  key={category.id}
                  href={`#${category.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    jumpToSection(category.id);
                  }}
                  aria-current={isActive ? "location" : undefined}
                  className={`text-xs font-semibold uppercase tracking-wider transition-colors ${
                    isActive
                      ? "text-brand"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {category.label}
                </a>
              );
            })}
          </nav>
        </aside>

        {/* FAQ Accordion Sections */}
        <article className="max-w-3xl space-y-16 md:col-span-9">
          {FAQ_CATEGORIES.map((category, catIndex) => (
            <section
              key={category.id}
              id={category.id}
              className="scroll-mt-28 space-y-5"
            >
              <div>
                <p className="font-mono text-xs font-semibold uppercase tracking-widest text-brand">
                  0{catIndex + 1} · {category.title}
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-foreground sm:text-3xl">
                  {category.title}
                </h2>
              </div>

              <div className="space-y-3">
                {category.items.map((item, itemIndex) => {
                  const key = `${category.id}-${itemIndex}`;
                  const isOpen = Boolean(openItems[key]);
                  const panelId = `faq-panel-${key}`;

                  return (
                    <div
                      key={key}
                      className="overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-brand/50"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleItem(key)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-6 sm:py-5"
                      >
                        <span className="text-base font-semibold text-card-foreground sm:text-lg">
                          {item.q}
                        </span>
                        <Plus
                          className={`h-5 w-5 shrink-0 text-brand transition-transform duration-200 ${
                            isOpen ? "rotate-45" : "rotate-0"
                          }`}
                          aria-hidden="true"
                        />
                      </button>

                      {isOpen ? (
                        <div
                          id={panelId}
                          className="border-t border-border px-5 py-4 text-sm leading-relaxed text-muted-foreground sm:px-6 sm:py-5 sm:text-base space-y-3"
                        >
                          <p>{item.a}</p>
                          {item.link ? (
                            <div>
                              <Link
                                href={item.link.href}
                                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline underline-offset-4"
                              >
                                {item.link.label}
                                <ArrowRight
                                  className="h-4 w-4"
                                  aria-hidden="true"
                                />
                              </Link>
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
