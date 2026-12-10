import {
  Calendar,
  Camera,
  ShoppingBag,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";

export type ServiceSlug =
  | "ai-calorie-estimation"
  | "online-consultation"
  | "personalized-plans"
  | "plan-marketplace"
  | "seasonal-programs";

export interface ServiceDefinition {
  slug: ServiceSlug;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  accessBadge: string;
  href: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  icon: LucideIcon;
  highlights: string[];
}

export const SVMB_SERVICES: ServiceDefinition[] = [
  {
    slug: "ai-calorie-estimation",
    title: "AI Calorie Estimation",
    shortTitle: "AI Calorie Tracker",
    tagline: "Smarter daily tracking through meal photo recognition",
    description:
      "Upload or capture a meal photo to receive an estimated calorie and macronutrient breakdown, review every detected item, and log directly to your daily tracker.",
    accessBadge: "Pro Subscription",
    href: "/services/ai-calorie-estimation",
    primaryCtaLabel: "Explore AI Estimation",
    primaryCtaHref: "/services/ai-calorie-estimation",
    icon: Camera,
    highlights: [
      "Photo-based food recognition with macro breakdown",
      "Editable portions before saving to your daily log",
      "Works alongside manual tracking and structured plans",
    ],
  },
  {
    slug: "online-consultation",
    title: "Online Nutrition Consultations",
    shortTitle: "Online Consultations",
    tagline: "Private 1-on-1 video guidance with certified professionals",
    description:
      "Browse verified SVMB nutritionists by specialty and language, choose an available time slot, and meet online with no ongoing subscription required.",
    accessBadge: "Pay-Per-Session",
    href: "/consultations",
    primaryCtaLabel: "Browse Nutritionists",
    primaryCtaHref: "/consultations",
    icon: Video,
    highlights: [
      "Verified practitioners with transparent session pricing",
      "Direct online booking and scheduled video sessions",
      "Post-session notes and optional custom plan delivery",
    ],
  },
  {
    slug: "personalized-plans",
    title: "Personalized Dietary Plans",
    shortTitle: "Personalized Plans",
    tagline: "Multi-day nutrition programs tailored to your real life",
    description:
      "Built by your nutritionist after an assessment of your health history, allergies, metabolic needs, and daily schedule — delivered directly inside your SVMB workspace.",
    accessBadge: "With 1-on-1 Consultation",
    href: "/services/personalized-plans",
    primaryCtaLabel: "How Custom Plans Work",
    primaryCtaHref: "/services/personalized-plans",
    icon: Sparkles,
    highlights: [
      "Accounts for medical history, allergies, and preferences",
      "Structured daily meals with interactive completion tracking",
      "Adjustments coordinated directly with your nutritionist",
    ],
  },
  {
    slug: "plan-marketplace",
    title: "Plan Marketplace",
    shortTitle: "Plan Marketplace",
    tagline: "Ready-to-follow protocols authored by certified nutritionists",
    description:
      "Explore goal-specific meal plans available for standalone purchase when you want clear daily structure without booking live supervision.",
    accessBadge: "One-Time Purchase",
    href: "/marketplace",
    primaryCtaLabel: "Browse Marketplace",
    primaryCtaHref: "/marketplace",
    icon: ShoppingBag,
    highlights: [
      "Reviewed and approved before publication on SVMB",
      "Filter by dietary goal and price range",
      "Immediate access inside your client meal plans library",
    ],
  },
  {
    slug: "seasonal-programs",
    title: "Seasonal Programs",
    shortTitle: "Seasonal Programs",
    tagline: "Nutrition adapted to fasting periods and seasonal shifts",
    description:
      "Time-specific standalone plans crafted for periods when meal timing, hydration, and routines naturally change — including Ramadan fasting and seasonal transitions.",
    accessBadge: "Standalone Programs",
    href: "/services/seasonal-programs",
    primaryCtaLabel: "Explore Seasonal Programs",
    primaryCtaHref: "/services/seasonal-programs",
    icon: Calendar,
    highlights: [
      "Structured timing for Ramadan suhoor and iftar",
      "Adaptations for seasonal produce and energy demands",
      "One-time purchase with no subscription lock-in",
    ],
  },
];

export const LEGACY_SERVICE_HASH_MAP: Record<string, string> = {
  "#ai-calorie-estimation": "/services/ai-calorie-estimation",
  "#online-consultation": "/consultations",
  "#personalized-plans": "/services/personalized-plans",
  "#plan-marketplace": "/marketplace",
  "#seasonal-programs": "/services/seasonal-programs",
};
