"use client";

import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  Brain,
  Video,
  ClipboardList,
  Users,
  BadgeCheck,
  ArrowUpRight,
  Store,
  Calendar,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  isHeroGlReady,
  subscribeHeroGl,
} from "@/components/landing/heroGlStore";
import {
  getNutritionists,
  resolveApiUrl,
  type NutritionistListItem,
} from "@/lib/api";
import { formatNutritionistName } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const servicesData = [
  {
    id: "ai-tracker",
    title: "AI Calorie Estimation",
    icon: Brain,
    description:
      "Snap a meal photo to estimate portion masses, calories, and macros in seconds — then review and adjust before logging.",
    image:
      "https://plus.unsplash.com/premium_photo-1743169049314-0666e8e35ca3?q=80&w=870&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    link: "/services/ai-calorie-estimation",
  },
  {
    id: "online-consultations",
    title: "Online Consultations",
    icon: Video,
    description:
      "Book private 1-on-1 video sessions with verified nutritionists. Discuss your health history, goals, and next steps directly.",
    image: "/branding/Expert-call.jpg",
    link: "/consultations",
  },
  {
    id: "personalized-plans",
    title: "Personalized Meal Plans",
    icon: ClipboardList,
    description:
      "Receive a custom multi-day dietary plan authored around your biometrics, preferences, and clinical needs after a consultation.",
    image:
      "https://images.unsplash.com/photo-1543362906-acfc16c67564?auto=format&fit=crop&q=80&w=1000",
    link: "/services/personalized-plans",
  },
  {
    id: "plan-marketplace",
    title: "Plan Marketplace",
    icon: Store,
    description:
      "Browse ready-to-follow meal protocols created by certified nutritionists and start tracking immediately without booking a session.",
    image: "/branding/marketplace.png",
    link: "/marketplace",
  },
  {
    id: "seasonal-programs",
    title: "Seasonal Programs",
    icon: Calendar,
    description:
      "Follow time-specific nutrition guides tailored for Ramadan fasting, seasonal transitions, and short-term routine shifts.",
    image:
      "https://images.unsplash.com/photo-1526016650454-68a6f488910a?q=80&w=774&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    link: "/services/seasonal-programs",
  },
  {
    id: "community-feed",
    title: "Community Feed",
    icon: Users,
    description:
      "Share meals, read curated posts, and stay accountable inside a moderated community of SVMB members.",
    image:
      "https://images.unsplash.com/photo-1528629297340-d1d466945dc5?auto=format&fit=crop&q=80&w=1000",
    link: "/community",
  },
];

interface StaffShowcaseCard {
  id: string;
  name: string;
  role: string;
  image: string;
  href: string;
  meta?: string;
}

// Honest non-fictional specialty showcase cards used only when live directory is unavailable
const SPECIALTY_FALLBACK_CARDS: StaffShowcaseCard[] = [
  {
    id: "clinical",
    name: "Clinical Nutrition",
    role: "Verified SVMB Specialists",
    image: "/professionals/pf2.jpg",
    href: "/consultations/nutritionists",
    meta: "Browse certified practitioners",
  },
  {
    id: "sports",
    name: "Sports & Performance",
    role: "Verified SVMB Specialists",
    image: "/professionals/mj.jpg",
    href: "/consultations/nutritionists",
    meta: "Browse certified practitioners",
  },
  {
    id: "metabolic",
    name: "Weight & Metabolic Care",
    role: "Verified SVMB Specialists",
    image: "/professionals/mj2.jpg",
    href: "/consultations/nutritionists",
    meta: "Browse certified practitioners",
  },
  {
    id: "wellness",
    name: "Everyday Balanced Eating",
    role: "Verified SVMB Specialists",
    image: "/professionals/mj3.jpg",
    href: "/consultations/nutritionists",
    meta: "Browse certified practitioners",
  },
];

