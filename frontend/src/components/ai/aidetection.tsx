"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import {
  ChevronDown,
  ChevronRight,
  MessageCircle,
  ScanLine,
  X,
} from "lucide-react";
import { useChatbot } from "@/context/ChatbotContext";
import { BRAND_NAME } from "@/lib/brand";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

interface FoodLayer {
  id: string;
  shortLabel: string;
  name: string;
  confidence: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatsGrams: number;
  description: string;
  path: string;
  cardPos: { x: number; y: number };
  anchorPos: { x: number; y: number };
}

const FOOD_DATA: FoodLayer[] = [
  {
    id: "sesame-bun",
    shortLabel: "Top Bun",
    name: "Toasted Sesame Bun",
    confidence: "99.5%",
    calories: 75,
    proteinGrams: 5,
    carbsGrams: 28,
    fatsGrams: 3,
    description:
      "A golden sesame bun with a soft interior and crisp toasted edge.",
    path: "M778 262L764.5 254.5L760.5 236L764.5 207.5L786.5 173.5L816.5 147L846.5 126.5L876.5 121L900.5 116C906.167 114.6667 918.2 112 921 112C923.8 112 940.167 109 948 107.5H971L996.5 112H1017.5L1037.5 116L1055.5 121L1074.5 126.5L1084.5 132L1093.5 138L1109.5 147L1122 157L1133 169.5L1141 180L1150 195.5L1158 218L1162.5 241.5L1158 254.5L1150 262L1133 266.5L1115.5 269.5L1093.5 272H1074.5L1047.5 274H1026.5L1000 277.5H979.5H954.5H927H904.5L884 274L857.5 272H837L816.5 269.5L796 266.5L778 262Z",
    cardPos: { x: 65, y: 28 },
    anchorPos: { x: 50, y: 15 },
  },
  {
    id: "tomato-slice",
    shortLabel: "Tomato",
    name: "Fresh Tomato",
    confidence: "98.2%",
    calories: 5,
    proteinGrams: 0.2,
    carbsGrams: 1,
    fatsGrams: 0,
    description: "A juicy tomato slice adding bright acidity and hydration.",
    path: "M816.5 353.5L826.5 359.5L843.5 364.5L863 368L882 371.5L901.5 374L923.5 376H943H966H993L1024 374L1050.5 369.5L1075 365L1093.5 360L1107 349V325.5L1102.5 316L1093.5 309.5L1071.5 302.5L1046 299L1016.5 295.5L993 292.5H968H943H923.5L901.5 295.5L882 298L863 301.5L843.5 305L822 313.5L814 319.5V353.5",
    cardPos: { x: 35, y: 34 },
    anchorPos: { x: 50, y: 30 },
  },
  {
    id: "crispy-bacon",
    shortLabel: "Bacon",
    name: "Crispy Bacon Strips",
    confidence: "97.8%",
    calories: 90,
    proteinGrams: 6,
    carbsGrams: 0.5,
    fatsGrams: 7,
    description: "Savory crispy bacon with smoky crunch.",
    path: "M760 462.5L754.5 440V432.5L777 440L790 428.5L806.5 419.5L821.5 413L806.5 400.5L821.5 394H841L856 400.5L874.5 394L880.5 386L897 381L908 386L921 405H940H969L1001 394L1023 405L1039 394L1063 386L1082.5 394L1096.5 405L1107 416L1118.5 413L1141.5 419.5H1157.5L1173 428.5V436.5L1151 440L1157.5 449.5L1163 462.5H1151L1132.5 468.5L1109.5 475H1087L1074 462.5L1063 449.5L1051.5 445L1031.5 457.5H1014.5L1001 449.5L997 440H986.5L951.5 449.5H921L897 445H880.5L864 462.5L841 468.5L821.5 457.5C819.5 461.167 814.8 468.5 812 468.5H790L777 462.5H760Z",
    cardPos: { x: 65, y: 38 },
    anchorPos: { x: 50, y: 40 },
  },
  {
    id: "cheddar-cheese",
    shortLabel: "Cheddar",
    name: "Melted Cheddar Cheese",
    confidence: "96.5%",
    calories: 110,
    proteinGrams: 7,
    carbsGrams: 0.5,
    fatsGrams: 9,
    description: "Creamy melted cheddar that gives rich depth.",
    path: "M829.5 572.5L817 580.5H810.5L801.5 556.5L790.5 545.5L785.5 534L790.5 521.5L782.5 508.5L790.5 499.5L810.5 490L829.5 486H852.5L873 478H896.5L917.5 473.5H944.5H972L996 481.5H1015L1033 478H1061.5L1087 481.5L1112 490L1130 495.5L1138 508.5L1130 539H1120L1112 526L1105.5 539L1093.5 556.5L1087 572.5L1075.5 590H1065L1056.5 572.5L1049 556.5L1033 550L1015 539L1007 530.5H996L983 539L964.5 530.5L944.5 550L922.5 556.5L908.5 545.5L896.5 526H878L835 550L829.5 572.5Z",
    cardPos: { x: 35, y: 46 },
    anchorPos: { x: 50, y: 45 },
  },
  {
    id: "beef-patty",
    shortLabel: "Beef Patty",
    name: "Flame-Grilled Beef Patty",
    confidence: "99.1%",
    calories: 250,
    proteinGrams: 20,
    carbsGrams: 0,
    fatsGrams: 18,
    description: "Juicy flame-grilled beef patty packed with protein.",
    path: "M836 677.5L803 682L792.5 677.5L776.5 666.5C773.833 659.333 768.5 644.6 768.5 643V618.5L776.5 602.5L799.5 588.5L830 582C838.667 579.833 857 575.5 861 575.5C865 575.5 872 572.833 875 571.5H904.5L922 575.5L938.5 568H960.5H993.5L1003 571.5H1028L1045 568L1053.5 571.5L1063.5 591.5H1077L1087 575.5L1105.5 580L1124 588.5L1144 605.5L1153.5 625.5V638L1144 656.5L1137.5 673.5L1128.5 677.5L1119 673.5L1113.5 682L1105.5 677.5L1074 682H1055L1037.5 689H1015L997.5 693.5L978 689L957.5 693.5L942 689H919.5H904.5L892.5 693.5L875 689H858.5L850.5 682L836 677.5Z",
    cardPos: { x: 65, y: 55 },
    anchorPos: { x: 51, y: 55 },
  },
  {
    id: "red-onion",
    shortLabel: "Red Onion",
    name: "Red Onion Rings",
    confidence: "94.4%",
    calories: 10,
    proteinGrams: 0.3,
    carbsGrams: 2,
    fatsGrams: 0,
    description: "Thin red onion rings offering mild sweetness and crunch.",
    path: "M785.5 747.5L788.5 752.5L807 761.5C816.333 763.833 835.5 768.6 837.5 769C839.5 769.4 856 771.167 864 772L905.5 776H944.5L979.5 772L1008 765.5L1018 758H1047.5H1078L1104.5 755L1125.5 749L1133.5 741.5L1125.5 721L1107.5 713L1085.5 708L1067 705L1047.5 702.5L1028.5 700H1008H988.5H972.5H959L939.5 702.5L922.5 708L917 713H908H888.5H864L843 715L819.5 717.5L801.5 723L792.5 729L785.5 747.5Z",
    cardPos: { x: 35, y: 62 },
    anchorPos: { x: 50, y: 70 },
  },
  {
    id: "lettuce-leaf",
    shortLabel: "Lettuce",
    name: "Fresh Green Lettuce",
    confidence: "98.9%",
    calories: 2,
    proteinGrams: 0.2,
    carbsGrams: 0.5,
    fatsGrams: 0,
    description: "Crisp green lettuce adding freshness and a light crunch.",
    path: "M760.5 838V845L754 841.5V838H746.5V834L741.5 828.5V805L746.5 799.5L739 791.5L746.5 783.5L754 786.5L759.5 791.5L763 788.5L767 781.5H774.5L778 788.5H785L797 793.5V786.5V779L803 776.5L810.5 779V788.5L818.5 793.5L821 786.5L824 783.5L826.5 788.5H830.5L844 793.5L854 786.5H863.5L864 779L875.5 783.5V776.5L879 773.5L891 776.5L934.5 779H941.5L950 783.5L953 788.5L964 793.5L972 788.5L982.5 777.5H988.5L992.5 772H1003.5L1014 776L1025.5 782L1035 779L1045.5 772H1053V779L1048.5 788.5L1055.5 791L1071.5 788.5L1083.5 784L1094 782L1098 779L1107 782L1118.5 776C1120.67 774.667 1125.5 772 1127.5 772C1129.5 772 1131 764.333 1131.5 760.5L1142 763.5V776L1152 782L1162 772L1168 776L1165.5 784L1173 779L1179 789.5L1189 795L1187 803.5H1181.5V834L1173 845H1165.5L1162 834L1152 829L1146.5 834H1138L1135.5 845L1118.5 848V841.5L1112 831.5L1107 834V838L1104 845L1107 852.5L1101 857.5L1079 866L1071.5 861L1061 857.5V848L1053 838L1037.5 831.5V838L1025.5 857.5H1014H1001L992.5 850L990 838L982.5 834L978.5 841.5L972 845L964 850L953 848L948 852.5L941.5 850L938 845L930 841.5L927 834L911.5 845L914.5 855V861L899 864L894.5 855H889L875.5 864L860 850L864 845V838L856 834H844L839.5 841.5L826.5 838L810.5 845H800.5L793.5 861H788L782 845L785 838H775.5L767 831L760.5 838Z",
    cardPos: { x: 65, y: 66 },
    anchorPos: { x: 50, y: 78 },
  },
  {
    id: "toasted-sesame-bun-with-burger-sauce",
    shortLabel: "Bottom Bun",
    name: "Bottom Bun & Sauce",
    confidence: "91.2%",
    calories: 160,
    proteinGrams: 0.5,
    carbsGrams: 2,
    fatsGrams: 8,
    description: "A creamy burger sauce layer on a toasted bottom bun.",
    path: "M768.5 933V910.5L781.5 898L798 891L821.5 885L847.5 881.5L878.5 876H914.5L936.5 872L966.5 869.5L1006 872H1020.5C1028.83 873.333 1045.9 876 1047.5 876C1049.1 876 1069.17 877.667 1079 878.5L1109.5 884.5L1140 895L1151 903.5L1154 917V951L1136 974.5L1112 989C1102 991.833 1081.4 997.5 1079 997.5C1076.6 997.5 1053 1000.833 1041.5 1002.5L1011.5 1006H966.5H914.5L878.5 1002.5L847.5 997.5L821.5 993.5L798 984.5L781.5 973L768.5 952.5V933Z",
    cardPos: { x: 35, y: 68 },
    anchorPos: { x: 50, y: 90 },
  },
];

