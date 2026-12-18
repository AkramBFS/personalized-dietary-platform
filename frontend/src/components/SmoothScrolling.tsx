"use client";

import { ReactLenis, type LenisRef } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import "lenis/dist/lenis.css";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * SmoothScrolling is scoped strictly to the landing page ("/") and disabled
 * automatically when the user prefers reduced motion. All dashboards, modals,
 * tables, and secondary routes use fast native browser scrolling.
 */
export default function SmoothScrolling({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(true);
  const lenisRef = useRef<LenisRef | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const enabled = pathname === "/" && !prefersReducedMotion;

  useEffect(() => {
    if (!enabled) return;
    const lenisInstance = lenisRef.current?.lenis;
    if (!lenisInstance) return;

    lenisInstance.on("scroll", ScrollTrigger.update);

    const onScrollTriggerRefresh = () => {
      lenisInstance.resize();
    };
    const onScrollTriggerMatchMedia = () => {
      requestAnimationFrame(() => lenisInstance.resize());
    };
    ScrollTrigger.addEventListener("refresh", onScrollTriggerRefresh);
    ScrollTrigger.addEventListener("matchMedia", onScrollTriggerMatchMedia);

    const updateTime = (time: number) => {
      lenisInstance.raf(time * 1000);
    };

    gsap.ticker.add(updateTime);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateTime);
      ScrollTrigger.removeEventListener("refresh", onScrollTriggerRefresh);
      ScrollTrigger.removeEventListener("matchMedia", onScrollTriggerMatchMedia);
      lenisInstance.off("scroll", ScrollTrigger.update);
    };
  }, [enabled]);

  if (!enabled) {
    return <>{children}</>;
  }

  return (
    <ReactLenis
      ref={lenisRef}
      root
      options={{
        lerp: 0.08,
        duration: 1.1,
        smoothWheel: true,
        syncTouch: false,
        allowNestedScroll: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
