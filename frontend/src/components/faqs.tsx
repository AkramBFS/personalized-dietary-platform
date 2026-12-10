"use client";

import { motion } from "framer-motion";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Activity,
  ArrowRight,
  Brain,
  CreditCard,
  HelpCircle,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { BRAND_NAME } from "@/lib/brand";

const faqItems = [
  {
    id: "item-1",
    Icon: Brain,
    question: "How does the AI calorie estimation work?",
    answer:
      "Upload a photo of your meal and SVMB analyzes it using computer vision to identify food items and estimate portion masses and macronutrients. You can review and adjust portions before saving. Estimates are built for daily awareness and do not replace clinical diagnosis.",
  },
  {
    id: "item-2",
    Icon: UserCheck,
    question: "How do online nutrition consultations work?",
    answer:
      "After creating an account and completing your health profile, choose a verified nutritionist from our directory and pick an available time slot. Sessions cover your health history, goals, and optional custom multi-day meal plans.",
  },
  {
    id: "item-3",
    Icon: CreditCard,
    question: "How do subscriptions and plan purchases work?",
    answer:
      "You can buy individual meal plans or 1-on-1 consultations without an ongoing subscription. Upgrading to SVMB Pro unlocks AI photo calorie estimation on a monthly or yearly billing cycle.",
  },
  {
    id: "item-4",
    Icon: Activity,
    question: "Can I use SVMB without booking a consultation?",
    answer:
      "Yes. You can log meals manually on the Free plan, upgrade to Pro for AI photo estimation, or purchase ready-made protocols and seasonal programs directly from the Plan Marketplace.",
  },
];

export default function FAQsSection() {
  return (
    <section
      id="faq-section"
      className="relative z-20 w-full border-t border-border/60 bg-background py-20 sm:py-24"
    >
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-start">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-5 space-y-5"
          >
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">
              Questions &amp; Answers
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Got questions? We&apos;ve got clear answers.
            </h2>
            <p className="text-base text-muted-foreground leading-relaxed">
              Learn how {BRAND_NAME} handles AI photo analysis, verified nutritionist
              consultations, marketplace plans, and data privacy.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild>
                <Link href="/faq">
                  <HelpCircle className="size-4" aria-hidden="true" />
                  Read full FAQ
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/about">
                  About {BRAND_NAME}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </motion.div>

          {/* Right Column */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-7"
          >
            <Accordion type="single" collapsible className="w-full space-y-3">
              {faqItems.map(({ id, Icon, question, answer }) => (
                <AccordionItem
                  key={id}
                  value={id}
                  className="rounded-xl border border-border bg-card px-5 py-1 shadow-xs data-[state=open]:border-primary/50"
                >
                  <AccordionTrigger className="hover:no-underline py-4 text-left">
                    <div className="flex items-center gap-3.5">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                        <Icon className="size-5" aria-hidden="true" />
                      </span>
                      <span className="text-base font-semibold text-foreground">
                        {question}
                      </span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5 pt-1">
                    <p className="pl-14 pr-2 text-sm leading-relaxed text-muted-foreground">
                      {answer}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