const TOTAL_MEAL_KCAL = FOOD_DATA.reduce((sum, item) => sum + item.calories, 0);

function getMacroBars(food: FoodLayer) {
  const totalGrams = food.proteinGrams + food.carbsGrams + food.fatsGrams;
  const pct = (grams: number) =>
    totalGrams > 0 ? Math.round((grams / totalGrams) * 100) : 0;

  return [
    {
      label: "Protein",
      value: `${food.proteinGrams}g`,
      percent: pct(food.proteinGrams),
      barClass: "bg-protein",
    },
    {
      label: "Carbs",
      value: `${food.carbsGrams}g`,
      percent: pct(food.carbsGrams),
      barClass: "bg-carbs",
    },
    {
      label: "Fats",
      value: `${food.fatsGrams}g`,
      percent: pct(food.fatsGrams),
      barClass: "bg-fats",
    },
  ];
}

export default function UnifiedHeroSection() {
  const { openChatbot } = useChatbot();
  const triggerRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const scanLineRef = useRef<HTMLDivElement>(null);
  const hudContainerRef = useRef<HTMLDivElement>(null);

  const [hoveredFood, setHoveredFood] = useState<FoodLayer | null>(null);
  const [pinnedFood, setPinnedFood] = useState<FoodLayer | null>(null);
  const [lastActiveFood, setLastActiveFood] = useState<FoodLayer | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [hudSize, setHudSize] = useState({ width: 0, height: 0 });

  const activeFood = pinnedFood ?? hoveredFood;
  const maskFood = activeFood ?? lastActiveFood;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!hudContainerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      if (entries[0]) {
        setHudSize({
          width: entries[0].contentRect.width,
          height: entries[0].contentRect.height,
        });
      }
    });
    observer.observe(hudContainerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPinnedFood(null);
        setHoveredFood(null);
      }
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  const getMappedCoords = useCallback(
    (pos: { x: number; y: number }) => {
      if (!hudSize.width || !hudSize.height) return pos;

      const { width: winW, height: winH } = hudSize;
      const vidRatio = 1920 / 1080;
      const winRatio = winW / winH;

      let actualW = winW;
      let actualH = winH;

      if (winRatio > vidRatio) {
        actualH = winW / vidRatio;
      } else {
        actualW = winH * vidRatio;
      }

      const xPixel = (pos.x / 100) * actualW;
      const xOffset = (actualW - winW) / 2;
      const mappedX = ((xPixel - xOffset) / winW) * 100;

      const yPixel = (pos.y / 100) * actualH;
      const yOffset = (actualH - winH) / 2;
      const mappedY = ((yPixel - yOffset) / winH) * 100;

      return { x: mappedX, y: mappedY };
    },
    [hudSize],
  );

  const currentCardPos = activeFood
    ? getMappedCoords(activeFood.cardPos)
    : { x: 0, y: 0 };
  const currentAnchorPos = activeFood
    ? getMappedCoords(activeFood.anchorPos)
    : { x: 0, y: 0 };

  // Keep the intentional ~5,000px scroll-to-play video -> interactive layered burger timeline
  // while honoring prefers-reduced-motion cleanly.
  useGSAP(
    () => {
      if (prefersReducedMotion) return;

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const VIDEO_START = 1.5;
        const VIDEO_DURATION = 6;
        let rafSyncId: number | null = null;

        gsap.set(overlayRef.current, { opacity: 1 });
        gsap.set(heroContentRef.current, { opacity: 1, y: 0 });
        gsap.set(scanLineRef.current, { opacity: 0, top: "0%" });
        gsap.set(hudContainerRef.current, { autoAlpha: 0 });

        const tl = gsap.timeline({
          onUpdate: () => syncFromTimeline(false),
          scrollTrigger: {
            trigger: triggerRef.current,
            start: "top top",
            end: () =>
              `+=${(window.innerWidth < 768 ? 2400 : 4000) + window.innerHeight}`,
            scrub: 0.5,
            pin: true,
            invalidateOnRefresh: true,
            onUpdate: () => syncFromTimeline(false),
            onRefresh: (self) => {
              tl.totalProgress(self.progress, true);
              scheduleForceSync();
            },
          },
        });

        function syncFromTimeline(forceVideo = false) {
          const t = tl.time();

          // Sync video frame deterministically from timeline playhead (immune to
          // ScrollTrigger.refresh suppressing sub-tween callbacks on resize).
          const video = videoRef.current;
          if (
            video &&
            video.readyState >= 1 &&
            Number.isFinite(video.duration) &&
            video.duration > 0
          ) {
            if (!video.paused) video.pause();
            const videoProgress = Math.min(
              1,
              Math.max(0, (t - VIDEO_START) / VIDEO_DURATION),
            );
            const maxTime = Math.max(0, video.duration - 0.02);
            const targetTime = videoProgress * maxTime;
            if (forceVideo || Math.abs(video.currentTime - targetTime) > 0.004) {
              video.currentTime = targetTime;
            }
          }

          if (heroContentRef.current) {
            heroContentRef.current.style.pointerEvents =
              t >= 1.45 ? "none" : "auto";
          }

          if (hudContainerRef.current) {
            const hudInteractive = t >= 7.55;
            hudContainerRef.current.style.pointerEvents = hudInteractive
              ? "auto"
              : "none";
            if (!hudInteractive) {
              setPinnedFood((prev) => (prev ? null : prev));
              setHoveredFood((prev) => (prev ? null : prev));
            }
          }
        }

        function scheduleForceSync() {
          syncFromTimeline(true);
          if (rafSyncId !== null) cancelAnimationFrame(rafSyncId);
          rafSyncId = requestAnimationFrame(() => {
            rafSyncId = null;
            syncFromTimeline(true);
          });
        }

        tl.fromTo(
          overlayRef.current,
          { opacity: 1 },
          {
            opacity: 0,
            duration: 1.5,
            ease: "power2.inOut",
            immediateRender: false,
          },
          0,
        );

        tl.fromTo(
          heroContentRef.current,
          { opacity: 1, y: 0 },
          {
            opacity: 0,
            y: -80,
            duration: 1.5,
            ease: "power2.inOut",
            immediateRender: false,
          },
          0,
        );

        // Video scrubbing window (1.5 -> 7.5), driven deterministically by syncFromTimeline.
        tl.to({}, { duration: VIDEO_DURATION, ease: "none" }, VIDEO_START);

        tl.fromTo(
          scanLineRef.current,
          { opacity: 0, top: "0%" },
          {
            opacity: 1,
            top: "100%",
            duration: 4,
            ease: "none",
            immediateRender: false,
          },
          2.5,
        );
        tl.fromTo(
          scanLineRef.current,
          { opacity: 1 },
          { opacity: 0, duration: 0.5, immediateRender: false },
          6.5,
        );

        tl.fromTo(
          hudContainerRef.current,
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.5, immediateRender: false },
          7.5,
        );

        // Hold on the interactive layered burger before transitioning to Section 2 (8.0 -> 10.5)
        tl.to({}, { duration: 2.5 }, 8);

        // Preserve scroll position across GSAP matchMedia breakpoint switches
        // (works around GSAP ScrollTrigger wiping scroll.rec when a new pin
        // trigger mounts inside matchMedia before _refreshAll restores scroll).
        let isReverting = false;
        let lastStableY = window.scrollY;
        let savedBeforeRevertY: number | null = null;

        const onWindowScroll = () => {
          if (!isReverting) {
            lastStableY = window.scrollY;
          }
        };
        const onTriggerRevert = () => {
          isReverting = true;
          const y = window.scrollY > 0 ? window.scrollY : lastStableY;
          if (y > 0) savedBeforeRevertY = y;
        };
        const onTriggerRefresh = () => {
          isReverting = false;
          scheduleForceSync();
        };
        const onTriggerMatchMedia = () => {
          isReverting = false;
          if (savedBeforeRevertY !== null && window.scrollY === 0) {
            const restoreY = savedBeforeRevertY;
            savedBeforeRevertY = null;
            window.scrollTo({ top: restoreY, behavior: "instant" });
            lastStableY = restoreY;
            ScrollTrigger.update();
            const st = tl.scrollTrigger;
            if (st) tl.totalProgress(st.progress, true);
            scheduleForceSync();
          } else {
            savedBeforeRevertY = null;
            scheduleForceSync();
          }
        };

        // Re-sync frame whenever video metadata/buffers load or viewport resizes
        const videoEl = videoRef.current;
        const onMediaSync = () => syncFromTimeline(true);
        if (videoEl) {
          videoEl.addEventListener("loadedmetadata", onMediaSync);
          videoEl.addEventListener("loadeddata", onMediaSync);
          videoEl.addEventListener("canplay", onMediaSync);
        }
        window.addEventListener("scroll", onWindowScroll, { passive: true });
        window.addEventListener("resize", scheduleForceSync, { passive: true });
        ScrollTrigger.addEventListener("revert", onTriggerRevert);
        ScrollTrigger.addEventListener("refresh", onTriggerRefresh);
        ScrollTrigger.addEventListener("matchMedia", onTriggerMatchMedia);

        scheduleForceSync();

        return () => {
          if (rafSyncId !== null) cancelAnimationFrame(rafSyncId);
          if (videoEl) {
            videoEl.removeEventListener("loadedmetadata", onMediaSync);
            videoEl.removeEventListener("loadeddata", onMediaSync);
            videoEl.removeEventListener("canplay", onMediaSync);
          }
          window.removeEventListener("scroll", onWindowScroll);
          window.removeEventListener("resize", scheduleForceSync);
          ScrollTrigger.removeEventListener("revert", onTriggerRevert);
          ScrollTrigger.removeEventListener("refresh", onTriggerRefresh);
          ScrollTrigger.removeEventListener("matchMedia", onTriggerMatchMedia);
        };
      });
    },
    { scope: triggerRef, dependencies: [prefersReducedMotion] },
  );

  const toggleSelectFood = (food: FoodLayer) => {
    setLastActiveFood(food);
    setPinnedFood((prev) => (prev?.id === food.id ? null : food));
  };

  const renderNutrientCard = (food: FoodLayer, isMobileOverlay: boolean) => {
    const macroBars = getMacroBars(food);
    return (
      <div
        role="region"
        aria-label={`${food.name} nutritional breakdown`}
        className={
          isMobileOverlay
            ? "pointer-events-auto rounded-xl border border-primary/40 bg-card/95 backdrop-blur-md p-4 shadow-xl text-foreground"
            : "pointer-events-auto absolute w-72 rounded-xl border border-primary/40 bg-card/90 backdrop-blur-md p-4 shadow-xl text-foreground transition-opacity duration-150"
        }
        style={
          isMobileOverlay
            ? undefined
            : {
                left: `${currentCardPos.x}%`,
                top: `${currentCardPos.y}%`,
                transform:
                  food.cardPos.x < 50
                    ? "translate(calc(-100% - 16px), -50%)"
                    : "translate(16px, -50%)",
              }
        }
      >
        <div className="mb-2 flex items-center justify-between gap-2 text-xs text-primary">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ScanLine className="size-3.5" aria-hidden="true" />
            AI Confidence {food.confidence}
          </span>
          {pinnedFood?.id === food.id && (
            <button
              type="button"
              onClick={() => setPinnedFood(null)}
              aria-label="Close nutrient card"
              className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <h3 className="text-base font-bold text-foreground">{food.name}</h3>
        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
          {food.description}
        </p>

        <div className="mt-3 flex items-baseline justify-between border-y border-border py-2.5">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Estimated Energy
          </span>
          <span className="text-xl font-bold text-primary tabular-nums">
            {food.calories}{" "}
            <span className="text-xs font-medium text-muted-foreground">kcal</span>
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          {macroBars.map((macro) => (
            <div key={macro.label} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">{macro.label}</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {macro.value}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-progress-track">
                <div
                  className={`h-full rounded-full ${macro.barClass} transition-all duration-300`}
                  style={{ width: `${macro.percent}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Reduced-motion layout: clean Hero banner directly above interactive layered burger (zero scroll-pinning)
  if (prefersReducedMotion) {
    return (
      <section
        id="hero-ai-section"
        className="relative w-full bg-canvas-deep pt-24 pb-16 text-foreground"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="mx-auto max-w-3xl text-center space-y-5">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              {BRAND_NAME} / Personalized Dietary Assessment Platform
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-tight">
              Your personal{" "}
              <span className="text-primary">AI dietitian</span>, powered by data
            </h1>
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
              Track calories, analyze meals from photos, and work with certified
              nutritionists — all in one structured platform built to adapt to you.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link href="/register">
                  Get started
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={openChatbot}
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Ask {BRAND_NAME} Assistant
              </Button>
            </div>
          </div>

          {/* Interactive Layered Burger Showcase */}
          <div
            ref={hudContainerRef}
            className="relative mx-auto aspect-video max-w-5xl overflow-hidden rounded-2xl border border-border bg-black"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/final-frame.jpeg"
              alt="Layered burger nutritional scan preview"
              className="h-full w-full object-cover"
            />
            <svg
              className="absolute inset-0 h-full w-full z-10"
              viewBox="0 0 1920 1080"
              preserveAspectRatio="xMidYMid slice"
              aria-label="Interactive meal layers"
            >
              {FOOD_DATA.map((food) => {
                const isSelected = activeFood?.id === food.id;
                return (
                  <path
                    key={food.id}
                    d={food.path}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect ${food.name}: ${food.calories} calories`}
                    aria-pressed={isSelected}
                    className={`cursor-pointer transition-all outline-none ${
                      isSelected
                        ? "fill-primary/20 stroke-primary stroke-[2.5px]"
                        : "fill-transparent stroke-primary/35 stroke-[1px] hover:fill-primary/10"
                    }`}
                    onMouseEnter={() => setHoveredFood(food)}
                    onMouseLeave={() => setHoveredFood(null)}
                    onFocus={() => setHoveredFood(food)}
                    onBlur={() => setHoveredFood(null)}
                    onClick={() => toggleSelectFood(food)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleSelectFood(food);
                      }
                    }}
                  />
                );
              })}
            </svg>
            {activeFood && (
              <div className="hidden md:block absolute inset-0 z-20 pointer-events-none">
                {renderNutrientCard(activeFood, false)}
              </div>
            )}
          </div>

          {/* Accessible Layer Picker */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {FOOD_DATA.map((food) => {
                const selected = activeFood?.id === food.id;
                return (
                  <button
                    key={food.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSelectFood(food)}
                    className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:border-primary/60"
                    }`}
                  >
                    {food.shortLabel} · {food.calories} kcal
                  </button>
                );
              })}
            </div>
            {activeFood && (
              <div className="md:hidden max-w-md mx-auto">
                {renderNutrientCard(activeFood, true)}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="hero-ai-section"
      ref={triggerRef}
      className="relative h-dvh w-full bg-canvas-deep overflow-hidden flex items-center justify-center"
    >
      {/* Poster backdrop while HeroVideo buffers */}
      {!videoReady && (
        <div
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-gradient-to-b from-[#010a0c] via-[#03191f] to-[#002027]"
        />
      )}

      <video
        ref={videoRef}
        src="/branding/HeroVideo.mp4"
        poster="/branding/final-frame.jpeg"
        muted
        playsInline
        preload="auto"
        onLoadedData={() => setVideoReady(true)}
        className="absolute inset-0 w-full h-full object-cover z-0"
      />

      <div ref={overlayRef} className="absolute inset-0 bg-black/75 z-10" />

      {/* ===== HERO OPENING CONTENT ===== */}
      <div
        ref={heroContentRef}
        className="relative z-20 mx-auto w-full max-w-5xl px-6 pt-16 text-center font-sans"
      >
        <div className="mx-auto flex flex-col items-center">
          <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#3DDC97]">
            {BRAND_NAME} / Personalized Dietary Assessment Platform
          </p>

          <h1 className="mt-4 max-w-4xl font-display font-bold text-white text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.04] tracking-tight">
            Your personal{" "}
            <span className="text-[#3DDC97]">AI dietitian</span>, powered by data
          </h1>

          <p className="mt-5 max-w-2xl text-sm sm:text-base md:text-lg leading-relaxed text-slate-200">
            Track calories, analyze meals from photos, and get personalized
            nutrition guidance from certified practitioners — all in one
            platform built to adapt to you.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <Button asChild size="lg" className="px-6 font-semibold">
              <Link href="/register">
                Get started
                <ChevronRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="border-white/25 bg-white/5 text-white hover:bg-white/15 hover:text-white"
              onClick={openChatbot}
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              Ask {BRAND_NAME} Assistant
            </Button>
          </div>

          <div
            aria-hidden="true"
            className="mt-12 inline-flex items-center justify-center"
          >
            <ChevronDown className="size-5 motion-safe:animate-bounce text-[#3DDC97]" />
          </div>
        </div>
      </div>

      {/* ===== SCANNING LINE ===== */}
      <div
        ref={scanLineRef}
        aria-hidden="true"
        className="absolute left-0 right-0 h-0.5 z-30 opacity-0 pointer-events-none bg-gradient-to-r from-transparent via-primary to-transparent shadow-brand"
      />

      {/* ===== INTERACTIVE LAYERED BURGER HUD ===== */}
      <div
        ref={hudContainerRef}
        className="absolute inset-0 w-full h-full z-40 invisible opacity-0 pointer-events-none"
      >
        {/* Subtle Center Radar Anchor (clamped so it never overflows 390px mobile) */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(560px,88vw)] h-[min(560px,88vw)] pointer-events-none opacity-20"
        >
          <svg
            viewBox="0 0 100 100"
            className="w-full h-full motion-safe:animate-[spin_60s_linear_infinite]"
          >
            <circle
              cx="50"
              cy="50"
              r="48"
              fill="none"
              stroke="#3DDC97"
              strokeWidth="0.25"
              strokeDasharray="2 4"
            />
            <circle
              cx="50"
              cy="50"
              r="35"
              fill="none"
              stroke="#3DDC97"
              strokeWidth="0.15"
            />
            <path
              d="M50 0 L50 100 M0 50 L100 50"
              stroke="#3DDC97"
              strokeWidth="0.12"
              opacity="0.5"
            />
          </svg>
        </div>

        {/* Top-Left Scan Context Badge (clear of burger center column, non-blocking) */}
        <div className="pointer-events-none absolute top-4 left-4 sm:top-6 sm:left-6 z-20 flex items-center gap-2.5 rounded-full border border-primary/30 bg-card/80 px-3.5 py-1.5 backdrop-blur-md text-[11px] sm:text-xs font-medium text-foreground shadow-md whitespace-nowrap">
          <ScanLine className="size-3.5 text-primary shrink-0" aria-hidden="true" />
          <span>
            {BRAND_NAME} Vision · {FOOD_DATA.length} Layers
          </span>
          <span className="hidden sm:inline text-muted-foreground">·</span>
          <span className="hidden sm:inline font-semibold text-primary tabular-nums">
            {TOTAL_MEAL_KCAL} kcal total
          </span>
        </div>

        {/* Interactive Food Scanner SVG Masks (Hover + Tap/Click + Keyboard) */}
        <svg
          className="absolute inset-0 w-full h-full z-10"
          viewBox="0 0 1920 1080"
          preserveAspectRatio="xMidYMid slice"
          aria-label="Interactive layered burger nutrition breakdown"
        >
          <defs>
            <mask id="food-mask">
              <rect x="0" y="0" width="1920" height="1080" fill="white" />
              {maskFood && (
                <path
                  d={maskFood.path}
                  fill="black"
                />
              )}
            </mask>
          </defs>

          <foreignObject
            x="0"
            y="0"
            width="1920"
            height="1080"
            mask="url(#food-mask)"
            className="pointer-events-none"
          >
            <div
              className={`w-full h-full bg-black/45 backdrop-blur-[2px] transition-opacity duration-300 ${
                activeFood ? "opacity-100" : "opacity-0"
              }`}
            />
          </foreignObject>

          {FOOD_DATA.map((food) => {
            const isSelected = activeFood?.id === food.id;
            return (
              <path
                key={food.id}
                d={food.path}
                tabIndex={0}
                role="button"
                aria-label={`Inspect ${food.name}: ${food.calories} calories`}
                aria-pressed={isSelected}
                className={`cursor-pointer transition-all duration-200 pointer-events-auto outline-none ${
                  isSelected
                    ? "fill-primary/15 stroke-primary stroke-[2px] opacity-100"
                    : "fill-transparent stroke-primary/30 stroke-[0.75px] hover:fill-primary/10"
                }`}
                onMouseEnter={() => {
                  setHoveredFood(food);
                  setLastActiveFood(food);
                }}
                onMouseLeave={() => setHoveredFood(null)}
                onFocus={() => {
                  setHoveredFood(food);
                  setLastActiveFood(food);
                }}
                onBlur={() => setHoveredFood(null)}
                onClick={() => toggleSelectFood(food)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleSelectFood(food);
                  }
                }}
              />
            );
          })}
        </svg>

        {/* Desktop Connector Line & Floating Nutrient Card */}
        {activeFood && (
          <div className="hidden md:block absolute inset-0 z-30 pointer-events-none">
            <svg className="absolute inset-0 w-full h-full" aria-hidden="true">
              <path
                d={`M ${currentCardPos.x}% ${currentCardPos.y}% L ${currentAnchorPos.x}% ${currentCardPos.y}% L ${currentAnchorPos.x}% ${currentAnchorPos.y}%`}
                fill="none"
                stroke="#3DDC97"
                strokeWidth="1.25"
                strokeDasharray="4 3"
                className="opacity-80"
              />
              <circle
                cx={`${currentAnchorPos.x}%`}
                cy={`${currentAnchorPos.y}%`}
                r="4"
                fill="#3DDC97"
              />
              <circle
                cx={`${currentCardPos.x}%`}
                cy={`${currentCardPos.y}%`}
                r="3"
                fill="#3DDC97"
              />
            </svg>
            {renderNutrientCard(activeFood, false)}
          </div>
        )}

        {/* Mobile Active Nutrient Card */}
        {activeFood && (
          <div className="md:hidden absolute inset-x-4 bottom-16 z-30">
            {renderNutrientCard(activeFood, true)}
          </div>
        )}

        {/* Desktop Non-Blocking Interaction Hint (bottom-left margin, clear of burger) */}
        <div className="pointer-events-none hidden md:flex absolute bottom-6 left-6 z-20 items-center gap-2 rounded-full border border-primary/25 bg-card/75 px-3.5 py-1.5 backdrop-blur-md text-xs text-muted-foreground shadow-sm">
          <span
            className="size-1.5 rounded-full bg-primary shrink-0"
            aria-hidden="true"
          />
          <span>Hover or click any layer to inspect nutrients</span>
        </div>

        {/* Mobile Touch Layer Selector Strip (hidden on desktop so burger hover is unobstructed) */}
        <div className="md:hidden absolute bottom-2 inset-x-3 z-30 flex justify-center pointer-events-auto">
          <div
            role="group"
            aria-label="Select burger layer to inspect"
            className="flex max-w-full items-center gap-1.5 overflow-x-auto py-1 px-1"
          >
            {FOOD_DATA.map((food) => {
              const isSelected = activeFood?.id === food.id;
              return (
                <button
                  key={food.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleSelectFood(food)}
                  className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-white/20 bg-black/70 text-white hover:border-primary/70 hover:bg-black/85"
                  }`}
                >
                  {food.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
