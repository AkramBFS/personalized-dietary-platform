"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

interface Chapter {
  id: string;
  label: string;
}

const CHAPTERS: Chapter[] = [
  { id: "hero-ai-section", label: "Hero" },
  { id: "services", label: "Services & Staff" },
  { id: "how-it-works", label: "How It Works" },
  { id: "pricing", label: "Pricing" },
  { id: "faq-section", label: "FAQs" },
  { id: "cta", label: "Get Started" },
];

const TRACK_HEIGHT = 160;

export function ScrollProgressIndicator() {
  const [activeChapter, setActiveChapter] = useState(0);
  const [hoveredChapter, setHoveredChapter] = useState<number | null>(null);

  const railContainerRef = useRef<HTMLElement>(null);
  const desktopFillRef = useRef<HTMLDivElement>(null);
  const mobileFillRef = useRef<HTMLDivElement>(null);

  const breakpointsRef = useRef<number[]>(CHAPTERS.map(() => 0));
  const heroRangeThresholdRef = useRef<number>(0);
  const prevScrollYRef = useRef<number>(-1);
  const prevActiveChapterRef = useRef<number>(-1);
  const prevVisibilityStateRef = useRef<string>("");

  const computeBreakpoints = useCallback(() => {
    const bps: number[] = [];

    CHAPTERS.forEach(({ id }, idx) => {
      const el = document.getElementById(id);
      if (el) {
        const spacer = el.closest(".pin-spacer") as HTMLElement | null;
        const target = spacer || el;
        const rect = target.getBoundingClientRect();
        const top = Math.max(0, Math.round(rect.top + window.scrollY));
        bps.push(idx === 0 ? 0 : top);
      } else {
        bps.push(0);
      }
    });

    for (let i = 1; i < bps.length; i++) {
      if (bps[i] <= bps[i - 1]) {
        bps[i] = bps[i - 1] + 1;
      }
    }

    breakpointsRef.current = bps;
    heroRangeThresholdRef.current = Math.max(0, bps[1] - 0.5 * window.innerHeight);
  }, []);

  useEffect(() => {
    computeBreakpoints();
    const rafId = requestAnimationFrame(computeBreakpoints);
    const timer = setTimeout(computeBreakpoints, 300);

    ScrollTrigger.addEventListener("refresh", computeBreakpoints);
    window.addEventListener("resize", computeBreakpoints, { passive: true });
    window.addEventListener("load", computeBreakpoints, { passive: true });

    const onTick = () => {
      const scrollY = window.scrollY;
      if (scrollY === prevScrollYRef.current) return;
      prevScrollYRef.current = scrollY;

      const bps = breakpointsRef.current;
      const n = bps.length;
      if (n < 2) return;

      let fraction = 0;
      if (scrollY <= bps[0]) {
        fraction = 0;
      } else if (scrollY >= bps[n - 1]) {
        fraction = 1;
      } else {
        for (let i = 0; i < n - 1; i++) {
          if (scrollY >= bps[i] && scrollY < bps[i + 1]) {
            const segProgress = (scrollY - bps[i]) / (bps[i + 1] - bps[i]);
            fraction = (i + segProgress) / (n - 1);
            break;
          }
        }
      }

      if (desktopFillRef.current) {
        desktopFillRef.current.style.height = `${(fraction * 100).toFixed(2)}%`;
      }
      if (mobileFillRef.current) {
        mobileFillRef.current.style.transform = `scaleX(${fraction.toFixed(4)})`;
      }

      let currentActive = 0;
      for (let i = 0; i < n; i++) {
        if (scrollY >= bps[i] - 80) {
          currentActive = i;
        }
      }
      if (currentActive !== prevActiveChapterRef.current) {
        prevActiveChapterRef.current = currentActive;
        setActiveChapter(currentActive);
      }

      let vis = "hidden";
      if (scrollY >= 200) {
        vis = scrollY < heroRangeThresholdRef.current ? "subdued" : "full";
      }

      if (vis !== prevVisibilityStateRef.current) {
        prevVisibilityStateRef.current = vis;
        if (railContainerRef.current) {
          if (vis === "hidden") {
            railContainerRef.current.style.opacity = "0";
            railContainerRef.current.style.pointerEvents = "none";
          } else if (vis === "subdued") {
            railContainerRef.current.style.opacity = "0.35";
            railContainerRef.current.style.pointerEvents = "auto";
          } else {
            railContainerRef.current.style.opacity = "1";
            railContainerRef.current.style.pointerEvents = "auto";
          }
        }
      }
    };

    gsap.ticker.add(onTick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      gsap.ticker.remove(onTick);
      ScrollTrigger.removeEventListener("refresh", computeBreakpoints);
      window.removeEventListener("resize", computeBreakpoints);
      window.removeEventListener("load", computeBreakpoints);
    };
  }, [computeBreakpoints]);

  const jumpToChapter = (index: number) => {
    const targetY = breakpointsRef.current[index] ?? 0;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: targetY,
      behavior: isReduced ? "auto" : "smooth",
    });
  };

  return (
    <>
      <div
        id="scroll-progress-mobile"
        aria-hidden="true"
        className="md:hidden fixed bottom-0 left-0 right-0 h-0.5 z-[45] bg-white/10 pb-[env(safe-area-inset-bottom)] pointer-events-none"
      >
        <div
          ref={mobileFillRef}
          className="h-full w-full bg-primary origin-left"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      <nav
        id="scroll-progress-indicator"
        ref={railContainerRef}
        aria-label="Page section navigation"
        className="hidden md:flex fixed right-4 top-1/2 -translate-y-1/2 z-[45] items-center gap-3 opacity-0 pointer-events-none transition-opacity duration-150 motion-reduce:transition-none"
      >
        {hoveredChapter !== null && (
          <div
            role="tooltip"
            className="py-1 px-2.5 rounded-md bg-card/95 text-foreground text-xs font-medium shadow-md border border-border backdrop-blur-md"
          >
            {CHAPTERS[hoveredChapter].label}
          </div>
        )}

        <div
          className="relative w-6 flex items-center justify-center select-none"
          style={{ height: `${TRACK_HEIGHT}px` }}
        >
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-1 rounded-full bg-white/15 overflow-hidden">
            <div
              ref={desktopFillRef}
              className="absolute top-0 left-0 right-0 w-full rounded-full overflow-hidden"
              style={{ height: "0%" }}
            >
              <div
                className="w-full bg-primary"
                style={{ height: `${TRACK_HEIGHT}px` }}
              />
            </div>
          </div>

          {CHAPTERS.map((ch, idx) => {
            const isActive = idx === activeChapter;
            const topPercent = (idx / (CHAPTERS.length - 1)) * 100;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(idx)}
                onMouseEnter={() => setHoveredChapter(idx)}
                onMouseLeave={() => setHoveredChapter(null)}
                aria-label={`Jump to ${ch.label}`}
                aria-current={isActive ? "step" : undefined}
                className="group absolute left-1/2 size-5 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                style={{ top: `${topPercent}%` }}
              >
                <span
                  className={`size-2 rounded-full transition-transform duration-150 ${
                    isActive
                      ? "scale-125 bg-primary"
                      : "bg-white/45 group-hover:scale-110 group-hover:bg-white/85"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

export default ScrollProgressIndicator;