export default function ContentSection() {
  const containerRef = useRef<HTMLElement>(null);
  const panel1Ref = useRef<HTMLDivElement>(null);
  const panel2Ref = useRef<HTMLDivElement>(null);
  const panel3Ref = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [staffCards, setStaffCards] = useState<StaffShowcaseCard[]>(
    SPECIALTY_FALLBACK_CARDS,
  );

  // Load real verified nutritionists from the public directory when available
  useEffect(() => {
    let mounted = true;
    async function loadStaff() {
      try {
        const res = await getNutritionists();
        const rawList: NutritionistListItem[] = Array.isArray(res)
          ? res
          : Array.isArray(res?.results)
          ? res.results
          : [];
        if (mounted && rawList.length > 0) {
          const fallbackPhotos = [
            "/professionals/pf2.jpg",
            "/professionals/mj.jpg",
            "/professionals/mj2.jpg",
            "/professionals/mj3.jpg",
          ];
          const mapped: StaffShowcaseCard[] = rawList.slice(0, 4).map((n, idx) => ({
            id: String(n.nutritionist_id),
            name: formatNutritionistName(n.username),
            role: n.specialization_name || "Certified Nutritionist",
            image:
              resolveApiUrl(n.profile_photo_url) ||
              fallbackPhotos[idx % fallbackPhotos.length],
            href: `/consultations/schedule?id=${n.nutritionist_id}`,
            meta:
              typeof n.years_experience === "number" && n.years_experience > 0
                ? `${n.years_experience} yrs experience`
                : "Certified Practitioner",
          }));
          setStaffCards(mapped);
        }
      } catch {
        // Keep honest non-fictional specialty cards linking to /consultations/nutritionists
      }
    }
    void loadStaff();
    return () => {
      mounted = false;
    };
  }, []);

  // Keep Section 2's 3-panel right-to-left horizontal scroll reveal on desktop
  // without coupling it to the sections that follow.
  useGSAP(
    () => {
      const container = containerRef.current;
      const panel1 = panel1Ref.current;
      const panel2 = panel2Ref.current;
      const panel3 = panel3Ref.current;
      if (!container || !panel1 || !panel2 || !panel3) return;

      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
        () => {
          gsap.set(panel1, { xPercent: 0, yPercent: 0, y: 0, opacity: 1 });
          gsap.set(panel2, { xPercent: 100, filter: "blur(0px)", opacity: 1 });
          gsap.set(panel3, { xPercent: 100 });

          // Scrubbed arrival for Panel 1 (active only when WebGL hero transition falls back)
          const arrival = gsap.fromTo(
            panel1,
            { yPercent: 8, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              ease: "power2.out",
              immediateRender: false,
              scrollTrigger: {
                trigger: container,
                start: "top 80%",
                end: "top top",
                scrub: 1,
              },
            },
          );

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: container,
              start: "top top",
              end: "+=2200",
              scrub: 0.8,
              pin: true,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });

          // Panel 1 -> Panel 2 slides right-to-left
          tl.fromTo(
            panel1,
            { xPercent: 0, opacity: 1 },
            {
              xPercent: -45,
              opacity: 0,
              ease: "power1.inOut",
              duration: 1,
              immediateRender: false,
            },
            0,
          );
          tl.to(panel2, { xPercent: 0, ease: "power1.inOut", duration: 1 }, 0);

          // Brief hold on title
          tl.to({}, { duration: 0.35 });

          // Panel 2 blurs softly as Panel 3 staff showcase slides in right-to-left
          tl.to(panel2, { filter: "blur(12px)", opacity: 0.35, ease: "none", duration: 1 });
          tl.to(panel3, { xPercent: 0, ease: "power1.out", duration: 1 }, "<");

          // Short hold on staff cards before naturally unpinning into Section 3
          tl.to({}, { duration: 0.4 });

          // GL mode: the scrubbed arrival above would play hidden under the
          // hero WebGL dissolve canvas, so it is replaced by a time-based reveal
          // that fires at the handoff (Services pin start) and reverses on scroll
          // back. The veil is a plate-colored layer (no opacity/xPercent writes on
          // panel 1, which the pinned timeline owns). Non-pin trigger only.
          const veil = veilRef.current;
          let teardownGlMode: (() => void) | undefined;
          if (veil) {
            const reveal = gsap
              .timeline({ paused: true })
              .fromTo(
                veil,
                { autoAlpha: 1 },
                {
                  autoAlpha: 0,
                  duration: 0.7,
                  ease: "power2.out",
                  immediateRender: false,
                },
                0,
              )
              .fromTo(
                panel1,
                { y: 28 },
                {
                  y: 0,
                  duration: 0.7,
                  ease: "power2.out",
                  immediateRender: false,
                },
                0,
              );

            const revealST = ScrollTrigger.create({
              trigger: container,
              start: "top top",
              onEnter: () => reveal.play(),
              onLeaveBack: () => reveal.reverse(),
            });

            const applyMode = () => {
              if (isHeroGlReady()) {
                arrival.scrollTrigger?.disable(false);
                revealST.enable(false, false);
                const past = revealST.scroll() >= revealST.start - 0.5;
                reveal.progress(past ? 1 : 0).pause();
                gsap.set(veil, { autoAlpha: past ? 0 : 1 });
                if (past) {
                  gsap.set(panel1, { yPercent: 0, y: 0 });
                  tl.scrollTrigger?.update();
                } else {
                  gsap.set(panel1, { yPercent: 0, opacity: 1, y: 28 });
                }
              } else {
                revealST.disable(false);
                reveal.pause(0);
                gsap.set(veil, { autoAlpha: 0 });
                gsap.set(panel1, { y: 0 });
                arrival.scrollTrigger?.enable(false, false);
                arrival.scrollTrigger?.update();
              }
            };

            applyMode();
            const unsubscribe = subscribeHeroGl(applyMode);
            teardownGlMode = () => {
              unsubscribe();
              revealST.kill();
              reveal.kill();
            };
          }

          return () => teardownGlMode?.();
        },
      );

      mm.add("(max-width: 767px), (prefers-reduced-motion: reduce)", () => {
        gsap.set([panel1, panel2, panel3], {
          clearProps: "transform,opacity,filter",
        });
        if (veilRef.current) {
          gsap.set(veilRef.current, { autoAlpha: 0 });
        }
      });
    },
    { scope: containerRef },
  );

  const activeService = servicesData[activeIndex];

  return (
    <section
      id="services"
      ref={containerRef}
      className="relative z-20 w-full md:h-dvh bg-background overflow-hidden text-foreground"
    >
      {/* Handoff veil (GL mode only): plate-colored, faded out by the reveal */}
      <div
        ref={veilRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] bg-background"
        style={{ opacity: 0, visibility: "hidden" }}
      />
      {/* =========================================
          SCREEN 1: INTERACTIVE SERVICES SHOWCASE
      ========================================= */}
      <div
        ref={panel1Ref}
        data-services-panel="1"
        className="relative md:absolute md:inset-0 w-full py-16 md:py-0 md:h-full flex items-center"
      >
        <div className="mx-auto w-full max-w-7xl px-6 lg:px-8 flex flex-col lg:flex-row items-center gap-10 lg:gap-12">
          {/* Left Col: Header & CTA */}
          <div className="w-full lg:w-4/12 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-accent-foreground">
              <BadgeCheck className="size-3.5" aria-hidden="true" />
              SVMB Ecosystem
            </div>
            <h2 className="font-display text-4xl md:text-5xl font-bold leading-tight text-foreground">
              Our <span className="text-primary">Services</span>
            </h2>
            <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
              Practical nutrition tools and verified human guidance designed to
              support sustainable habits.
            </p>
            <Button asChild size="lg" className="rounded-full px-7">
              <Link href="/services">Explore all services</Link>
            </Button>
          </div>

          {/* Mid Col: Accessible Service Selector List */}
          <div
            role="tablist"
            aria-label="SVMB services preview"
            className="w-full lg:w-4/12 flex flex-col gap-1.5"
          >
            {servicesData.map((item, idx) => {
              const isActive = idx === activeIndex;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(idx)}
                  className={`flex items-center gap-3.5 rounded-xl p-3.5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isActive
                      ? "bg-accent border border-primary/40 text-accent-foreground shadow-xs"
                      : "border border-transparent text-muted-foreground hover:bg-card/70 hover:text-foreground"
                  }`}
                >
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground"
                    }`}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-semibold text-base">{item.title}</span>
                </button>
              );
            })}
          </div>

          {/* Right Col: Active Service Preview Card */}
          <div className="w-full lg:w-4/12 space-y-4">
            <Link
              href={activeService.link}
              className="relative block w-full aspect-[4/3] bg-muted rounded-2xl overflow-hidden border border-border group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeService.image}
                alt={activeService.title}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <div className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-1.5 rounded-lg bg-card/90 backdrop-blur-sm px-3 py-2 text-xs font-semibold text-foreground border border-border group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <span>Learn more</span>
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </div>
            </Link>
            <div>
              <h3 className="text-xl font-bold text-foreground">
                {activeService.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                {activeService.description}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================
          SCREEN 2: STAFF INTRO TITLE
      ========================================= */}
      <div
        ref={panel2Ref}
        data-services-panel="2"
        className="relative md:absolute md:inset-0 w-full py-16 md:py-0 md:h-full flex flex-col items-center justify-center bg-background z-10 px-6"
      >
        <div className="text-primary mb-5" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="currentColor" className="size-9">
            <path d="M12 2L15 9L22 12L15 15L12 22L9 15L2 12L9 9L12 2Z" />
          </svg>
        </div>
        <h2 className="font-display text-4xl sm:text-5xl md:text-6xl font-bold text-center tracking-tight text-foreground max-w-4xl">
          Meet our certified nutritionist{" "}
          <span className="text-primary">specialists</span>
        </h2>
        <p className="mt-4 text-center text-sm sm:text-base text-muted-foreground max-w-xl">
          Every practitioner on SVMB undergoes credential verification before
          offering consultations or meal plans.
        </p>
      </div>

      {/* =========================================
          SCREEN 3: STAFF SHOWCASE CARDS
      ========================================= */}
      <div
        ref={panel3Ref}
        data-services-panel="3"
        className="relative md:absolute md:inset-0 w-full pb-16 md:py-0 md:h-full flex flex-col items-center justify-center bg-transparent z-20 pointer-events-none"
      >
        <div className="w-full max-w-7xl px-6 lg:px-8 flex gap-5 overflow-x-auto snap-x snap-mandatory pointer-events-auto items-center justify-start lg:justify-center pb-3">
          {staffCards.map((expert) => (
            <Link
              key={expert.id}
              href={expert.href}
              className="snap-center shrink-0 w-[270px] h-[370px] bg-card border border-border rounded-2xl overflow-hidden relative group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={expert.image}
                alt={expert.name}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent z-10" />
              <div className="absolute bottom-5 inset-x-5 z-20 space-y-1">
                <h3 className="text-xl font-bold text-white leading-tight">
                  {expert.name}
                </h3>
                <p className="text-primary text-xs font-semibold">
                  {expert.role}
                </p>
                {expert.meta && (
                  <p className="text-slate-200/85 text-xs flex items-center gap-1 pt-1">
                    <span>{expert.meta}</span>
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-6 pointer-events-auto">
          <Button asChild variant="outline" className="rounded-full bg-card/85 backdrop-blur-sm">
            <Link href="/consultations/nutritionists">
              View all certified nutritionists
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
