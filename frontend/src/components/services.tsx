"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import {
  LEGACY_SERVICE_HASH_MAP,
  SVMB_SERVICES,
} from "@/components/services/serviceData";

const PATH_COMPARISON = [
  {
    need: "Daily tracking without guesswork",
    path: "AI Calorie Estimation",
    access: "SVMB Pro subscription",
    href: "/services/ai-calorie-estimation",
  },
  {
    need: "Live 1-on-1 clinical guidance",
    path: "Online Consultations",
    access: "Pay per session",
    href: "/consultations",
  },
  {
    need: "Custom plan built for your health profile",
    path: "Personalized Dietary Plans",
    access: "Created with your nutritionist",
    href: "/services/personalized-plans",
  },
  {
    need: "Self-paced structured meal plan",
    path: "Plan Marketplace",
    access: "One-time purchase",
    href: "/marketplace",
  },
  {
    need: "Ramadan or seasonal routine structure",
    path: "Seasonal Programs",
    access: "Standalone marketplace plans",
    href: "/services/seasonal-programs",
  },
];

export default function ServicesHub() {
  const router = useRouter();

  // Preserve backwards compatibility for legacy /services#<section> links
  useEffect(() => {
    if (typeof window === "undefined") return;
    const target = LEGACY_SERVICE_HASH_MAP[window.location.hash];
    if (target) {
      router.replace(target);
    }
  }, [router]);

  const handleExploreServices = () => {
    const el = document.getElementById("service-directory");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="bg-background text-foreground font-sans antialiased pt-28 pb-24">
      <div className="mx-auto max-w-6xl px-6 space-y-24">
        {/* Hub Hero */}
        <section className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent/60 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-brand">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              SVMB Services
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.08]">
              One Platform,{" "}
              <span className="text-brand">Five Dedicated Paths</span>
            </h1>

            <p className="text-lg leading-relaxed text-muted-foreground max-w-xl">
              Explore each SVMB capability on its own dedicated page — from
              AI-assisted meal estimation and 1-on-1 consultations to custom
              plans, ready-made protocols, and seasonal programs.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleExploreServices}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-btn-primary px-6 text-sm font-semibold text-button-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Explore Services
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <Button asChild variant="outline" size="lg">
                <Link href="/register">Create Free Account</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                <img
                  src="/branding/Expert-call.jpg"
                  alt="SVMB nutrition care combining human expertise and digital tools"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex items-start gap-4 p-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent text-brand">
                  <Heart className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-card-foreground">
                    Built for sustainable adherence
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Start with one service and combine others anytime — no
                    mandatory subscription to book consultations or buy plans.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Service Directory Grid */}
        <section
          id="service-directory"
          aria-labelledby="service-directory-heading"
          className="space-y-10 scroll-mt-24"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Dedicated Feature Pages
            </p>
            <h2
              id="service-directory-heading"
              className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
            >
              Choose a service to dive deeper
            </h2>
            <p className="mt-3 text-base text-muted-foreground">
              Every core offering has its own focused page with workflow
              details, access terms, and direct next steps.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {SVMB_SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <article
                  key={service.slug}
                  className="flex flex-col justify-between rounded-xl border border-border bg-card p-6 transition-colors hover:border-brand/50"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-brand">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                        {service.accessBadge}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-xl font-bold text-card-foreground">
                        {service.title}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-brand">
                        {service.tagline}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {service.description}
                    </p>

                    <ul className="space-y-2 border-t border-border pt-4">
                      {service.highlights.map((highlight) => (
                        <li
                          key={highlight}
                          className="flex items-start gap-2.5 text-sm text-card-foreground"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-brand"
                            aria-hidden="true"
                          />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-6 pt-4 border-t border-border">
                    <Button asChild className="w-full">
                      <Link href={service.href}>
                        {service.primaryCtaLabel}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Quick Path Guide */}
        <section
          aria-labelledby="path-guide-heading"
          className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Quick Guide
            </p>
            <h2
              id="path-guide-heading"
              className="mt-1.5 font-display text-2xl font-bold tracking-tight text-card-foreground sm:text-3xl"
            >
              Not sure where to start?
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Match your immediate goal with the right SVMB feature. You can
              combine any of these inside the same account.
            </p>
          </div>

          <div className="divide-y divide-border rounded-xl border border-border bg-background/50">
            {PATH_COMPARISON.map((row) => (
              <div
                key={row.href}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    {row.need}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {row.path} · {row.access}
                  </p>
                </div>
                <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
                  <Link href={row.href}>
                    View Service
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
