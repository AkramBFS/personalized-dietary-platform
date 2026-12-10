"use client";

import Link from "next/link";
import React from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { ArrowRight, Stethoscope, UserPlus } from "lucide-react";
import { BRAND_NAME } from "@/lib/brand";

export default function CallToAction() {
  return (
    <section
      id="cta"
      className="relative z-20 w-full border-t border-border/60 bg-background py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-2xl border border-border bg-card p-8 sm:p-12 shadow-sm"
        >
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-accent px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
              <UserPlus className="size-3.5" aria-hidden="true" />
              Ready when you are
            </span>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight text-foreground">
              Start building better{" "}
              <span className="text-primary">daily nutrition habits</span>
            </h2>

            <p className="text-base text-muted-foreground leading-relaxed max-w-xl">
              Join {BRAND_NAME} to log meals, explore structured plans from verified
              nutritionists, and keep your progress clear and measurable.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg" className="px-6 font-semibold">
                <Link href="/register">
                  Create Free Account
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>

              <Button asChild variant="outline" size="lg">
                <Link href="/register/nutritionist">
                  <Stethoscope className="size-4" aria-hidden="true" />
                  Apply as a Nutritionist
                </Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://plus.unsplash.com/premium_photo-1733342485605-42058eb2daf3?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
                alt={`Healthy meal planning on ${BRAND_NAME}`}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
