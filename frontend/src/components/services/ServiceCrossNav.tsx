import Link from "next/link";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { SVMB_SERVICES, type ServiceSlug } from "./serviceData";

interface ServiceCrossNavProps {
  currentSlug: ServiceSlug;
}

export function ServiceCrossNav({ currentSlug }: ServiceCrossNavProps) {
  const otherServices = SVMB_SERVICES.filter(
    (service) => service.slug !== currentSlug,
  );

  return (
    <section
      aria-labelledby="other-services-heading"
      className="border-t border-border bg-muted/20 py-16 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-6">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              SVMB Ecosystem
            </p>
            <h2
              id="other-services-heading"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
            >
              Explore other SVMB services
            </h2>
          </div>
          <Link
            href="/services"
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand transition-colors hover:text-brand/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
            All Services Overview
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {otherServices.map((service) => {
            const Icon = service.icon;
            return (
              <Link
                key={service.slug}
                href={service.href}
                className="group flex flex-col justify-between rounded-xl border border-border bg-card p-5 transition-colors hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-brand">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                      {service.accessBadge}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-card-foreground group-hover:text-brand transition-colors">
                    {service.shortTitle}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground line-clamp-2">
                    {service.tagline}
                  </p>
                </div>

                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
                  Explore
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
