# Comprehensive UI/UX Audit Report — Personalized Dietary Assessment Platform (`SVMB` / `Dieton`)

**Audit Date:** December 10, 2026  
**Scope:** Read-only full-codebase audit of `frontend/` (47 routes, 190 production files, 43,417 lines of code) + 7 targeted Playwright visual confirmation captures  
**Mode:** Audit only — zero project files modified

---

## 1. Executive Summary

### Overall Verdict

This platform has ambitious features (AI photo calorie scanning, personalized meal plans, live consultations, Stripe checkout, community feed, and three role-based dashboards), but right now it feels like **four separate prototypes stitched together without a shared design system or quality gate**. Every issue you noticed by eye is real and traceable directly to code: the landing page traps visitors inside ~13,400 pixels of multi-directional scroll-hijacking where the navigation bar vanishes for 5,000 pixels and scrolls into an empty dark void; primary CTA buttons on `/services` literally render invisible (white text on a transparent background) in Light mode; and `/about` and `/privacypolicy` render pale gray `#c0c8c8` text that is unreadable on white backgrounds. Underneath the visual cracks, several **critical UX and trust bugs** silently leak fake mock data (`"Dr. Souki"`, `"Dr. Sarah Smith"`, fake payouts, `"saved in demo mode"`), allow one-click permanent deletions without confirmation, freeze checkout buttons permanently on error, and break mobile layouts completely (such as the Nutritionist Schedule rendering totally blank at 390px and the Blog sidebar stamping itself over the search input). Fixing the underlying CSS token architecture (`globals.css`), unifying 17 hand-rolled modals and 10 disparate uploaders into single shared primitives, and fixing the silent mock-fallback bugs will dramatically elevate both usability and perceived professionalism far faster than polishing individual pages.

### Category Scorecard (Categories 1–15)

| # | Category | Critical | High | Medium | Low | Total |
|---|---|---:|---:|---:|---:|---:|
| 1 | Redundancy | 0 | 2 | 5 | 0 | 7 |
| 2 | Placeholders | 2 | 3 | 2 | 0 | 7 |
| 3 | Bad flow in sites (navigation & structure) | 2 | 3 | 1 | 1 | 7 |
| 4 | Pages with too much information density | 0 | 3 | 2 | 1 | 6 |
| 5 | Main landing page: messy motion & sticky sections | 1 | 4 | 2 | 0 | 7 |
| 6 | Actions with no indicators or confirmation | 2 | 4 | 0 | 0 | 6 |
| 7 | Bad or lazy mobile UI design | 2 | 3 | 2 | 0 | 7 |
| 8 | Inconsistent dashboard design | 0 | 3 | 2 | 0 | 5 |
| 9 | Inconsistent UI for uploads | 0 | 2 | 1 | 0 | 3 |
| 10 | Incomplete features for uploads | 0 | 3 | 1 | 0 | 4 |
| 11 | Incoherent, inconsistent UI design (overall) | 1 | 2 | 2 | 0 | 5 |
| 12 | The colored strip on cards ("AI slop" design) | 0 | 0 | 3 | 1 | 4 |
| 13 | Inconsistent colors, borders, radii, border colors | 2 | 1 | 2 | 1 | 6 |
| 14 | Bad UX flows (task-level) | 2 | 4 | 0 | 0 | 6 |
| 15 | Additional areas (states, a11y, forms, perf, auth, print) | 2 | 5 | 4 | 0 | 11 |
| **Total** | **All 15 Categories** | **16** | **42** | **29** | **4** | **91** |

### Top 10 Highest-Impact Fixes

1. **Fix broken CSS tokens, inverted radii, and unreadable Light-mode contrast (`globals.css`, `services.tsx`, `About.tsx`, `PrivacyPolicy.tsx`, `payment.tsx`)** — Immediately restores invisible `/services` CTAs, fixes inverted border radii (`rounded-md` = 16px inside `rounded-xl` = 12px cards), repairs dark-on-dark Stripe card inputs, and fixes 1.7:1 WCAG AA contrast failures across the entire product.
2. **Eliminate production mock-data leaks and silent fake-success handlers (`nutritionist/service.ts:235`, `client/consultations`, `client/support`, `nutritionist/support`, `SettingsPanel`, `nutritionist/earnings`)** — Stops real API failures from silently showing `"Dr. Souki"`, `"Dr. Sarah Smith"`, fake payouts, or wiping support tickets with `"saved in demo mode"`.
3. **Simplify the Main Landing Page motion & header (`(main)/page.tsx`, `aidetection.tsx`, `navbar.tsx`, `SmoothScrolling.tsx`)** — Replaces 13,435px of multi-directional pinned scroll-hijacking, the 5,000px disappearing navbar, the blank WebGL transition void, and global Lenis hijacking with a clean, standard vertical narrative and one persistent header.
4. **Fix P0 runtime & auth blockers (`login.tsx` Turnstile + Forgot Password, `subscription.tsx` button deadlock, `payment.tsx` `<Elements>` crash, `useAICalorieTracker.ts` render-abort loop, `meal-plans/[id]` infinite retry loop, `admin/blog` & `marketplace-plans` record-overwriting state bugs)** — Unblocks real users from getting locked out, stuck, or silently corrupting data.
5. **Add confirmation dialogs, loading states, and double-submit guards to all destructive/mutating actions** — Replaces 11 one-click destructive actions and 3 native `window.confirm()` calls with a single accessible Radix `<AlertDialog>` naming the item being deleted/cancelled.
6. **Replace all 17 hand-rolled `fixed inset-0` modals with Radix `<Dialog>` / `<AlertDialog>` and fix critical mobile breakages** — Immediately fixes focus trapping, Escape-to-close, scroll locking, the completely blank mobile Nutritionist Schedule (`schedule/page.tsx:419`), mobile sticky sidebar collisions (`blogpage.tsx:65`), and 480px+ fixed-width overflow toolbars.
7. **Build one shared `<FileUploadDropzone />` component and adopt it across all 9 upload surfaces** — Fixes broken AI photo & avatar previews, adds real drag-and-drop (preventing browser drop navigation), upfront file type/size rules, PDF support for certificates, MIME checks, and keyboard accessibility.
8. **Create one shared `<DashboardPageShell>` template and unify brand identity** — Standardizes max-width, page headers (ending duplicate titles), card styles, loading/empty/error states, and date/currency/badge formats across Admin, Client, and Nutritionist dashboards, and picks one single brand name (`Dieton` or `SVMB`).
9. **Fix broken site links, dead buttons, and navigation dead ends** — Repairs `/contact`, `/tos`, `/support`, `/high_admin`, preserves `?next=` on auth redirects, unblocks rejected nutritionists from reaching Support/Profile, and removes or wires up 15+ dead buttons/links.
10. **Split the 5 monolithic "god pages" and consolidate the 10-step Registration Wizard** — Breaks up `nutritionist/patients/page.tsx` (1,116L), `payment.tsx` (1,077L), `nutritionist/schedule/page.tsx` (768L), `admin/plans/page.tsx` (630L), and `client/profile/page.tsx` (590L), and trims Client Sign Up from 10 steps down to 4–5 steps.

---

## 2. Assumptions and Coverage

### Stack Detected

| Layer | Technology / Libraries Detected | Evidence |
|---|---|---|
| Framework | Next.js `16.1.6` (App Router, `output: 'standalone'`), React `19.2.3`, TypeScript `5` | `frontend/package.json`, `frontend/next.config.ts` |
| Styling & Tokens | Tailwind CSS v4 (`@tailwindcss/postcss`), `tw-animate-css`, `shadcn/tailwind.css`, CSS custom properties (`light`, `dark`, `special` via `next-themes`) | `frontend/src/app/globals.css`, `frontend/components.json` |
| UI Primitives | `radix-ui` `1.4.3` + `@radix-ui/react-slot` (21 files), `@headlessui/react` (2 files: `navbar.tsx`, `NutritionistProfileModal.tsx`), `cmdk` (1 file), plus unused `vaul`, `@tailwindplus/elements`, `@tanstack/react-table`, `@dnd-kit/*`, `react-hook-form` | `frontend/package.json` |
| Icon Libraries | `lucide-react` (86 files), `@heroicons/react` (1 file: `navbar.tsx`), `@tabler/icons-react` (installed, 0 files) | Automated import scan |
| Motion & Graphics | `gsap` + `@gsap/react` (8 files), `framer-motion` (18 files), `lenis` (global root wrapper + 19 `data-lenis-prevent` annotations), `ogl` WebGL2 (`HeroGlTransition.tsx`) | `frontend/package.json`, `SmoothScrolling.tsx` |
| Charts, Toasts, Payments, Media | `recharts` (2 files), `sonner` (29 files), `@stripe/react-stripe-js`, `browser-image-compression`, `zod` | `frontend/package.json` |
| Fonts | Google Fonts `Syne` (`--font-syne`) & `Space_Grotesk` (`--font-space-grotesk`) via `next/font/google` | `frontend/src/app/layout.tsx:8-18` |
| E2E / Unit Testing | Playwright `@playwright/test` `1.63.0` (`playwright.config.ts`, 4 specs in `e2e/`), Vitest `5.0.0` | `frontend/playwright.config.ts` |

### Assumptions Made

1. **Intended brand name:** The app currently mixes **three** names — `svmb.` (inside `logo.svg`/`logo2.svg`, hero eyebrow, footers, Privacy Policy), `Dieton` (`layout.tsx` metadata `<title>`, `payment.tsx`, `localStorage` key), and `NutriPlatform` (`/login` heading, support email addresses). Because the SVG logos render `svmb.` while `<title>` says `Dieton`, this report flags the mismatch and recommends standardizing on one canonical brand name before launch.
2. **Default visitor theme:** `layout.tsx:48` sets `defaultTheme="system"`, while `theme-provider.tsx:17` overrides only `/` to `forcedTheme="special"`. Most desktop and mobile visitors run OS Light mode, so Light mode is treated as a primary first-class surface alongside Dark and Special modes.
3. **Production readiness target:** Because `next.config.ts` sets `output: 'standalone'`, strict CSP headers, and Stripe/Turnstile integrations, the audit judges the UI against production-grade web standards (WCAG 2.2 AA, modern mobile ergonomics at 390×844, desktop 1440×900, no dead UI or mock leaks).
4. **Backend API behavior:** Backend Django views were not audited; frontend expectations (e.g., error handling, payload shapes, upload endpoints) are judged from frontend service modules (`src/lib/*`) and UI components.

### Audit Coverage

- **Covered in full (100% of frontend UI):** All **47 pages/routes** (`src/app/**/page.tsx`), all **4 layouts** (`app/layout.tsx`, `admin/layout.tsx`, `client/layout.tsx`, `nutritionist/layout.tsx`), `not-found.tsx`, `(main)/loading.tsx`, `proxy.ts`, `globals.css`, every shared UI primitive (`src/components/ui/*`), every dashboard shared component (`src/components/dashboard/**`), every landing/public/auth/checkout/form/AI component (`src/components/**`), `useAICalorieTracker.ts`, `lib/auth.ts`, `lib/profile.ts`, `lib/errorMessages.ts`, `lib/utils.ts`, `lib/payment.ts`, `lib/pdfReceipt.ts`, `lib/nutritionist/service.ts` + `mocks.ts`, and `public/` assets.
- **Explicitly skipped:** Backend Django code (`backend/`), AI service (`ai-service/`), unit/e2e test execution, and live authenticated Playwright screenshots (no real user credentials or backend mutations were run, per Hard Rule #7). Authenticated dashboard findings are therefore code-confirmed (`Confirmed`) for static code/DOM/CSS bugs and marked `Suspected` wherever runtime data or motion feel is required.

### Playwright Visual Confirmations Taken (7 of 15 Budget Used)

All 7 screenshots were captured in one read-only batch against the pre-existing production build (`npm run start`) using the already-installed Playwright Chromium binary (no config modified, no packages installed, screenshots stored outside the project in the agent scratch directory):

| Shot # | Finding(s) | Justification (Why Code Alone Was Insufficient) | Route & Viewport | Confirmed Result |
|---|---|---|---|---|
| **#1** | `[COH-01]`, `[TOK-02]` | Verify Tailwind v4 `@utility bg-btn-primary` cascade in Light mode to confirm whether a fallback background applied. | `/services` · 1440×900 (Light) | **Confirmed:** `"Explore Services"` button computed `backgroundColor: rgba(0,0,0,0)`, `backgroundImage: none`, `color: rgb(255,255,255)` — visually invisible white text on white background. Also confirmed `logo2.svg` displays `svmb.`. |
| **#2** | `[TOK-02]`, `[TOK-03]` | Verify actual visual legibility of hardcoded `text-[#c0c8c8]` and `#3DDC97` against Light mode `--background` (`#f9fafb`). | `/about` · 1440×900 (Light) | **Confirmed:** Entire right-column intro paragraph renders as washed-out pale gray on white (`1.70:1`); eyebrow & `"Personalized"` render as neon mint on white (`1.69:1`). |
| **#3** | `[LND-02]`, `[LND-05]` | Confirm whether both GSAP ScrollTrigger `<header>` elements are simultaneously hidden mid-hero scroll (`y=600`). | `/` (`scrollY=600`) · 1440×900 | **Confirmed:** Both `<header>` elements had `opacity: 0; visibility: hidden`. Document height measured `13,435px`. Bonus catch: `Veo` video `"V"` watermark peeks out behind chatbot FAB at bottom-right. |
| **#4** | `[LND-01]`, `[LND-04]` | Confirm static visual state inside the hero-to-services WebGL/pinned transition zone (`y=5600`). | `/` (`scrollY=5600`) · 1440×900 | **Confirmed:** Entire viewport renders as an empty dark-teal void (`#002027`) with only the floating glass pill navbar (Login button gone), progress rail, and chatbot FAB visible. |
| **#5** | `[MOB-02]` | Confirm whether `<aside className="md:col-span-3 sticky top-28">` actually stays pinned over scrolling content at 390px. | `/blog` (`scrollY=350`) · 390×844 | **Confirmed:** `<aside>` stayed `position: sticky` (`height: 699px`) and directly collided with the main column's `"Search articles, topics..."` input, stamping the search box across the Resources list. |
| **#6** | `[TOK-01]`, `[TOK-02]`, `[PLC-05]` | Verify computed `borderRadius` on inputs/buttons vs outer card (`globals.css` radius inversion) and mobile `/login` layout. | `/login` · 390×844 (Light) | **Confirmed:** Inputs (`24px`), submit button (`24px`), and card (`24px`) share identical pill-like radii; `svmb.` logo sits above `"NutriPlatform account"`; `"Sign up!"` mint link is nearly invisible on white; chatbot FAB overlaps bottom-right. |
| **#7** | `[MOB-03]`, `[ADD-05]` | Confirm whether `FloatingChatbot` (`w-[350px] right-6`) overflows or clips content on 390px mobile and verify mobile landing height. | `/` (chatbot open) · 390×844 | **Confirmed:** Mobile landing height is `13,663px`; chatbot card (`left: 16, right: 366`) sits off-center and clips `"How to track my mac|"` suggestion chip in half with no scrollbar cue. |

---

## 3. Inventories

### 3.1 Pages & Routes Inventory (47 Routes + 2 Special App Files)

| Route | Source File | Auth / Access (`proxy.ts`) | Primary Navigation Entry Point | Per-Page `<title>`? | Notes / Issues |
|---|---|---|---|---|---|
| `/` | `app/(main)/page.tsx` | Public (`forcedTheme="special"`) | Logo links everywhere | No | 13,435px pinned GSAP + WebGL landing page |
| `/services` | `app/(main)/services/page.tsx` | Public | Top navbar `Services` dropdown & footers | No | 7 invisible CTAs in Light/Dark; dead button |
| `/marketplace` | `app/(main)/marketplace/page.tsx` | Public | `/services` CTAs (NOT top navbar!) | No | Client-only search; un-debounced price filters |
| `/marketplace/[slug]` | `app/(main)/marketplace/[slug]/page.tsx` | Public | Marketplace cards | No | Broken `text-brand-foreground`; colored `border-l` strips |
| `/consultations` | `app/(main)/consultations/page.tsx` | Public | `/services`, Client Consultations (NOT top navbar!) | No | Dead `"View Providers"` button; typo `"consultation!."` |
| `/consultations/nutritionists` | `app/(main)/consultations/nutritionists/page.tsx` | Public | `/consultations` CTA | No | Emoji `📍`; modal lacks Book CTA |
| `/consultations/schedule` | `app/(main)/consultations/schedule/page.tsx` | Public (checkout requires auth) | Nutritionist cards (`?id=X`) | No | Dead date arrows; `"14:00 PM"`; missing `?id=` dead end |
| `/blog` | `app/(main)/blog/page.tsx` | Public | Top navbar & footers | No | Sticky sidebar breaks 390px mobile; 5 dead controls |
| `/blog/[slug]` | `app/(main)/blog/[slug]/page.tsx` | Public | Blog cards | No | Broken Unsplash/Pexels URL; `placehold.co` related posts |
| `/community` | `app/(main)/community/page.tsx` | Public (posting requires auth) | Top navbar, footers, `/client/community` | No | Duplicates `/client/community`; unguarded guest composer |
| `/faq` | `app/(main)/faq/page.tsx` | Public | Landing FAQ, footers, Client Support | No | Export misnamed `PrivacyPolicyPage`; hidden mobile TOC |
| `/about` | `app/about/page.tsx` | Public (outside `(main)`) | Top navbar & footers | No | Unreadable `#c0c8c8` on Light; dead `"Read the Manifesto"` |
| `/privacypolicy` | `app/privacypolicy/page.tsx` | Public (outside `(main)`) | Footers, Client Support | No | `"use clint";` typo; unreadable `#c0c8c8`; 3 fake clickable cards |
| `/subscription` | `app/(main)/subscription/page.tsx` | **Protected** (client/admin only; blocks guests!) | Top navbar `"Subscriptions"`, landing pricing | No | Blocks guests without `?next=`; error button deadlock; `"Save 15%"` |
| `/payment` | `app/(main)/payment/page.tsx` | **Protected** (client/admin only) | Marketplace, Consultations, Subscription checkout | No | Dark `#1e293b` Stripe text; `<Elements>` crash fallback |
| `/dashboard` | `app/(main)/dashboard/page.tsx` | Server cookie redirect | **Orphan** (0 internal links!) | No | Redirects by `user_role` cookie to `/admin`, `/nutritionist`, `/client` |
| `/login` | `app/login/page.tsx` | Public (does NOT redirect logged-in users) | Top navbar, auth prompts | No | Missing Turnstile token; no Forgot Password; `"NutriPlatform"` mismatch |
| `/register` | `app/register/page.tsx` | Guest-only (redirects logged-in users) | Top navbar `"Sign Up"` / `"Get Started"` | No | Export misnamed `LoginPage`; 10-step wizard; drops `goalCustom` |
| `/register/nutritionist` | `app/register/nutritionist/page.tsx` | Public | Link at bottom of `/register` only | No | 12-field single scroll; ignores `/register/pending` on submit |
| `/register/pending` | `app/register/pending/page.tsx` | Public | Redirect from `/login` on 403 pending | No | `"Sign in"` button loops right back to `/register/pending` |
| `/client` | `app/(main)/(dashboards)/client/page.tsx` | Client (and admin) | Sidebar `Overview` | No | 3× `todayIntake`; duplicate Hero CTAs; always `"Good morning"` |
| `/client/meal-plans` | `app/(main)/(dashboards)/client/meal-plans/page.tsx` | Client | Sidebar `Meal Plans` | No | Ignores `plan_cover`; hardcoded `"Updated: Today"` |
| `/client/meal-plans/[id]` | `app/(main)/(dashboards)/client/meal-plans/[id]/page.tsx` | Client | Meal plan cards | No | Infinite retry loop; multi-snack deadlock; 400/404 celebration bug |
| `/client/consultations` | `app/(main)/(dashboards)/client/consultations/page.tsx` | Client | Sidebar `Consultations` | No | Silent mock fallback `"Dr. Sarah Smith"`; UTC date bug; 3 `console.log`s |
| `/client/calorie-tracker` | `app/(main)/(dashboards)/client/calorie-tracker/page.tsx` | Client | Sidebar `Calorie Tracker`, Hero CTAs | No | Broken AI preview; render abort loop; orphaned review modal |
| `/client/calorie-tracker/history` | `app/(main)/(dashboards)/client/calorie-tracker/history/page.tsx` | Client | Link inside `CalorieDailySummary` | No | Double-fetch bug; duplicate daily totals; no table scroll wrapper |
| `/client/community` | `app/(main)/(dashboards)/client/community/page.tsx` | Client | Sidebar `Community` | No | Duplicates `/community`; silent delete failure removes UI post |
| `/client/subscription` | `app/(main)/(dashboards)/client/subscription/page.tsx` | Client | Sidebar `Subscription`, AI Paywall | No | `"Save 20%"` conflicts with `/subscription` `"Save 15%"`; no cancel UI |
| `/client/invoices` | `app/(main)/(dashboards)/client/invoices/page.tsx` | Client | Sidebar `Invoices` | No | 3× `total_paid` in modal; broken shimmer; no print CSS; XSS in PDF |
| `/client/profile` | `app/(main)/(dashboards)/client/profile/page.tsx` | Client | User dropdown, Settings Profile tab (**NOT in sidebar**) | No | 12-field form; avatar upload buried at bottom w/ no live preview |
| `/client/support` | `app/(main)/(dashboards)/client/support/page.tsx` | Client | Sidebar `Support` | No | Fake `"saved in demo mode"` toast on error wipes user text |
| `/client/settings` | `app/(main)/(dashboards)/client/settings/page.tsx` | Client | Sidebar `Settings`, User dropdown | No | Wrapper for `SettingsPanel` (tab color clash, fake notifications) |
| `/nutritionist` | `app/(main)/(dashboards)/nutritionist/page.tsx` | Nutritionist (approval-gated) | Sidebar `Overview` | No | Fake weekday pills/avatars; all-time earnings labeled `"This Week"` |
| `/nutritionist/schedule` | `app/(main)/(dashboards)/nutritionist/schedule/page.tsx` | Nutritionist | Sidebar `Schedule` | No | **Blank on mobile**; no Prev/Next Week; cancelled→finished bug |
| `/nutritionist/patients` | `app/(main)/(dashboards)/nutritionist/patients/page.tsx` | Nutritionist | Sidebar `Patient list` | No | 1,116L 4-screen monolith; blank Goals & false `"Pending Plan"` |
| `/nutritionist/consultations` | `app/(main)/(dashboards)/nutritionist/consultations/page.tsx` | Nutritionist | Sidebar `Consultations` | No | Duplicates Schedule modal; no Cancel confirm; notes capped at 3 |
| `/nutritionist/marketplace-plans` | `app/(main)/(dashboards)/nutritionist/marketplace-plans/page.tsx` | Nutritionist | Sidebar `Meal Plans` | No | 1-click delete; Back→Create overwrites edited plan; `colSpan={6}` bug |
| `/nutritionist/earnings` | `app/(main)/(dashboards)/nutritionist/earnings/page.tsx` | Nutritionist | Sidebar `Earnings` | No | Hardcoded `mockPayouts`; 3 conflicting commission rates; no payout action |
| `/nutritionist/profile` | `app/(main)/(dashboards)/nutritionist/profile/page.tsx` | Nutritionist | User dropdown, Settings (**NOT in sidebar**) | No | Broken file input contrast; no live avatar preview |
| `/nutritionist/support` | `app/(main)/(dashboards)/nutritionist/support/page.tsx` | Nutritionist | Sidebar `Support` | No | 2 dead `href="#"` links; posts to `/client/feedback/`; fake demo toast |
| `/nutritionist/settings` | `app/(main)/(dashboards)/nutritionist/settings/page.tsx` | Nutritionist | Sidebar `Settings`, User dropdown | No | Wrapper for `SettingsPanel` |
| `/admin` | `app/(main)/(dashboards)/admin/page.tsx` | High Admin | Sidebar `Overview` | No | Permanently empty `Recent Activity`; green Check on pending count |
| `/admin/users` | `app/(main)/(dashboards)/admin/users/page.tsx` | High Admin | Sidebar `Users` | No | 496px non-wrapping mobile filter; Ban→Unban stale bug; no confirm on Ban |
| `/admin/approvals` | `app/(main)/(dashboards)/admin/approvals/page.tsx` | High Admin | Sidebar `Approvals` | No | No Approve/Reject confirm; `$null`/`N/A years`; stale rejection input |
| `/admin/plans` | `app/(main)/(dashboards)/admin/plans/page.tsx` | High Admin | Sidebar `Plans` | No | `w-[480px]` mobile overflow TabsList; dead `Edit` buttons; 1-click Archive |
| `/admin/moderation` | `app/(main)/(dashboards)/admin/moderation/page.tsx` | High Admin | Sidebar `Moderation` | No | Placeholder `{/* Skeleton logic... */}`; 1-click permanent Delete |
| `/admin/blog` | `app/(main)/(dashboards)/admin/blog/page.tsx` | High Admin | Sidebar `Blog` | No | Close `X` stale state overwrites prior post; URL-only image; `window.confirm` |
| `/admin/subscriptions` | `app/(main)/(dashboards)/admin/subscriptions/page.tsx` | High Admin | Sidebar `Subscriptions` | No | False `"local browser state"` notice on live API; unconfirmed Reset |
| `/admin/inquiries` | `app/(main)/(dashboards)/admin/inquiries/page.tsx` | High Admin | Sidebar `Inquiries` | No | No loading/double-submit guard; hides past response; leaks draft text |
| `/admin/settings` | `app/(main)/(dashboards)/admin/settings/page.tsx` | High Admin | Sidebar `Settings` | No | `SettingsPanel` with `hideProfile={true}` (0 admin settings) |
| *404* | `app/not-found.tsx` | Global | Any unknown URL | No | Links to non-existent `/contact` (404→404); 1.92:1 contrast |
| *Loading* | `app/(main)/loading.tsx` | `(main)` group | Route transitions | N/A | Ignores `prefers-reduced-motion`; 400px blur orb |
| *Error* | *(Missing)* | — | — | — | **No `error.tsx` or `global-error.tsx` anywhere in `src/app/`** |

---

### 3.2 Shared Components Inventory (Flagging Duplicates & Dead Code)

| Component Type | Implementations Found | Usage & Duplication Verdict |
|---|---|---|
| **Buttons** | `src/components/ui/Button.tsx` (156 uses) + **95 raw `<button>`** + `motion.button` across 20+ files | **Fragmented.** Core `<Button>` exists with CVA variants, but 38% of buttons bypass it and re-invent heights/radii/colors; `isLoading` collapses button width by replacing `{children}`. |
| **Cards** | `src/components/ui/Card.tsx` (82 uses) + dozens of custom `rounded-[28px]`/`rounded-[32px]`/`rounded-[2rem]` `<div>` cards | **Split.** Overview dashboards and public pages bypass `<Card>`, creating two incompatible card languages. |
| **Modals / Dialogs** | `ui/dialog.tsx` (1 use: `meal-plans/[id]`), `ui/alert-dialog.tsx` (2 uses: `admin/users`, `client/community`), HeadlessUI `<Dialog>` (2 uses: `navbar`, `NutritionistProfileModal`), **17 hand-rolled `fixed inset-0` overlays**, **3 native `window.confirm()`** | **Severe duplication (5 modal systems!).** 17 hand-rolled overlays lack focus traps, Escape dismiss, scroll lock, and ARIA dialog semantics. |
| **Selects / Dropdowns** | `ui/select.tsx` (Radix), `ui/dropdown-menu.tsx` (Radix), `ui/GenericDropdown.tsx` (custom glassmorphic `<li onClick>`), inline custom dropdowns in `StepCountrySelect.tsx`, `StepDiet.tsx`, `NutritionistRegistrationForm.tsx` (`MultiSelectDropdown`), HeadlessUI `<Popover>` in `navbar.tsx` | **Severe duplication (6 dropdown patterns!).** `GenericDropdown` & custom form dropdowns break keyboard navigation and screen readers. |
| **Inputs / Textareas** | `ui/Input.tsx` (61 uses) + **28 raw `<input>`**; `ui/textarea.tsx` vs raw `<textarea>` (`admin/blog`, `admin/inquiries`, `community`, `support`, `ReviewModal`) | **Fragmented.** 6 different heights (`h-7` to `h-14`/`py-4`) and mismatched glass vs flat surfaces. |
| **Sidebars / Nav** | `components/dashboard/shared/Sidebar.tsx` (636L) wrapping `components/ui/sidebar.tsx` (681L, ~90% unused except mobile Sheet!); `components/layout/navbar.tsx` (571L, duplicates full `<header>` twice!) | **Heavy duplication.** `ui/sidebar.tsx` ships ~600 dead lines; `navbar.tsx` duplicates desktop/mobile markup across State A & State B. |
| **Footers** | `components/layout/footer.tsx` (175L, 14 pages) vs `components/layout/footer2.tsx` (216L, `/` only) | **95% copy-pasted duplicate.** Both carry the same broken links (`/tos`, `/support`), `#` socials, `"SVMB"` copyright, and dead newsletter form. |
| **File Uploaders** | **0 shared uploader components** — 9 separate bespoke `<input type="file">` implementations + 1 URL-only input | **Total fragmentation.** Every upload surface looks and behaves differently. |
| **Dashboard Charts & Stats** | `components/dashboard/client/CalorieStats.tsx` & `ProgressChart.tsx` (used ONLY by `nutritionist/patients`!) vs inline re-implementations in `client/page.tsx` vs Recharts `AreaChart`/`BarChart` in `nutritionist` | **Duplicated & misnamed.** Client dashboard doesn't even use its own `dashboard/client/*` components. |
| **Page Headers, Empty, Loading, Error States** | **0 shared `<PageHeader>`, `<EmptyState>`, `<ErrorState>`, or `<DataTable>` components** | **Built from scratch on every page** (5 loading patterns, 4 empty patterns, 6 error patterns). |
| **Unused Dead Components (10 files, 3,068 LOC)** | `ai/prompt-input.tsx` (1,455L), `ai/attachments.tsx` (540L), `ai/model-selector.tsx` (306L), `ai/reasoning.tsx` (208L), `testimonials.tsx` (162L), `ai/conversation.tsx` (136L), `features.tsx` (98L), `ai/sources.tsx` (75L), `hero-section.tsx` (61L), `animations/FadeIn.tsx` (27L) | **0 imports anywhere in `src/`.** Note: `testimonials.tsx` contains joke `"Michael Jackson / Marketing heehee Manager"` copy; `attachments.tsx` contains `picsum.photos` & `console.log`. |

---

### 3.3 Design Tokens in Use (Quantitative Inventory)

#### A. Colors, Gray Families, Arbitrary Hexes & Undefined Tokens

| Token Group | Values in Use | Count / Locations | Notes |
|---|---|---|---|
| **Semantic tokens (most used)** | `text-muted-foreground` (725), `text-foreground` (501), `text-primary` (281), `bg-card` (133), `bg-accent` (129), `text-brand` (123), `bg-background` (113), `bg-primary` (75), `text-destructive` (74), `text-primary-foreground` (70), `bg-muted` (67), `text-card-foreground` (59), `bg-secondary` (35), `bg-brand` (25), `bg-button-primary` (18) | Across 90+ files | Core palette exists, **but** `text-brand` (`#3DDC97`) fails Light contrast (1.77:1) and `bg-primary` fails Light normal text contrast (3.77:1). |
| **Hardcoded hex colors (21 distinct)** | `#3ddc97` (49), `#97e7cc` (29), `#c0c8c8` (28), `#414848` (21), `#a9edd2` (11), `#1c5a64` (8), `#052b34` (5), `#bff5dd` (3), `#12161b` (3), `#1a2027` (3), `#0d3239` (2), `#ef4444` (2), `#b4bcb8` (1), `#04130d` (1), `#01181d` (1), `#f5eee4` (1), `#0e9859` (1), `#75a266` (1), `#1e293b` (1), `#94a3b8` (1), `#082e35` (1) | **171 total occurrences** (`PrivacyPolicy` 58L, `About` 29L, `aidetection`, `SettingsPanel`, `payment`, `features`) | Bypasses theme switching completely; breaks Light mode on `/about`, `/privacypolicy`, `/payment`. |
| **Mixed Tailwind gray families** | `gray-*` (22 uses in 3 files: `NotificationDropdown`, `SettingsPanel`, `testimonials`) vs `slate-*` (6 uses in `features.tsx`) vs CSS var neutral/cool grays (`#12161b`, `#1a2027`, `#414848`, `#c0c8c8`) | 28 raw gray utility classes | Mixes cool gray, slate, and teal-tinted grays in one product. |
| **Hardcoded palette colors bypassing theme** | `amber-*` (55+ uses), `emerald-*` (30+ uses), `violet-*`/`purple-*`, `rose-*`/`pink-*`, `orange-*`, `blue-*`, `teal-*`, `text-white` (43), `bg-white/80` (5) | `SettingsPanel`, `client/calorie-tracker/history`, `nutritionist/*`, `not-found.tsx`, `navbar.tsx` | Frequently missing `dark:` overrides (`text-amber-700`, `text-amber-600`, `text-violet-600`, `text-emerald-600`). |
| **Undefined / broken color & border tokens** | `text-brand-foreground` (5× in `SingleMarketPlacePlanComponent.tsx`), `border-border-subtle` (1× in `navbar.tsx:330`), `border-inner` (1× in `client/meal-plans/page.tsx:137`), `text-sidebar-foreground`/`bg-sidebar`/`border-sidebar-border`/`bg-sidebar-accent` (22× in `ui/sidebar.tsx` & `Sidebar.tsx`) | **29 broken token references** | Not defined in `globals.css` `@theme inline` — silently compile to no-ops! |

#### B. Border Radii (24 Distinct Utilities + Inverted Scale Bug!)

> **Critical CSS Token Inversion (`src/app/globals.css:60-62`):** `@theme inline` overrides `--radius-sm: 0.75rem (12px)`, `--radius-md: 1rem (16px)`, and `--radius-lg: 1.5rem (24px)`, while leaving `--radius-xl` (`0.75rem = 12px`) and `--radius-2xl` (`1rem = 16px`) at Tailwind v4 defaults! Result: **`rounded-lg` (24px) > `rounded-md` (16px) > `rounded-xl` (12px)**, so buttons/inputs inside cards have *larger* corner radii than the cards containing them.

| Radius Class | Effective Size | Count | Representative Locations |
|---|---|---:|---|
| `rounded-full` | 9999px | 240 | Pills, avatars, badges, FABs, Hero CTAs |
| `rounded-xl` | **12px** (default) | 181 | `<Card>`, modals (`admin/blog`, `inquiries`), buttons |
| `rounded-2xl` | **16px** (default) | 123 | Profile glass inputs, `GenericDropdown`, `admin/users` modal, sidebar items |
| `rounded-lg` | **24px** *(overridden!)* | 108 | `<Dialog>`, `<AlertDialog>`, `/login` inputs & buttons, `admin/approvals` modal |
| `rounded-md` | **16px** *(overridden!)* | 68 | `<Button>`, `<Input>`, `<Select>`, `<Textarea>`, `<Skeleton>` |
| `rounded-3xl` | 24px | 28 | `admin/page`, `client/invoices` modal, `nutritionist/earnings` modal, `navbar` popover |
| `rounded` | 4px | 24 | Status spans, inline tags (`admin/plans`, `client/community`) |
| `rounded-[2rem]` | 32px | 18 | `About`, `consultations`, `landing-subscription`, `newsletter`, `content` |
| `rounded-[28px]` | 28px | 15 | `client/page`, `admin/page`, `nutritionist/page`, `CalorieStats`, `ProgressChart` |
| `rounded-sm` / `rounded-none` / `rounded-[32px]` | 12px / 0 / 32px | 7 / 6 / 5 | `DropdownMenu`, `navbar`, `Sidebar` outer shell, `nutritionist/layout` |
| **12 one-off arbitrary radii** | `2px`, `3px`, `4px`, `12px`, `14px`, `20px`, `36px`, `44px`, `3rem`, `4xl`, `xs`, `inherit` | 1–2 each (16 total) | `client/page:214` (`36px`/`44px`), `Sidebar` (`14px`/`20px`), `aidetection` (`12px`), `nutritionist/profile:349` (`4xl`), `About:156` (`3rem`) |

#### C. Borders, Shadows, Spacing & Typography

| Category | Distinct Values | Top Values (Count) & Outliers |
|---|---|---|
| **Border widths (19)** | `border` (420), `border-b` (60), `border-t` (59), `border-0` (32), `border-2` (20), `border-l` (13), `border-4` (11), `border-l-4` (10), `border-r` (9), plus `border-l-[6px]` (1), `border-l-[4px]` (1), `border-l-2` (2), `border-t-2` (1), `border-r-2` (1) | Dashed (`border-dashed`: 16) used for empty states, dropzone fakes, and dividers; `border-none` (8). |
| **Border colors (50+)** | `border-border` (425), `border-border/50` (25), `border-primary` (24), `border-primary/20` (20), `border-[#414848]` (18), `border-input` (17), `border-transparent` (16), `border-brand` (14), `border-destructive/30` (13), `border-border/60` (11), plus 40+ opacity/palette/hex variants | `--input` border contrast against `--card` fails WCAG 3:1 UI contrast in all 3 themes (`1.24:1` Light, `1.59:1` Dark, `1.10:1` Special). |
| **Shadows (19)** | `shadow-sm` (144), `shadow-lg` (36), `shadow-xl` (32), `shadow-xs` (28), `shadow-none` (24), `shadow-2xl` (23), `shadow-md` (21), `shadow-brand` (19), `shadow-primary/20` (9), `shadow-inner` (6), `shadow-brand/20` (6), plus 8 colored-glow arbitrary shadows (`shadow-[0_0_15px_rgba(...)]`, `shadow-[0_8px_32px_rgba(0,0,0,0.05)]`) | Heavy mixing of flat shadcn (`shadow-xs`/`shadow-sm`) with dramatic glass/neon shadows (`shadow-2xl`, `shadow-brand/50`). |
| **Spacing** | Standard 4px scale dominates (`2`: 666, `4`: 634, `3`: 537, `6`: 472, `1`: 319, `8`: 243) | **17 off-scale arbitrary spacing values**: `pt-[26px]`, `mt-[18px]`, `mt-[30px]`, `mt-[44px]`, `gap-[10px]`, `gap-[26px]`, `px-[18px]`, `pl-[68px]`, `ml-[4%]`, `p-[3px]`, `ml-[-0.45rem]`, etc. |
| **Font families (8 classes)** | Default `Space Grotesk` (`--font-space-grotesk`), `font-[Syne]` (33), `font-mono` (17), `font-serif` (13 — **unloaded system serif!**), `font-headline` (9 — **undefined!**), `font-sans` (5), `font-syne` (3 — **undefined!**), `font-body` (2 — **undefined!**), `font-display` (1 — **undefined!**) | 4 font utility names don't exist in `globals.css`; `Syne` is loaded as `--font-syne` in `layout.tsx` but never mapped to a Tailwind `@theme` font token! |
| **Font sizes (35 classes)** | `text-sm` (601), `text-xs` (295), `text-lg` (111), `text-3xl` (71), `text-xl` (68), **`text-[10px]` (62)**, `text-2xl` (58), `text-base` (49), `text-4xl` (38), `text-5xl` (28), plus **22 arbitrary pixel sizes** (`9px`, `9.5px`, `10px`, `11px`, `12px`, `13px`, `14px`, `15px`, `16px`, `17px`, `18px`, `22px`, `28px`, `29px`, `32px`, `40px`, `44px`, `50px`, `52px`, `68px`, `76px`, `10rem`) | **72 occurrences of sub-12px text (`9px`–`11px`)** — fails basic legibility, especially on mobile. |

---

### 3.4 Complete Action Inventory Table (Category #6)

| Action | Location | Loading Indicator | Success Feedback | Error Feedback | Confirmation (if Destructive) | Double-Submit Protection | Verdict |
|---|---|---|---|---|---|---|---|
| **Public / Auth / Checkout** | | | | | | | |
| Login (`POST /api/auth/login`) | `auth/login.tsx:59` | `"Signing in..."` | Redirect (no toast) | Inline email error / toast | N/A | Disabled while loading | **FAIL** — Missing Turnstile token; disabled submit hides Zod errors |
| Client Register (`POST /auth/register/client/`) | `Registration-Flow.tsx:196` | `"Submitting..."` | `toast.success` → `/login` | `toast.error` | Step 10 Review + Terms | Disabled while pending | **WARN** — Drops `goalCustom`; no auto-login |
| Nutritionist Register (Server Action) | `NutritionistRegistrationForm.tsx:285` | `"Submitting..."` | Hand-rolled modal | Inline banner + field errors | None | Disabled while pending | **WARN** — Doesn't route to `/register/pending` |
| Start Meal Plan Checkout | `SingleMarketPlacePlanComponent.tsx:191` | Button spinner | Redirect `/payment` | Auth banner w/ login link OR inline error | None | Guarded & disabled | **PASS** |
| Start Consultation Checkout | `scheduleconsultation.tsx:255` | Button spinner | Redirect `/payment` | Raw inline error (NO login link!) | None | Guarded & disabled | **FAIL** — Missing 401 login redirect/prompt |
| Start Subscription Checkout (`/subscription`) | `subscription.tsx:58` | `"Starting Checkout..."` | Redirect `/payment` | Inline error | None | Guarded | **FAIL (CRITICAL)** — Never resets state on error → permanent deadlock |
| Confirm Stripe Payment | `payment.tsx:334` | Banner + spinner | Success state + Continue | Dedicated failure banners | Pay btn shows amount | Guarded & disabled | **FAIL** — `<Elements>` crash fallback; dark card text; wrong Continue link |
| Public Community Create Post | `communitypage.tsx:255` | Spinner | **NONE** (silent refresh) | `toast.error` | None | Disabled | **FAIL** — No success/moderation feedback; shown to guests |
| Public Community Delete Post | `communitypage.tsx:277` | **NONE** | **NONE** | `toast.error` | Native `window.confirm` | **NONE** | **FAIL** — Unprotected, no feedback, native dialog |
| Public Community Comment | `communitypage.tsx:288` | Spinner | Appends comment | `toast.error` | None | Btn only (**Enter key unguarded!**) | **WARN** — Enter key race condition |
| Footer / Landing Newsletter Subscribe | `footer.tsx:111`, `footer2.tsx:152`, `newsletter.tsx:11` | None / fake 1s spinner | None / fake `"Subscribed!"` | None | None | None / disabled | **FAIL** — Completely fake/dead forms |
| Logout (Desktop / Mobile) | `UserProfileDropdown:36`, `navbar.tsx:533` | **NONE** | Redirect `/login` | Swallowed | None | **NONE** | **WARN** — Mobile logout doesn't `await` before navigation |
| Clear AI Chat | `FloatingChatbot.tsx:177` | Sync | Clears messages | N/A | **NONE** (destructive wipe) | N/A | **WARN** — Accidental data loss, no undo |
| **Client Dashboard** | | | | | | | |
| Submit AI Meal Photo | `calorie-tracker/page.tsx:313` | 4-stage UI | Opens review modal | Inline + `toast.error` | N/A | Disabled | **FAIL** — Render-abort loop in hook; preview broken before submit |
| Cancel Queued AI Job | `MealLoggingSection.tsx:303` | **NONE** | Silent reset | **NONE** (swallowed) | None | **NONE** | **FAIL** — Silent failure & no loading |
| Confirm & Save AI Meal | `calorie-tracker/page.tsx:375` | Button spinner | `toast.success` | `toast.error` | Review modal | Disabled | **WARN** — No meal delete/edit after save; broken mass math |
| Discard AI Analysis | `calorie-tracker/page.tsx:413` | Button spinner | `toast.info` | **Swallowed** (toasts discarded!) | **NONE** (burns daily quota!) | Disabled | **FAIL** — Destructive unconfirmed; silent error |
| Submit Manual Meal | `calorie-tracker/page.tsx:454` | Button spinner | `toast.success` | `toast.error` | None | Disabled | **WARN** — No edit/delete after save |
| Client Community Create / Delete Post | `client/community/page.tsx:67,85` | Create: Yes / Delete: **NO** | `toast.success` | Delete: **Swallowed** (deletes UI row anyway!) | Delete: Radix `AlertDialog` | Delete: **NONE** | **FAIL** — Delete hides API failure & lacks loading/guard |
| Submit Review (Plan / Consultation) | `ReviewModal.tsx:29` | Spinner | `toast.success` + 3s screen | Generic `toast.error` | Modal | Disabled | **WARN** — Button remains clickable after review; uncleaned timeout |
| Advance Meal Plan Day | `meal-plans/[id]/page.tsx:145` | Button spinner | Loads next day (no toast) | **BROKEN** (400/404 triggers celebration!) | **NONE** (irreversible!) | Disabled | **FAIL (CRITICAL)** — Misleading celebration on error; unconfirmed |
| Save Client Profile + Targets + Avatar | `client/profile/page.tsx:151` | `Button isLoading` | `toast.success` | Partial/generic `toast.error` | None | Disabled | **WARN** — 2-call desync if targets PATCH fails |
| Upgrade Subscription (`/client/subscription`) | `client/subscription/page.tsx:121` | Spinner | Redirect `/payment` | Error banner hidden behind modal | Custom modal | Disabled | **WARN** — No cancel/pause option for subscribers |
| Download PDF Receipt / Statement | `client/invoices:419`, `nutritionist/earnings:698` | **NONE** | `toast.info` + print popup | Popup-blocked toast | None | **NONE** | **WARN** — Blocked on mobile; wrong consultation label; XSS risk |
| Submit Support Ticket (Client & Nutri) | `client/support:31`, `nutritionist/support:16` | Spinner | `toast.success` | **BROKEN** — Fake `"demo mode"` success wipes form! | None | Disabled | **FAIL (CRITICAL)** — Lies to users & destroys typed text on error |
| Mark 1 / All Notifications Read | `SettingsPanel.tsx:175,191` | **NONE** | Silent dim | **Swallowed** (fakes success!) | None | **NONE** | **FAIL** — Optimistic without rollback; header bell stays stale |
| **Nutritionist Dashboard** *(All 17 `nutritionist/service.ts` calls swallow AxiosError via `hasNetworkError`!)* | | | | | | | |
| Update Zoom Link (Consultations / Schedule) | `consultations:102`, `schedule:170` | `"Saving..."` / `"Updating..."` | `toast.success` | Swallowed (`service.ts`) | None (emails client; allows blank in Schedule!) | Disabled | **FAIL** — Swallows errors; Schedule modal can wipe link |
| Finish / Cancel Consultation | `nutritionist/consultations/page.tsx:146` | **NONE** | `toast.success` | Swallowed (`service.ts`) | **NONE** (Cancel is destructive!) | **NONE** | **FAIL (CRITICAL)** — 1-click unconfirmed Cancel/Finish |
| Add Patient Note | `nutritionist/consultations/page.tsx:127` | `"Saving note..."` | `toast.success` | Swallowed (`service.ts`) | None | Disabled | **WARN** — Swallows error; notes truncated to 3 |
| Create / Edit Marketplace Plan | `nutritionist/marketplace-plans/page.tsx:105` | `"Submitting..."` | `toast.success` | Swallowed (`service.ts`) | None | Disabled | **FAIL** — Back→Create overwrites edited plan; validation bug |
| Delete Marketplace Plan | `nutritionist/marketplace-plans/page.tsx:189` | **NONE** | `toast.success` | Swallowed (`service.ts`) | **NONE** (1-click permanent delete!) | **NONE** | **FAIL (CRITICAL)** — Unconfirmed 1-click delete |
| Create / Update / Delete Patient Plan | `nutritionist/patients/page.tsx:312,359` | `"Deploying..."` (shared!) | `toast.success` | Swallowed (`service.ts`) | Delete: native `window.confirm` | Disabled | **FAIL** — Swallows error; native confirm; shared spinner mislabels Delete |
| Save Nutritionist Profile | `nutritionist/profile/page.tsx:98` | `Button isLoading` | `toast.success` | Swallowed (`service.ts`) | None | Disabled | **WARN** — 0 client validation; swallows error |
| Save Availability / Block & Remove Holiday | `nutritionist/schedule/page.tsx:201,220,261` | Save/Block: Yes; Remove: **NO** | `toast.success` | Swallowed (`service.ts`) | Remove holiday: **NONE** | Remove: **NONE** | **FAIL** — No start<end or past-date check; swallows errors |
| **Admin Dashboard** | | | | | | | |
| Approve / Reject Nutritionist | `admin/approvals/page.tsx:68,83` | **NONE** (dim only) | `toast.success` | Generic `toast.error` | **NONE** | Disabled | **FAIL** — High-impact approval/rejection without confirm or spinner |
| Create / Update Blog Article | `admin/blog/page.tsx:47` | Text change only | `toast.success` | Generic `toast.error` | None | Disabled | **FAIL** — Close `X` stale state causes New Article to overwrite prior post |
| Delete Blog Article | `admin/blog/page.tsx:92` | **NONE** | `toast.success` | Generic `toast.error` | Native `window.confirm` | **NONE** | **FAIL** — No loading, no double-submit guard, native confirm |
| Resolve Support Inquiry | `admin/inquiries/page.tsx:41` | **NONE** | `toast.success` | Generic `toast.error` | None | **NONE** | **FAIL** — No submitting state, allows empty reply |
| Approve / Hide / Delete Community Post | `admin/moderation/page.tsx:60,78,96` | **NONE** (dim only) | `toast.success` | `getUserFacingErrorMessage` | **Delete: NONE!** | Disabled | **FAIL (CRITICAL)** — 1-click permanent Delete without confirmation |
| Approve / Reject / Archive Plan | `admin/plans/page.tsx:127,156,172` | **NONE** | `toast.success` | Generic `toast.error` | **NONE** (1-click Archive/"Delete"!) | Archive: **NONE** | **FAIL (CRITICAL)** — Unconfirmed Archive + hardcoded rejection reason |
| Edit Plan (Live & Seasonal) | `admin/plans/page.tsx:328,409` | N/A | **DEAD BUTTON** | N/A | N/A | N/A | **FAIL** — No `onClick` handler |
| Save / Reset Subscription Pricing | `admin/subscriptions/page.tsx:42,74` | Save: text only; Reset: **NO** | `toast.success` | Generic `toast.error` | **Reset: NONE!** | Reset: **NONE** | **FAIL** — Unconfirmed live global price reset |
| Ban / Unban User | `admin/users/page.tsx:128` | **NONE** | `toast.success` | Generic `toast.error` | **NONE** (1-click in table!) | Table: **NONE** | **FAIL (CRITICAL)** — 1-click Ban + stale modal state breaks Unban |
| Delete User Permanently | `admin/users/page.tsx:110` | **NONE** (closes before finish) | `toast.success` | Generic `toast.error` | **YES** — Radix `AlertDialog` naming user | **NONE** | **WARN** — Best confirm dialog in app, but lacks `isDeleting` loading/guard |

---

### 3.5 Upload Surface Comparison Table (Categories #9 & #10)

| # | Location | Component Used | Style | Drag & Drop? | Accepted Types Shown? | Size Limit Shown? | Progress? | Preview? | Remove / Replace? | Error Display | Success Display |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `client/calorie-tracker` (`MealLoggingSection.tsx:329`) | Custom `<label>` + hidden `<input>` | Dashed dropzone box (`h-72`) | **No** (fake dropzone!) | Yes (`JPG, PNG or WebP`) | Yes (`max 10MB`) | 4 stages (no %) | **BROKEN** before submit! | Replace only (hover-only); **no Remove** | Toast (>10MB) + inline card | Opens review modal |
| 2 | `client/community/page.tsx:134` | Custom `<label>` + hidden `<input>` | Inline `"Attach Image"` text link | **No** | **No** (`image/*` only) | **No** (0 check) | None | Yes (**leaks ObjectURL**) | Remove `×` (**bug: can't re-pick same file**) | Post-submit toast only | Post-submit toast |
| 3 | `communitypage.tsx:403` (Public) | Custom `<label>` + hidden `<input>` | Inline `"Attach Image"` text link | **No** | **No** | **No** (0 check) | None | Yes (**leaks ObjectURL**) | Remove `×` (**bug: can't re-pick same file**) | Post-submit toast only | **None** |
| 4 | `client/profile/page.tsx:555` | `<Input type="file">` | Raw input at bottom of 12-field form | **No** | **No** | **No** (0 check) | None | **No** live preview of new file | Re-pick only; **no Remove**; filename sticks | Post-save toast | Post-save toast |
| 5 | `nutritionist/marketplace-plans/page.tsx:362` | `<Input type="file">` in dashed div | Dashed box + styled native input | **No** (fake dropzone!) | **No** | **No** (toast >5MB only) | None | Yes (**bug: revokes URL still in list**) | Remove btn (**doesn't reset input / doesn't delete server img**) | Toast (>5MB) | Post-submit toast |
| 6 | `nutritionist/patients/page.tsx:732` | Copy-paste duplicate of #5 | Dashed box + styled native input | **No** (fake dropzone!) | **No** | **No** (toast >5MB only) | None | Yes | Same 2 bugs as #5 | Toast (>5MB) | Post-submit toast |
| 7 | `nutritionist/profile/page.tsx:338` | `<Input type="file">` (glass) | Frosted-glass native input (broken contrast!) | **No** | **No** | **No** (0 check) | None | **No** live preview of new file | Re-pick only; **no Remove**; filename sticks | Post-save toast | Post-save toast |
| 8 | `forms/StepSignUp.tsx:220` | `<Input type="file">` (broken quote in className) | Native input inside glass card | **No** | **No** | **No** (10MB hidden until blur!) | None | **No** thumbnail (filename + MB only) | Remove btn + ref reset | Red text (delayed until blur!) | None |
| 9 | `auth/NutritionistRegistrationForm.tsx:346` (Photo) | Hidden `<input>` + hover overlay | 96×96 circle `"PFP"` w/ hover-only `"CHANGE"` | **No** | **No** | **No** (10MB on submit only) | None | Yes (revoked properly) | Replace via hover-only (**broken on touch!**); **no Remove** | `<FieldError>` on submit | None |
| 10 | `auth/NutritionistRegistrationForm.tsx:557` (Cert) | Raw `<input type="file">` (`size-14` CSS bug) | Native input (**blocks PDFs!**) | **No** | **No** (`image/*` blocks PDFs) | **No** (toast >5MB only) | None | **No** preview | Re-pick only; **no Remove** | Toast (>5MB) + submit error | None |
| *11* | `admin/blog/page.tsx:210` (Cover) | `<Input type="text">` | **URL-only text box** (`example.com`) | N/A | N/A | N/A | N/A | **No** preview (never even shown on cards!) | Clear text | None | Post-submit toast |

---

### 3.6 Key User Flows & Step Counts (Category #14)

| Key Flow | Current Steps / Clicks / Page Loads | Primary Friction & Breakpoints | Proposed Shorter / Clearer Flow (Before → After) |
|---|---|---|---|
| **Client Sign Up** | **10 wizard steps** · ~32 clicks/inputs · **3 page loads** (`/register` → `/login` → `/client`) | Single-field steps (Height alone, read-only BMI); silent disabled Next buttons; refresh loses everything; `goalCustom` silently dropped; forced manual re-login after signup. | **4 steps + auto-login:** (1) Goals & Region → (2) Body Metrics + live inline BMI → (3) Diet & Health → (4) Account & Avatar → auto-redirect to `/client`. **(10 steps / 3 loads → 4 steps / 1 load)** |
| **Nutritionist Sign Up** | **1 long 12-field scroll** · ~18 interactions · **1 page load** (never routes to `/register/pending`) | Validation only on submit; hover-only avatar broken on touch; cert blocks PDFs; raw `"language ID"` error; closing success modal drops user on empty form. | **3-step wizard → `/register/pending`:** (1) Account & Avatar → (2) Practice & Languages → (3) Credentials (PDF/Image dropzone) → auto-route to `/register/pending`. **(12-field wall → 3 focused steps with real pending screen)** |
| **Login & Logout** | Login: **3 inputs + 1 click · 2 loads**; Logout: **2 clicks · 2 loads** | Login blocked if Turnstile enabled; disabled button hides inline errors; no Forgot Password; mobile logout race condition; `proxy.ts` drops `?next=`. | Enable Turnstile widget + always-clickable Submit with inline errors + `"Forgot password?"` link + preserve `?next=` in `proxy.ts` + `await` mobile logout. **(Same 3 inputs, zero lockouts/lost destinations)** |
| **Marketplace Purchase** | **3 pages** (`/marketplace` → `/marketplace/[slug]` → `/payment`) · **4–7+ clicks** | Not in top navbar; client-only search; per-keystroke price API spam; dark Stripe card text; post-success `"Continue"` sends buyer back to `/marketplace`! | Add `Marketplace` to top nav + debounced server search + fix Stripe light/dark theme + route post-payment `"Continue"` straight to `/client/meal-plans`. **(4–7+ clicks → 3–4 clicks straight into purchased plan)** |
| **Book Consultation** | **4 pages** (`/consultations` → `/nutritionists` → `/schedule` → `/payment`) · **7+ clicks** | Dead `"View Providers"` btn; modal lacks Book CTA; dead week arrows; `"14:00 PM"`; missing 401 login prompt; post-payment bounces back to scheduler. | Merge directory into `/consultations` + add `"Book Session"` inside profile modal + working week arrows + 401 login banner w/ `?next=` + route success to `/client/consultations`. **(4 pages / 7+ clicks → 2 pages / 4 clicks)** |
| **Subscribe / Cancel Plan** | Upgrade: **2–3 pages · 3+ clicks**; Cancel/Pause: **IMPOSSIBLE** | `/subscription` blocked for logged-out visitors; `/subscription` button deadlocks on error; `"Save 15%"` vs `"Save 20%"`; zero cancel/pause controls for active subscribers. | Make `/subscription` public (prompt login on click with `?next=`), fix deadlock, sync dynamic pricing everywhere, add `"Manage / Cancel Subscription"` in `/client/subscription`. **(Impossible → 2 clicks w/ confirmation)** |
| **Log Meal (AI Photo)** | **6 clicks** + OS picker · **1 page load** (`/client/calorie-tracker`) | `"Upload Meal"` lands on Manual tab; no preview before Analyze; render-abort polling bug; closing modal orphans job; broken mass math; no delete logged meal. | Deep-link `?tab=ai` + instant dropzone preview + fix hook deps + `"Resume Pending Review"` banner + allow editing/deleting today's meals. **(6 clicks w/ traps → 3 clicks: Pick → Analyze → Confirm)** |
| **Daily Meal Plan Tracking** | **2 pages · 7 clicks/day** (`/client/meal-plans` → `/[id]` → 4 checks → Advance) | Dashboard doesn't link directly to active plan; infinite error retry loop; multi-snack deadlock; 400/404 shows celebration; checkboxes only in `localStorage`. | Link directly from Overview card to `/client/meal-plans/[activeId]`, fix loop & multi-snack rendering, add `"Check all & Complete Day"` shortcut + server sync. **(2 pages / 7 clicks → 1 page / 2–5 clicks)** |
| **Nutritionist: Author Patient Plan** | **2 loads · 5–7+ clicks** (Overview → Patients → Profile → Designer) | Blank Goals / false `"Pending Plan"`; clinical notes hidden in `/consultations`; allergies/biometrics hidden inside Designer; Back button exits `/patients`; no unsaved warning. | Dedicated `/nutritionist/patients/[id]` tabs (Overview / Progress / Notes / Meal Plan) with sticky clinical summary drawer during plan editing. **(Fragmented 2-section hunt → unified patient workspace)** |
| **Admin: Moderate / Approve / Manage** | **3 clicks** (Approvals / Moderation / Plans); **Edit Plan: IMPOSSIBLE** | 1-click unconfirmed deletes/bans/archives; dead `Edit` buttons; stale modal bugs overwrite Blog posts and break Unban; no detail URLs or pagination. | Reusable `<AdminConfirmDialog>` + reset modal state on close + wire or remove `Edit` + fix stale `selectedUser` + add pagination. **(Same 3 clicks, zero accidental data loss/corruption)** |

---

## 4. Findings by Category (1 to 15)

---

### Category 1: Redundancy

**[RED-01] Duplicate pages doing the same job with drifting features** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** `/community` (`src/components/communitypage.tsx`, 718L) vs `/client/community` (`src/app/(main)/(dashboards)/client/community/page.tsx`, 260L); `/subscription` (`src/components/subscription/subscription.tsx`, 412L) vs `/client/subscription` (`src/app/(main)/(dashboards)/client/subscription/page.tsx`, 444L); `/consultations` (`src/components/consultations.tsx`) vs `/client/consultations` (`src/app/(main)/(dashboards)/client/consultations/page.tsx`)
- **What's wrong (plain language):** Three core features exist twice — once on the public site and again inside the client dashboard — and the two copies disagree with each other. For example, `/subscription` advertises `"Save 15%"` using live server pricing, while `/client/subscription` advertises `"Save 20%"` using stale static prices. Similarly, `/client/community` lets you create and delete your own posts (showing like counts and moderation notices) while `/community` lets you do the exact same thing with a different delete popup, comments, and no moderation notice.
- **Technical/design term:** Route duplication & feature drift (violation of single-source-of-truth Information Architecture).
- **Why it matters to users:** Seeing contradictory discounts (`15%` vs `20%`) destroys purchasing trust, and bouncing between two versions of Community or Consultations confuses users about which one is "real."
- **Recommended fix:** Keep one canonical component per domain: unify Community behind tabs (`Global Feed` / `My Posts`), make `/subscription` the public pricing page while `/client/subscription` handles *managing/cancelling* an active plan (calling the same `fetchSubscriptionPricing()` helper), and embed consultation booking directly inside the client flow.
- **Evidence:** `src/components/subscription/subscription.tsx:48,274` vs `src/app/(main)/(dashboards)/client/subscription/page.tsx:93-94,346`; `src/components/communitypage.tsx:255-286` vs `src/app/(main)/(dashboards)/client/community/page.tsx:67-104`.

**[RED-02] Duplicate footers and 14× copy-pasted public page wrappers** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `src/components/layout/footer.tsx` (175L, imported on 14 public pages) vs `src/components/layout/footer2.tsx` (216L, imported only on `src/app/(main)/page.tsx:10`); 14 route files under `src/app/(main)/**/page.tsx`, `src/app/about/page.tsx`, `src/app/privacypolicy/page.tsx`
- **What's wrong (plain language):** The site maintains two 95%-identical footer files (`footer.tsx` and `footer2.tsx`), so bugs like dead social links and broken `/tos` links were duplicated in both. In addition, there is no shared public layout file, so `<HeroHeader />` and `<FooterSection />` are manually pasted into 14 separate pages (even wrapping them inside extra `<main>` tags).
- **Technical/design term:** Component duplication & missing nested App Router layout (`layout.tsx`).
- **Why it matters to users:** Fixes made to one footer or header don't propagate to the rest of the site, causing visual and link drift across public pages.
- **Recommended fix:** Delete `footer2.tsx`, keep one clean non-sticky `FooterSection`, move `/about` and `/privacypolicy` into a `(public)` route group, and render `<HeroHeader />` and `<FooterSection />` once in `(public)/layout.tsx`.
- **Evidence:** `src/components/layout/footer.tsx:7-175` vs `src/components/layout/footer2.tsx:14-216`; `src/app/about/page.tsx:1-13`, `src/app/privacypolicy/page.tsx:1-13`.

**[RED-03] Duplicate UI primitives and overlapping/unused frontend libraries** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `frontend/package.json` (dependencies); `src/components/ui/GenericDropdown.tsx` vs `src/components/ui/select.tsx`; `src/components/dashboard/shared/Sidebar.tsx` (636L) vs `src/components/ui/sidebar.tsx` (681L); `@headlessui/react` (`navbar.tsx`, `NutritionistProfileModal.tsx`) vs `radix-ui` (20 files); `@heroicons/react` (`navbar.tsx` only) vs `lucide-react` (86 files) vs `@tabler/icons-react` (0 files); `src/components/dashboard/client/CalorieStats.tsx` & `ProgressChart.tsx` vs inline duplicates in `client/page.tsx`
- **What's wrong (plain language):** The codebase installs three icon libraries, three UI widget libraries, and three animation libraries, plus five unused packages (`@tabler/icons-react`, `@tailwindplus/elements`, `vaul`, `@tanstack/react-table`, `@dnd-kit/*`, `react-hook-form`). Even inside the app's own `ui/` folder, there are two sidebars, two dropdowns, and five different ways modals are built.
- **Technical/design term:** Dependency bloat & component-library fragmentation.
- **Why it matters to users:** Larger JavaScript bundles slow down page loads, while competing widget libraries produce visibly different icons, focus behaviors, and animations from page to page.
- **Recommended fix:** Standardize exclusively on `radix-ui` (via shadcn) + `lucide-react`. Migrate `navbar.tsx` and `NutritionistProfileModal.tsx` off `@headlessui/react` and `@heroicons/react`, delete `GenericDropdown.tsx`, trim `ui/sidebar.tsx`, and uninstall unused npm packages.
- **Evidence:** `frontend/package.json:14-56`; `src/components/layout/navbar.tsx:10,21-40` (mixes `lucide-react` `Store` with 10 Heroicons + HeadlessUI).

**[RED-04] ~3,068 lines of unused dead components and 24 unused public assets (~12.8 MB)** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** 10 components with 0 imports (`src/components/ai/prompt-input.tsx` [1,455L], `attachments.tsx` [540L], `model-selector.tsx` [306L], `reasoning.tsx` [208L], `testimonials.tsx` [162L], `conversation.tsx` [136L], `features.tsx` [98L], `sources.tsx` [75L], `hero-section.tsx` [61L], `animations/FadeIn.tsx` [27L]); 24 unused files in `frontend/public/` (`Expert-call2.jpg` [7.88 MB], `hero-bg.jpg` [1.88 MB], `marketplace.png` [1.47 MB — broken case ref], `final-frame.jpeg` [494 KB], `bg-1.jpg`–`bg-10.jpg`, `screen.jpg`, `chevron-down-outline.svg`, `pf1.jpg`, `pf3.jpg`, plus Next.js starter `next.svg`, `vercel.svg`, `file.svg`, `globe.svg`, `window.svg`); plus orphan redirect route `/dashboard` (`src/app/(main)/dashboard/page.tsx`) with 0 internal links.
- **What's wrong (plain language):** Over 3,000 lines of abandoned template components (including fake joke testimonials and `picsum.photos` demo code) and ~12.8 MB of unused images sit in the repository and public deployment folder.
- **Technical/design term:** Dead code & orphaned static assets.
- **Why it matters to users:** Unused assets bloat Docker/standalone deployments and mislead developers into editing or copying broken/joke code (`testimonials.tsx`, `hero-section.tsx`).
- **Recommended fix:** Audit and delete all 10 unreferenced components and 24 unreferenced `public/` files (after fixing the `.PNG` case mismatch in `content.tsx:64`).
- **Evidence:** Automated import/asset scan across all 190 `frontend/src` files and `frontend/public/`.

**[RED-05] Repeated information and duplicate buttons on the same screen** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** `client/page.tsx:257,271,278,320,335,411,483,604`; `client/calorie-tracker/history/page.tsx:348-385,388,431,493-517`; `client/invoices/page.tsx:291,327,340,370,380,403,411`; `client/profile/page.tsx:295-335` vs `398-552`; `client/subscription/page.tsx:226-255` vs `277-303`; `admin/page.tsx:67,92,100,114,127,134`; `CalorieDailySummary.tsx:90` vs `110`
- **What's wrong (plain language):** Several screens show the exact same numbers or links two or three times right next to each other. On the Client Overview, today's calorie intake appears **3 times** (in the donut chart, in the "Calories Today" stat card, and in the weekly bar chart), and two hero buttons side by side (`"Log New Meal"` and `"Upload Meal"`) both link to the exact same URL (`/client/calorie-tracker`). On Calorie History, all 4 daily totals appear at the top and are repeated identically at the bottom; when no meals are logged, the page shows a "No meals logged" card *and* 4 empty meal cards *and* a `0 kcal` footer. In the Invoice detail modal, the paid amount appears 3 times. On Admin Overview, `/admin/approvals`, `/admin/plans`, and `/admin/inquiries` each appear 3 times simultaneously (Sidebar + StatCard + Quick Actions).
- **Technical/design term:** Visual & informational redundancy (low signal-to-noise ratio).
- **Why it matters to users:** Repeating the same stat or button adds clutter without adding clarity, making users wonder if `"Log New Meal"` and `"Upload Meal"` do different things (they don't!).
- **Recommended fix:** Show each metric once in its best visual context: merge `Macros Today` and `Calories Today` on `/client`, differentiate Hero CTA URLs (`?tab=ai` vs `?tab=manual`), drop the duplicate footer summary on History, hide empty meal cards when a day has 0 meals, and show each invoice amount once in a clean breakdown.
- **Evidence:** `client/page.tsx:257` & `271` (both `href="/client/calorie-tracker"`); `invoices/page.tsx:327,403,411` (`total_paid` ×3).

**[RED-06] Duplicated page titles across every dashboard screen** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `src/components/dashboard/shared/DashboardHeader.tsx:146-148` + all 27 Admin, Client, and Nutritionist dashboard pages
- **What's wrong (plain language):** The top dashboard header displays the current section title (e.g., `"Meal Plans"`, `"User Management"`, `"Settings"`), and then 40 pixels directly below it, every single page displays another big heading saying the exact same thing (or a slightly mismatched version like `"Overview"` above `"Admin Overview"`, `"Patient list"` above `"Active Consultations"`, or `"Subscriptions"` above `"Subscription Configuration"`).
- **Technical/design term:** Redundant page-header chrome & inconsistent page-title hierarchy.
- **Why it matters to users:** Wastes vertical space (especially on laptops and mobile) and makes the dashboard feel uncoordinated when the two titles disagree.
- **Recommended fix:** Use `DashboardHeader` strictly for lightweight context (mobile menu trigger, breadcrumb trail like `Meal Plans / Keto Starter`, notification bell, and user profile menu), and let each page's `<PageHeader>` render the single authoritative `<h1>` title, subtitle, and primary action.
- **Evidence:** `DashboardHeader.tsx:50,59,146-148` vs `admin/page.tsx:58`, `admin/subscriptions/page.tsx:100`, `nutritionist/patients/page.tsx:388`, `SettingsPanel.tsx:52`.

**[RED-07] Large copy-pasted page sections and redundant multi-component fetches** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** Meal Plan Designer (~260L duplicated between `nutritionist/marketplace-plans/page.tsx:281-551` and `nutritionist/patients/page.tsx:665-944`); 4× Meal Cards (~205L duplicated in `client/meal-plans/[id]/page.tsx:378-581`); 3× Admin Plan Tables (~220L duplicated in `admin/plans/page.tsx:213-430`); duplicate Consultation Zoom modals (`nutritionist/consultations/page.tsx:215-340` vs `nutritionist/schedule/page.tsx:677-765`); duplicate `getIsSubscriptionActive` & `getTotals` helpers (`calorie-tracker` vs `subscription` / `history`); triple profile fetch on `/nutritionist` (`layout.tsx:67`, `DashboardHeader.tsx:98`, `page.tsx:97`) and unused `nutritionists` fetch in `client/consultations/page.tsx:50-53`.
- **What's wrong (plain language):** Huge chunks of UI were copy-pasted instead of turned into reusable components, causing bug fixes in one copy to be missed in the other (for example, `admin/plans` has an empty state on tabs 2 and 3, but forgot it on tab 1; `nutritionist/consultations` and `schedule` handle consultation status differently).
- **Technical/design term:** DRY violation & redundant data fetching.
- **Why it matters to users:** Users encounter subtle behavioral contradictions between nearly identical screens, and dashboards make unnecessary duplicate API requests on every load.
- **Recommended fix:** Extract `<MealPlanBuilder>`, `<MealPlanMealCard>`, `<AdminPlansTable>`, and `<ConsultationDetailDialog>`, share profile context via a React provider inside each dashboard layout, and remove unused fetches.
- **Evidence:** Line-by-line comparison of `marketplace-plans/page.tsx:281-551` & `patients/page.tsx:665-944`; `client/consultations/page.tsx:33,50-53` (`nutritionists` state never read in JSX).

---

### Category 2: Placeholders

**[PLC-01] Production mock-data leaks and deceptive "demo mode" error fallbacks** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where:** `src/lib/nutritionist/service.ts:223-237` (affects all 17 functions in `service.ts` + `mocks.ts`); `src/app/(main)/(dashboards)/nutritionist/earnings/page.tsx:73-104,516`; `src/app/(main)/(dashboards)/client/consultations/page.tsx:70-95`; `src/components/dashboard/shared/SettingsPanel.tsx:151-167`; `src/app/(main)/(dashboards)/client/support/page.tsx:41-44`; `src/app/(main)/(dashboards)/nutritionist/support/page.tsx:26-29`
- **What's wrong (plain language):** When a real server request fails (for example, a 400/500 error or expired session), large parts of the app **pretend everything succeeded using fake data** instead of showing an error. In `nutritionist/service.ts:235-237`, `hasNetworkError(error)` literally returns `error instanceof Error` — which is **true for every single Axios HTTP error**, causing all 17 nutritionist endpoints to silently display fake people (`"Dr. Souki"`, `"Alex Johnson"`), fake earnings (`$8,202.50`), or green "Saved!" toasts when saves actually failed! Worse, both Support pages catch server errors, display a green toast saying *"Support ticket saved in demo mode. Our team will still see it locally"*, and **erase everything the user typed**. Payout History on `/nutritionist/earnings` always shows hardcoded fake payouts (`mockPayouts`), and `/client/consultations` shows a fake `"Dr. Sarah Smith"` Zoom call on error.
- **Technical/design term:** Production mock leakage & deceptive error masking (anti-pattern violating feedback honesty).
- **Why it matters to users:** Completely destroys user trust, hides real failures, loses support messages, and can even lock out an approved nutritionist (`layout.tsx:75-77` sees `mockProfile` without `approval_status` and slams up the `"Account Pending Verification"` wall!).
- **Recommended fix:** Remove all `mocks.ts` fallbacks from `nutritionist/service.ts`, delete `mockPayouts` in `earnings/page.tsx` (connect to real endpoint or show an honest empty/coming-soon state), remove `"Dr. Sarah Smith"` in `client/consultations`, remove fake notifications in `SettingsPanel`, and replace `"demo mode"` catches in both Support pages with honest `toast.error(...)` while **keeping the user's form text intact**.
- **Evidence:** `src/lib/nutritionist/service.ts:235-237` (`function hasNetworkError(error: unknown): boolean { return error instanceof Error; }`); `client/support/page.tsx:42`; `nutritionist/support/page.tsx:27`; `earnings/page.tsx:73-104,516`.

**[PLC-02] Dead buttons, fake forms, and `href="#"` links across 12 files** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where (26 dead controls across 12 files):**
  - `admin/plans/page.tsx:328-331,409-412` — 2× `"Edit"` buttons (no `onClick`)
  - `components/services.tsx:497-522,668-670` — 2× fake `"View Plan →"` cards + dead `"View Program →"` button
  - `components/consultations.tsx:294-300` — dead `"View Providers"` button
  - `components/subscription/subscription.tsx:239-245` — dead `"Start Free"` button
  - `components/scheduleconsultation.tsx:386-388,425-427` — dead `<ChevronLeft>` / `<ChevronRight>` date-picker arrows
  - `components/About.tsx:109-117,228-231` — dead `"Read the Manifesto"` button + fake accordion `<Plus>` rows
  - `components/PrivacyPolicy.tsx:353-388` — 3× `cursor-pointer` cards (`Access`, `Correction`, `Deletion`) with no handler
  - `components/blogpage.tsx:140-169,240-242` — 3× `href="#"` resource links + dead `"Subscribe to Newsletter"` + dead `"Load More Articles"`
  - `components/SingleBlogPostPageComponent.tsx:149-184` — 3× `href="#"` social links + 3× `href="#"` fake related posts
  - `components/newsletter.tsx:11-27` — fake newsletter form (`setTimeout` simulates API call and shows `"Subscribed!"`)
  - `components/layout/footer.tsx:111,136,145,158` & `footer2.tsx:152,177,186,199` — 2× dead newsletter forms (`e.preventDefault()`) + 6× `href="#"` social links
  - `nutritionist/support/page.tsx:87,92` — 2× `href="#"` (`FAQ & Knowledge Base`, `Platform Docs`)
  - `client/page.tsx:456` — `"Browse Marketplace"` rendered as non-clickable `<p>`; `content.tsx:355` — expert cards styled `cursor-pointer` with no click handler
- **What's wrong (plain language):** Over two dozen buttons, links, arrows, and newsletter boxes across the public site and dashboards look completely interactive — some even animate on hover or say `"Subscribed!"` — but do absolutely nothing when clicked.
- **Technical/design term:** Non-functional UI stubs / dead affordances.
- **Why it matters to users:** Clicking a button and getting zero response immediately signals an unfinished or broken site; fake `"Subscribed!"` messages break user trust.
- **Recommended fix:** Either wire every control to its real route/API (e.g., connect date arrows to week pagination, wire `"Start Free"` to `/register`, link Support docs to `/faq`), or remove unimplemented controls until backend support exists.
- **Evidence:** Exact lines listed above; `newsletter.tsx:17-26` (`// Simulate API call`); `footer.tsx:111` (`onSubmit={(e) => e.preventDefault()}`).

**[PLC-03] Broken/placeholder imagery, stub loading comment, and permanently empty widgets** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `SingleBlogPostPageComponent.tsx:13-30,119`; `blogpage.tsx:207,213`; `content.tsx:64`; `admin/moderation/page.tsx:147-148`; `admin/page.tsx:155-198` (`lib/admin/service.ts:97`); `admin/subscriptions/page.tsx:174-188`; `client/meal-plans/page.tsx:98,157`; `client/community/page.tsx:185`
- **What's wrong (plain language):** Several screens ship broken image URLs or unfinished placeholders:
  - Every single blog post uses a mangled fallback URL (`https://images.unsplash.com/photo-1640777/pexels-photo-1640777.jpeg`) that 404s, plus 3 hardcoded `https://placehold.co/100x100` related-post boxes, and ignores real article thumbnails and categories (`"Article"` hardcoded).
  - `content.tsx:64` references `/branding/marketplace.PNG` (uppercase) while the actual file is `marketplace.png` — a guaranteed **404 broken image on Linux/Docker servers**.
  - `admin/moderation/page.tsx:148` literally renders `<Table>{/* Skeleton logic stays same... */}</Table>` while loading — an empty table with a developer comment instead of skeletons!
  - Admin Overview's `"Recent Activity"` card is permanently empty because `lib/admin/service.ts:97` hardcodes `recent_activity: []`.
  - `admin/subscriptions/page.tsx:174-188` shows a warning saying prices are *"saved in your local browser state"* even though lines 26/60/77 actually write to the live production database!
  - `client/meal-plans/page.tsx:98,157` ignores `userPlan.plan_cover` and hardcodes `"Updated: Today"`.
- **Technical/design term:** Broken asset links, placeholder stubs, and stale documentation copy.
- **Why it matters to users:** Broken images and `placehold.co` boxes scream "unfinished demo," and the false "local browser state" notice could trick an admin into carelessly changing live production prices.
- **Recommended fix:** Fix `marketplace.png` casing, render real blog images/categories/related posts, replace the stub comment in `admin/moderation` with real `<Skeleton>` rows, hide `Recent Activity` until the backend returns data, and correct the `admin/subscriptions` notice to warn that edits immediately change live pricing.
- **Evidence:** `SingleBlogPostPageComponent.tsx:13-29`; `admin/moderation/page.tsx:148`; `lib/admin/service.ts:97`; `content.tsx:64`.

**[PLC-04] Joke names, fabricated stats, and academic/template text visible in UI** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `src/components/content.tsx:89-112` (`"Dr. Luke Atme"` + 3 hardcoded experts); `src/components/testimonials.tsx:38-150` (unused file with `"Michael Jackson / Marketing heehee Manager"`, `"Snoop dog / Pharmacist and Entrepreneur"`, `"Chris Bumsted"`); `src/components/About.tsx:238` (`"Developed within Workshop L3 – Computer Science at NTIC"`); `src/components/services.tsx:252-275` (fake `"Dr. Sarah Jenkins"`); `src/components/ai/aidetection.tsx:413-436,561-563` (fake `"MEMORY: 12.4 GB"`, `"NEURAL LINK: ACTIVE"`, static `70%/45%/30%` macro bars); `src/components/NutritionistProfileModal.tsx:207` (`profile.consultation_count || "50+"`); `src/components/communitypage.tsx:664` (`"Created Jan 2021"`); `src/components/consultations.tsx:63` (`alt="Consultation Placeholder"`); `src/components/PlanMarketplace.tsx:398` (`alt="Fresh healthy salad spread placeholder"`)
- **What's wrong (plain language):** Placeholder/joke copy and made-up numbers are visible to real visitors: the landing page displays `"Dr. Luke Atme"` ("Look at me") as a certified nutritionist; opening a brand-new nutritionist with 0 consultations fabricates `"50+"` completed consultations; the hero HUD displays fake sci-fi telemetry (`"MEMORY: 12.4 GB"`) and shows a 30% fat bar on a 0g-fat tomato slice; the About page prints a university workshop note; and image alt text literally says `"Placeholder"`.
- **Technical/design term:** Unsanitized fixture data & deceptive/fabricated social proof.
- **Why it matters to users:** In a healthcare/nutrition product, fake credentials (`"Dr. Luke Atme"`), fabricated `"50+"` consultation counts, and joke data undermine clinical credibility immediately.
- **Recommended fix:** Fetch real verified nutritionists for the landing page (or remove the hardcoded array), display exact `consultation_count` (or hide the stat if `0`), compute real macro percentages in `aidetection.tsx`, remove `testimonials.tsx`, replace `"Placeholder"` alt strings with descriptive alt text, and update the About page footer copy.
- **Evidence:** `content.tsx:91`; `NutritionistProfileModal.tsx:207`; `aidetection.tsx:423-424,561-563`; `testimonials.tsx:52-55`.

**[PLC-05] Three conflicting brand names and `example.com` fallbacks** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `"svmb."` in `public/branding/logo.svg`, `logo2.svg`, `aidetection.tsx:321`, `calltoaction.tsx:36`, `footer.tsx:132`, `footer2.tsx:173`, `PrivacyPolicy.tsx:75,116,424` (`privacy@svmb-app.com`), `Sidebar.tsx:46` (`svmb_sidebar_pinned`); `"Dieton"` in `app/layout.tsx:21`, `payment.tsx:186`, `lib/auth.ts:12`; `"NutriPlatform"` in `auth/login.tsx:296` (`"NutriPlatform account"`), `client/support/page.tsx:154` & `nutritionist/support/page.tsx:105` (`support@nutriplatform.com`), `pdfReceipt.ts:250,280` (`"SVMB NutriPlatform"`, `support@nutriplatform.local`); `example.com` fallbacks in `DashboardHeader.tsx:76-77`, `lib/profile.ts:27`, `admin/blog/page.tsx:214`, `StepSignUp.tsx:177`.
- **What's wrong (plain language):** On the mobile Login screen (Screenshot #6), the logo literally says **`svmb.`**, the headline 10 pixels below it says **`NutriPlatform account`**, and the browser tab says **`Dieton`**. Meanwhile invoices show **`SVMB NutriPlatform`** and **`support@nutriplatform.local`**! And before user profile data finishes loading, `DashboardHeader` defaults to `admin@example.com` / `user@example.com`.
- **Technical/design term:** Brand identity fragmentation & placeholder fallback strings.
- **Why it matters to users:** Three different company names on a login/payment flow looks suspicious and triggers phishing anxiety.
- **Recommended fix:** Centralize `BRAND_NAME`, `SUPPORT_EMAIL`, and `PRIVACY_EMAIL` in `src/lib/constants.ts`, pick one single brand name matching the SVG logo, and replace `example.com` initial fallbacks with empty strings/skeletons.
- **Evidence:** Screenshot #6 (`/login`: `svmb.` logo above `"NutriPlatform account"`); `layout.tsx:21`; `pdfReceipt.ts:250,280`; `DashboardHeader.tsx:76-77`.

**[PLC-06] Zero per-page `<title>` / metadata across all 47 routes & starter boilerplate SVGs** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** All 47 `page.tsx` files (`meta=False` on 47/47); `app/layout.tsx:20-24`; `public/next.svg`, `public/vercel.svg`, `public/file.svg`, `public/globe.svg`, `public/window.svg`
- **What's wrong (plain language):** Every single page in the application displays the exact same browser tab title (`"Dieton"`) and generic description, whether the user is on the Marketplace, a blog post, Checkout, or Admin User Management. Five default Next.js starter SVG icons were also left in `public/`.
- **Technical/design term:** Missing page-level document metadata (`title.template` / `generateMetadata`) & framework boilerplate residue.
- **Why it matters to users:** Users with multiple tabs open cannot tell pages apart, browser history is a wall of identical `"Dieton"` entries, screen readers don't announce route changes cleanly, and SEO/social sharing previews are identical for every link.
- **Recommended fix:** Configure `title: { default: "<Brand>", template: "%s | <Brand>" }` in `app/layout.tsx`, add `metadata` / `generateMetadata` to every route (especially public blog/marketplace detail pages), and delete the 5 default Next.js SVGs.
- **Evidence:** Automated scan: `meta=False` on 47/47 `page.tsx` files; `app/layout.tsx:20-24`.

**[PLC-07] Directive typo (`"use clint"`), misnamed exports, and leftover `console.*` debug logs** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `src/app/privacypolicy/page.tsx:1` (`"use clint";`); `src/app/(main)/faq/page.tsx:5` (`PrivacyPolicyPage`); `src/app/register/page.tsx:3` (`LoginPage`); `src/app/(main)/(dashboards)/client/consultations/page.tsx:44,56,57` (`console.log` printing full API payloads); plus 50+ `console.error`/`console.warn` calls across production UI files.
- **What's wrong (plain language):** The Privacy Policy route has a spelling mistake on line 1 (`"use clint";` instead of `"use client";`, silently treating it as a Server Component instead), two route files have wrong copy-pasted component names, and Client Consultations logs raw API responses directly to the browser console.
- **Technical/design term:** Directive typo & production debug logging.
- **Why it matters to users:** Typos in React directives can silently break client interactivity or hydration if hooks are added; logging full consultation/nutritionist API payloads leaks user data into shared-device browser consoles.
- **Recommended fix:** Remove the broken `"use clint";` line (since `privacypolicy/page.tsx` renders client components as a Server Component cleanly), rename misnamed exports, and strip all `console.log` statements.
- **Evidence:** `src/app/privacypolicy/page.tsx:1`; `client/consultations/page.tsx:44,56,57`.

---

### Category 3: Bad Flow in Sites (Site-Level Navigation & Structure)

**[NAV-01] Broken internal links leading directly to 404 pages** · Severity: Critical · Confidence: Confirmed · Effort: S
- **Where:** `src/app/not-found.tsx:25` (`href="/contact"` → 404); `src/components/layout/footer.tsx:17,23` & `footer2.tsx:24,30` (`href="/support"` → 404, `href="/tos"` → 404); `src/components/layout/navbar.tsx:527` (`href={`/${profileIdentity.role}`}` → `/high_admin` → 404 for logged-in admins on mobile!)
- **What's wrong (plain language):** Four visible navigation links point to URLs that do not exist: clicking `"Contact support"` on the 404 error page leads to *another* 404; clicking `"Support"` or `"Terms of Service"` in the footer of every public page leads to a 404; and a logged-in Admin opening the mobile navbar and tapping `"Dashboard"` is sent to `/high_admin` (404) instead of `/admin`.
- **Technical/design term:** Broken internal routes / dead-end error recovery.
- **Why it matters to users:** Traps lost users in a 404 loop and breaks legal/support trust links and mobile admin navigation.
- **Recommended fix:** Fix `navbar.tsx:527` to map `high_admin` → `/admin` (matching `UserProfileDropdown.tsx:90`); create public `/tos` and `/contact` (or `/support`) routes, or point `not-found.tsx` and footers to valid existing routes (`/faq` + `mailto:`).
- **Evidence:** `src/app/not-found.tsx:25`; `footer.tsx:17,23`; `navbar.tsx:527` vs `lib/profile.ts:25` (`role: "high_admin"`).

**[NAV-02] Rejected and pending nutritionists trapped in an unrecoverable dead-end gate** · Severity: Critical · Confidence: Confirmed · Effort: S
- **Where:** `src/app/(main)/(dashboards)/nutritionist/layout.tsx:55-94,105-150`
- **What's wrong (plain language):** If a nutritionist's application is rejected, `nutritionist/layout.tsx:143-145` displays a message telling them to *"reach out to support with updated credentials or certification documents."* However, the approval wall wraps the **entire** `/nutritionist/*` layout — including `/nutritionist/support`, `/nutritionist/profile`, and `/nutritionist/settings` — while keeping the sidebar visible and clickable! Clicking `"Support"` in the sidebar simply reloads the exact same blocked wall with zero contact links, zero re-upload button, and zero escape other than logging out. Worse, any 500 error triggers `mockProfile` (`service.ts:326`), which lacks `approval_status`, locking out *approved* nutritionists behind `"Account Pending Verification"`.
- **Technical/design term:** Layout-level auth/status gate trap (missing allowlisted recovery routes).
- **Why it matters to users:** Completely blocks rejected applicants from doing the exact recovery step the UI instructs them to perform, and falsely locks out approved practitioners during transient server blips.
- **Recommended fix:** Allowlist `/nutritionist/support`, `/nutritionist/profile`, and `/nutritionist/settings` past the approval gate; add direct `"Contact Support"` & `"Re-upload Credentials"` CTAs inside the rejected card; and render a dedicated retryable error state when profile fetch fails instead of falling back to `pending`.
- **Evidence:** `nutritionist/layout.tsx:101,110-147`.

**[NAV-03] Unauthenticated redirects and scrolling silently lose user intent and hide Login** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `src/proxy.ts:71-73,118-119`; `src/components/layout/navbar.tsx:382-413`; `src/components/faqs.tsx:118`; `src/components/auth/Registration-Flow.tsx:409`
- **What's wrong (plain language):** Four navigation behaviors strip away where the user was trying to go:
  1. `proxy.ts:72` redirects logged-out users to bare `/login` **without `?next=...`**, even though `lib/auth.ts` already has `buildLoginRedirectUrl()` and `sanitizeNextPath()`!
  2. `proxy.ts:118` blocks logged-out visitors from `/subscription` — so clicking `"Subscriptions"` in the public top navbar or `"Get Yearly Pro"` on the landing page immediately kicks visitors to `/login` before they can even see plan details, and drops their destination after login.
  3. On every public page, scrolling down just 51 pixels makes the `"Login"` button in the desktop navbar **disappear completely** (`navbar.tsx:382-413`, replaced by only `"Get Started"` → `/register`)!
  4. On the public landing page FAQ, `"Contact support"` links to `/client/support` (`faqs.tsx:118`), kicking guests to `/login` and redirecting nutritionists to `/nutritionist`.
- **Technical/design term:** Deep-link loss on auth redirect & navigation affordance disappearance.
- **Why it matters to users:** Returning users who scroll down a page cannot find Login; prospective buyers cannot view pricing without creating an account first; and deep links never resume after login.
- **Recommended fix:** Append `?next=${encodeURIComponent(pathname + search)}` in `proxy.ts:72`; make `/subscription` public (prompt login only on checkout click); always keep a visible `"Login"` link in the scrolled navbar; forward `next` on `Registration-Flow.tsx:409`; and link public FAQ support to a public contact/FAQ route.
- **Evidence:** `src/proxy.ts:71-73,118`; `navbar.tsx:382-413` & Screenshot #4 (scrolled header has only `"Get Started"`); `faqs.tsx:118`.

**[NAV-04] Jarring visual & structural cliff between marketing site and app dashboards** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `src/components/theme-provider.tsx:17`; `src/components/dashboard/shared/Sidebar.tsx:459`; `client/consultations/page.tsx:118,146`; `client/community/page.tsx:117`
- **What's wrong (plain language):** The landing page (`/`) forces dark-teal `"special"` mode (`#002027`), while every other page reverts to the user's system theme (usually bright white `#f9fafb`), causing a harsh full-screen flash on every transition from `/` to `/services`, `/login`, or `/client`. Inside the dashboards, clicking the top-left brand logo (`Sidebar.tsx:459`) does **not** return to the user's dashboard home — it ejects them back into the 13,435px dark-teal marketing landing page! Similarly, booking a consultation or viewing the global community ejects logged-in clients out of the dashboard sidebar shell onto marketing pages with no "Back to Dashboard" breadcrumb.
- **Technical/design term:** Broken marketing-to-app boundary & jarring context/theme switching.
- **Why it matters to users:** Users lose their bearings (feeling like they left the app or were logged out) and experience jarring dark-to-bright visual flashes.
- **Recommended fix:** Make the sidebar logo link to `/${rolePath}` (with a subtle `"View public site"` link in the user menu if needed), respect user theme preference consistently across the whole site (or use a unified palette), and provide an in-dashboard way back (or embedded booking/community tabs) whenever logged-in users visit shared pages.
- **Evidence:** `theme-provider.tsx:17` (`forcedTheme={isLanding ? "special" : undefined}`); `Sidebar.tsx:459` (`href="/"`).

**[NAV-05] Missing active-page highlighting, buried core routes, and zero dashboard breadcrumbs** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** `src/components/layout/navbar.tsx:237-245,355-363` (0 `usePathname()` calls); `client/layout.tsx:14-56` & `nutritionist/layout.tsx:11-52` (Profile omitted from sidebar); `DashboardHeader.tsx:135-159`; `admin/*`, `client/*`, `nutritionist/*`
- **What's wrong (plain language):** In the public top navbar, none of the links highlight to show which page you're on, and two of the platform's main revenue features — **Plan Marketplace** (`/marketplace`) and **Consultations** (`/consultations`) — aren't even direct top-level links (you have to open `Services`, scroll to `/services#...`, and click a secondary button!). Inside the dashboards, Profile is missing from the sidebar (hidden inside the top-right avatar menu), and nested routes (`/client/calorie-tracker/history`, `/client/meal-plans/[id]`) have no breadcrumbs in the header.
- **Technical/design term:** Weak wayfinding & shallow navigation scent.
- **Why it matters to users:** Visitors struggle to discover core offerings like Marketplace and Consultations, and dashboard users lose orientation on sub-pages.
- **Recommended fix:** Use `usePathname()` to style active links (`aria-current="page"`) in `navbar.tsx`, promote `Marketplace` and `Consultations` to direct top-level nav links, add `Profile` to Client/Nutritionist sidebars (or unify Profile & Settings), and render structured breadcrumbs in `DashboardHeader`.
- **Evidence:** `navbar.tsx:42-74` (`Services` dropdown links to `/services#plan-marketplace`, not `/marketplace`); `client/layout.tsx:14-56`.

**[NAV-06] Post-payment, error, and onboarding dead ends** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `src/components/payment.tsx:629-634,658-664`; `src/app/(main)/consultations/schedule/page.tsx:13-21`; `src/components/scheduleconsultation.tsx:237-243`; `src/app/register/pending/page.tsx:43-48`; `src/app/(main)/(dashboards)/admin/page.tsx:88-94`; `src/app/(main)/(dashboards)/client/meal-plans/page.tsx:86`
- **What's wrong (plain language):** Several flows drop users at dead ends or send them backward:
  - After paying successfully on `/payment`, clicking `"Continue"` routes buyers **back to the storefront/scheduler** (`backHref`) instead of `/client/meal-plans`, `/client/consultations`, or `/client/subscription`! Even the `"Return to Dashboard"` button on `underpaid/review` links to `backHref` instead of `/client`.
  - Visiting `/consultations/schedule` without `?id=` displays plain text *"Please select a nutritionist from the directory first"* with **no button or link** to `/consultations/nutritionists`.
  - On `/register/pending`, clicking `"Sign in"` takes a pending nutritionist to `/login`, which immediately bounces them back to `/register/pending` (`login.tsx:150`).
  - On `/admin`, the `"Active Nutritionists"` card links to `/admin/approvals` (pending queue) instead of `/admin/users?role=nutritionist`.
  - On `/client/meal-plans`, the empty state `"Browse Meal Plans"` button links to `/consultations` instead of `/marketplace`!
- **Technical/design term:** Broken post-completion routing & dead-end error screens.
- **Why it matters to users:** Users who just paid money expect to land directly on what they bought; error screens without next-step links force manual URL editing or abandonment.
- **Recommended fix:** Map `payment.tsx` success CTAs by `item_type` (`MEAL_PLAN` → `/client/meal-plans`, `CONSULTATION` → `/client/consultations`, `SUBSCRIPTION` → `/client/subscription`); add a `"Browse Nutritionists"` CTA on `/consultations/schedule` error/empty views; remove the looping `"Sign in"` CTA on `/register/pending`; and fix the `/client/meal-plans` empty CTA to `/marketplace`.
- **Evidence:** `payment.tsx:629-634,658-664`; `consultations/schedule/page.tsx:13-21`; `client/meal-plans/page.tsx:86`.

**[NAV-07] Missing `scroll-margin-top` on anchor targets & trailing-slash hash mismatch** · Severity: Low · Confidence: Confirmed · Effort: S
- **Where:** `src/components/services.tsx:125,234,350,487,578`; `src/components/layout/footer.tsx:9-12` & `footer2.tsx:16-19` (`/services/#...`) vs `navbar.tsx:46,52,58,64` (`/services#...`)
- **What's wrong (plain language):** Jumping to `#ai-calorie-estimation` or `#online-consultation` on `/services` scrolls the section heading right underneath the fixed top navigation bar because none of the sections define `scroll-mt-24`. Footers also include a trailing slash (`/services/#...`) while the navbar omits it.
- **Technical/design term:** Sticky-header anchor occlusion (missing `scroll-margin-top`).
- **Why it matters to users:** Arriving at an anchored section cuts off its heading behind the floating header.
- **Recommended fix:** Add `scroll-mt-24` (or global `section[id] { scroll-margin-top: 6rem; }`) and remove trailing slashes before `#` in footer links.
- **Evidence:** `services.tsx:125,234,350,487,578` (no `scroll-mt-*`); `footer.tsx:9-12`.

---

### Category 4: Pages with Too Much Information Density

**[DEN-01] `nutritionist/patients/page.tsx` (1,116 lines) packs 4 complete screens into one client component** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** `src/app/(main)/(dashboards)/nutritionist/patients/page.tsx` (1,116L: List `378-510`, Profile `512-663`, Meal Plan Designer `665-944`, Progress `946-1103`)
- **What's wrong (plain language):** Four entirely separate workflows — patient directory, patient health profile, full multi-day meal plan authoring studio, and calorie progress charts — are stuffed into one 1,116-line page swapped by React state. Worse, while drafting a patient's meal plan, **their allergies, medical conditions, BMI, and calorie targets disappear completely**, and clicking browser Back kicks the nutritionist out of `/patients` altogether!
- **Technical/design term:** Monolithic multi-view state machine (missing route-based progressive disclosure).
- **Why it matters to users:** Writing a dietary plan without seeing the patient's medical conditions/allergies is a clinical safety hazard, and losing edits on Back/refresh wastes huge effort.
- **Recommended fix — Concrete Split Proposal:** Split `nutritionist/patients/page.tsx` into:
  - **A. `/nutritionist/patients` (`page.tsx`)**: Searchable/filterable patient directory table linking to individual patient routes.
  - **B. `/nutritionist/patients/[clientId]` (`page.tsx`)**: Persistent patient summary header (biometrics + allergy banner) with URL-synced tabs: `Overview` (health history & goals), `Progress` (CalorieStats + ProgressChart), `Notes` (moved/unified from `/consultations`), and `Meal Plan` (summary + edit button).
  - **C. `/nutritionist/patients/[clientId]/plan` (`page.tsx`)**: Shared `<MealPlanBuilder />` beside a collapsible sticky **Clinical Reference Drawer** showing allergies, conditions, and macro targets while authoring.
- **Evidence:** `nutritionist/patients/page.tsx:81-1116`.

**[DEN-02] Overloaded Checkout (`payment.tsx`, 1,077L) and Storefront (`PlanMarketplace.tsx`, 736L)** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `src/components/payment.tsx` (1,077L); `src/components/PlanMarketplace.tsx` (736L)
- **What's wrong (plain language):** `payment.tsx` jams 10 payment status banners, Stripe CardElement form, order summary, post-payment instructions, and developer-jargon trust badges into one massive screen. `PlanMarketplace.tsx` stacks a giant hero, a 5-control filter bar (wrapping awkwardly across a 5-column grid), a paginated regular catalog, a separate seasonal catalog (which scrapes every backend page in a loop!), and a 3-card trust footer.
- **Technical/design term:** Cognitive overload & monolithic page architecture.
- **Why it matters to users:** Cluttered checkout pages reduce payment conversion; cluttered storefronts slow scanning and hide sorting/filtering controls.
- **Recommended fix — Concrete Split Proposals:**
  - Split `payment.tsx` into **A. `PaymentStatusBanner`** (dedicated status/error states), **B. `StripeCardForm`** (clean payment-only left column, isolated inside `<Elements>`), and **C. `OrderSummaryColumn`** (concise right column without dev-jargon trust strip).
  - Split `PlanMarketplace.tsx` into **A. `MarketplaceToolbar`** (debounced server search + category pill filter `All | Regular | Seasonal` + sort + collapsible price drawer) and **B. `PlanCatalogGrid`** (single unified grid instead of two stacked catalogs), removing the redundant bottom trust grid.
- **Evidence:** `payment.tsx:1-1077` (trust strip `:1032-1060`); `PlanMarketplace.tsx:331-379,477-590`.

**[DEN-03] Overloaded Nutritionist & Admin workspace pages mixing calendars, tables, and huge modals** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** `nutritionist/schedule/page.tsx` (768L); `nutritionist/earnings/page.tsx` (738L); `nutritionist/marketplace-plans/page.tsx` (558L); `admin/plans/page.tsx` (630L); `admin/users/page.tsx` (541L); `admin/blog/page.tsx` (263L with `min-h-[400px]` modal editor)
- **What's wrong (plain language):** These core management screens pile full calendars, settings forms, multi-tab tables, and 200-line multi-section detail/editor modals onto single pages. For instance, `admin/users/page.tsx` packs 3 info cards, account details, 4 client biometric cards, health history, and nutritionist credentials into one modal; `admin/blog/page.tsx` forces long-form Markdown article writing inside a cramped modal popup.
- **Technical/design term:** Modal overuse & missing sub-routes / detail drawers.
- **Why it matters to users:** Long forms inside modals feel claustrophobic, clip on laptops/mobile, and cannot be bookmarked or navigated with Back.
- **Recommended fix — Concrete Split Proposals:**
  - Split `nutritionist/schedule` into **A. `WeeklyScheduleView`** (calendar tab) and **B. `AvailabilityAndHolidaysSettings`** (availability tab) sharing one `<ConsultationDetailDrawer>`.
  - Split `nutritionist/marketplace-plans` into **A. `/nutritionist/marketplace-plans`** (table) and **B. `/nutritionist/marketplace-plans/new` & `/[id]/edit`** (dedicated builder routes reusing `<MealPlanBuilder>`).
  - Split `admin/plans` into **A. `<AdminPlansTable>`** (with tab badge counts & row dropdown menu) and **B. `/admin/plans/[id]`** (or tabbed `<PlanReviewDrawer>`).
  - Split `admin/users` into **A. `<UsersTable>`** (with Role + Status filters + pagination) and **B. `<UserDetailDrawer>`** (tabbed `Account | Clinical Profile`).
  - Split `admin/blog` into **A. `/admin/blog`** (article list) and **B. `/admin/blog/new` & `/[id]/edit`** (full-page Markdown editor with live preview).
- **Evidence:** `schedule/page.tsx:1-768`; `earnings/page.tsx:543-735`; `admin/plans/page.tsx:213-627`; `admin/users/page.tsx:256-517`; `admin/blog/page.tsx:238`.

**[DEN-04] Overloaded Client Dashboard pages lacking progressive disclosure** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** `client/page.tsx` (617L); `client/profile/page.tsx` (590L); `client/calorie-tracker/page.tsx` (578L) + `MealLoggingSection.tsx` (494L, 34 props); `client/meal-plans/[id]/page.tsx` (604L); `client/invoices/page.tsx` (464L)
- **What's wrong (plain language):** `client/profile` mixes a read-only summary, personal biometrics, medical history, daily calorie/macro targets (a separate API!), and avatar upload in one long scroll. `client/page.tsx` crowds a missing-target alert, a huge hero with 4 buttons, a macro donut, a consultation card, 3 stat cards, and a 7-day chart onto one view. `MealLoggingSection.tsx` accepts **34 props** to render 6 different states.
- **Technical/design term:** Flat form overload & god-component anti-pattern.
- **Why it matters to users:** First-time users don't know where to focus in 5 seconds, and editing a single daily calorie target requires scrolling past biometrics and medical history (and risks partial save failures).
- **Recommended fix — Concrete Split Proposals:**
  - Split `client/profile` into **A. Profile Summary Header (with live Avatar Uploader)** + two tabs: **B. Personal & Health Info** (`PATCH /client/profile/`) and **C. Daily Nutrition Targets** (`PATCH /client/progress/targets/`).
  - Split `client/page.tsx` into 3 clean tiers: **A. Compact Greeting + 1 Primary CTA ("Log Meal")**, **B. Unified Daily Nutrition Card** (merging Macros Donut + Calories Today), and **C. Weekly Progress + Active Plan / Next Consultation** row.
  - Split `MealLoggingSection` into `<AIMealUploader>`, `<AIJobStatusCard>`, `<PremiumAiPaywall>`, and `<ManualMealForm>`.
- **Evidence:** `client/profile/page.tsx:236-588`; `MealLoggingSection.tsx:100-142` (34 props); `client/page.tsx:184-617`.

**[DEN-05] Overloaded public/auth pages (`services.tsx`, `communitypage.tsx`, `NutritionistRegistrationForm.tsx`, `SingleMarketPlacePlanComponent.tsx`)** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** `src/components/services.tsx` (741L); `src/components/communitypage.tsx` (718L); `src/components/SingleMarketPlacePlanComponent.tsx` (654L); `src/components/auth/NutritionistRegistrationForm.tsx` (652L)
- **What's wrong (plain language):** `NutritionistRegistrationForm` presents all 12 inputs (photo, username, email, password, country, specialization, price, experience, languages, certificate upload, bio) in one intimidating flat wall. `services.tsx` stacks 7 full-height alternating feature blocks with heavy fake UI mockups.
- **Technical/design term:** Single-page form fatigue & excessive scroll depth.
- **Why it matters to users:** Long ungrouped application forms have high abandonment; bloated marketing pages bury actual calls to action.
- **Recommended fix — Concrete Split Proposals:**
  - Split `NutritionistRegistrationForm` into a **3-step wizard**: **A. Account & Photo**, **B. Clinical Profile & Rate**, **C. Languages & Credential Verification** (then route to `/register/pending`).
  - Split `services.tsx` into **A. Concise Hero + 4-Card Service Overview Grid** linking to deep pages (`/marketplace`, `/consultations`, `/subscription`, `/community`) and remove repetitive fake UI mockups.
- **Evidence:** `NutritionistRegistrationForm.tsx:318-615`; `services.tsx:69-741`.

**[DEN-06] Competing primary CTAs on Admin and Client Overviews** · Severity: Low · Confidence: Confirmed · Effort: S
- **Where:** `admin/page.tsx:66-72,126-132,275`; `client/page.tsx:256-288`
- **What's wrong (plain language):** On `/admin`, both the top Hero button (`"Review Inquiries"`) and the first Quick Actions card (`"Nutritionist Approvals"`) use the full bright primary gradient (`bg-primary bg-btn-primary`) right beside each other. On `/client`, 4 hero action buttons compete directly above the fold.
- **Technical/design term:** Visual hierarchy conflict (multiple primary CTAs).
- **Why it matters to users:** When everything looks like the #1 action, nothing stands out clearly.
- **Recommended fix:** Keep exactly **one** filled primary CTA per dashboard overview (e.g., `"Log Meal"` on Client; `"Review Pending Queue"` on Admin) and style secondary quick links as clean `outline` or `secondary` cards/buttons.
- **Evidence:** `admin/page.tsx:68,275`; `client/page.tsx:256-288`.

---

### Category 5: Main Landing Page — Messy Motion & Sticky Sections

**[LND-01] Extreme scroll-hijacking (13,435px) with chaotic multi-directional pinned stack and blank dark void** · Severity: Critical · Confidence: Confirmed (static void & 13,435px height Confirmed via Screenshots #3–#4; scroll jank Suspected) · Effort: L
- **Where:** `src/app/(main)/page.tsx:25-366`; `src/components/ai/aidetection.tsx:207-294`; `src/components/content.tsx:123-214`; `src/components/landing/HeroGlTransition.tsx:250-328`
- **What's wrong (plain language):** The landing page doesn't scroll normally — it locks the screen in place and forces visitors to scroll **13,435 pixels** on desktop (**13,663 pixels** on mobile — over 16 phone screens!) just to get through 6 short sections. First the Hero pins for ~4,900px, then a second pinned container (`6,300px`) slides sections in from **four different directions** while blurring and morphing their corners: Services panels slide left/right and blur (`16px`), Pricing rises from the bottom while Services shoots up, FAQs slides in from the **left** while Pricing flies right, Call-to-Action slides in from the **right** while FAQs flies left, and Newsletter rises from the bottom. Right between the Hero and Services (verified at `scrollY=5600` in **Screenshot #4**), the entire 1440×900 screen sits as a **completely empty dark teal void**.
- **Technical/design term:** Excessive scroll-jacking / multi-axis ScrollTrigger pinning & empty transition dead zone.
- **Why it matters to users:** Visitors feel like the page is broken or stuck, lose their sense of direction as sections attack from left, right, and bottom, and leave before ever reaching Services or Pricing.
- **Recommended fix:** Remove the 6,300px pinned `stackStageRef` and the 4,900px hero pin entirely. Render Hero, Services, Experts, Pricing, FAQs, CTA, and Footer as a clean, standard vertical scroll flow (under ~4,500px total height) with subtle, optional entrance reveals (`opacity`/`translateY` <= 24px, honoring `prefers-reduced-motion`).
- **Evidence:** `src/app/(main)/page.tsx:88-273`; **Screenshot #3** (`scrollHeight: 13435px`) & **Screenshot #4** (`scrollY=5600` empty dark void).

**[LND-02] Navigation bar completely disappears for ~5,000px of scrolling on the landing page** · Severity: High · Confidence: Confirmed (Screenshot #3) · Effort: S
- **Where:** `src/components/layout/navbar.tsx:85-167,172-284,287-418`
- **What's wrong (plain language):** The landing page renders **two completely separate `<header>` elements** controlled by mismatched GSAP timers. Header A fades out after just **200px** of scrolling (`navbar.tsx:94`), while Header B waits until `end: "+=5200"` (`navbar.tsx:136`) to appear — and even queries two non-existent IDs (`#hero-unified-section`, `#ai-scan-section`) before falling back to `section[id*='hero']`! That leaves **zero navigation bar** visible between `200px` and `5,200px` of scrolling, and Header A also omits `<ThemeToggle />`.
- **Technical/design term:** Desynchronized dual-header ScrollTrigger state machine.
- **Why it matters to users:** Anyone scrolling past the first swipe on the homepage loses all access to Login, Sign Up, Services, Blog, and the mobile menu for 5,000 pixels.
- **Recommended fix:** Replace the dual `<header>` blocks with **one** single `sticky top-0 z-50` header that smoothly transitions its background opacity on scroll (`window.scrollY > 24`) without ever disappearing.
- **Evidence:** `navbar.tsx:94` (`end: "200px top"`) vs `navbar.tsx:136` (`end: "+=5200"`); **Screenshot #3** (both `<header>` elements computed `opacity: 0; visibility: hidden` at `scrollY=600`).

**[LND-03] Global Lenis smooth-scroll hijacking wraps the entire app and ignores reduced motion** · Severity: High · Confidence: Confirmed (code) / Suspected (nested-scroll friction) · Effort: S
- **Where:** `src/components/SmoothScrolling.tsx:13-56`; `src/app/layout.tsx:54-56`; `src/components/layout/ScrollProgressIndicator.tsx:175`; `src/app/(main)/page.tsx:301`
- **What's wrong (plain language):** `SmoothScrolling` wraps the **entire application** in `RootLayout` — not just the landing page — intercepting mouse-wheel scrolling inside every dashboard, modal, table, and dropdown with `allowNestedScroll: false` (`SmoothScrolling.tsx:50`), forcing 19 separate `data-lenis-prevent` hacks across the codebase. It never checks `prefers-reduced-motion: reduce`, and `ScrollProgressIndicator.tsx:175` calls native `window.scrollTo({ behavior: "smooth" })` which fights Lenis's internal scroll loop.
- **Technical/design term:** Global scroll-physics hijacking & conflicting scroll controllers.
- **Why it matters to users:** Causes sluggish/floaty scrolling inside productivity dashboards, risks locking scroll inside modals/dropdowns that forgot `data-lenis-prevent` (like `nutritionist/schedule` modal), and causes motion sickness for users with OS Reduce Motion enabled.
- **Recommended fix:** Remove `<SmoothScrolling>` from `RootLayout` completely (native browser scrolling is faster, accessible, and doesn't break modals or anchor jumps). If kept on `/` only, gate it strictly behind `prefers-reduced-motion: no-preference`.
- **Evidence:** `app/layout.tsx:54-56`; `SmoothScrolling.tsx:42-52` (no `matchMedia` check; `allowNestedScroll: false`).

**[LND-04] WebGL `HeroGlTransition` steals clicks, uses `100vh`, and pops `HeroBleedBridge` layout** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `src/components/landing/HeroGlTransition.tsx:290-296,388-396,578-590`; `src/components/landing/HeroBleedBridge.tsx:45-60`
- **What's wrong (plain language):** Between the Hero and Services, a `position: fixed; z-index: 42; height: 100vh` WebGL2 canvas renders a noise dissolve. When visible, line 295 sets `canvas.style.pointerEvents = "auto"`, **blocking clicks** on anything underneath during the transition window! Meanwhile, `HeroBleedBridge.tsx` initializes lazily (up to 3 seconds via `requestIdleCallback`), and when WebGL finishes loading, line 59 sets `display: "none"` — directly contradicting its own comment on line 45 (*"`visibility` (not display) keeps the net-zero-length overlap layout intact"*) and causing an abrupt layout/visual snap.
- **Technical/design term:** Fixed overlay pointer interception, `100vh` mobile toolbar mismatch, & asynchronous fallback pop.
- **Why it matters to users:** Adds WebGL GPU overhead, steals pointer events mid-scroll, and causes visual jumps if a user starts scrolling within the first 3 seconds.
- **Recommended fix:** Remove `HeroGlTransition` + `HeroBleedBridge` (eliminating `ogl` dependency too) in favor of a simple CSS background transition between sections, or at minimum keep `pointerEvents: "none"` and `height: 100dvh` permanently.
- **Evidence:** `HeroGlTransition.tsx:295,392`; `HeroBleedBridge.tsx:45,59`.

**[LND-05] Hero pins for 4,900px even on mobile/reduced-motion, loads 19 MB video eagerly, and shows watermark + hover-only HUD** · Severity: High · Confidence: Confirmed (Screenshot #3 + code) · Effort: M
- **Where:** `src/components/ai/aidetection.tsx:207-312,413-590`; `public/branding/HeroVideo.mp4` (`19,473,950 bytes`)
- **What's wrong (plain language):** Unlike `HomePage`, `UnifiedHeroSection` (`aidetection.tsx:207`) has **zero** `prefers-reduced-motion` check and **zero** mobile breakpoint check — so mobile users and reduced-motion users are STILL forced to scrub through 4,900 pixels of a pinned **19.0 MB** video (`preload="auto"`, no `poster` image, leaving a blank black screen while downloading!). Worse, the video itself has a visible **`Veo` `"V"` watermark** in the bottom-right corner (caught in **Screenshot #3**), and the interactive food scanner HUD at the end uses `onMouseEnter`/`onMouseLeave` on SVG paths — **completely unusable on touch phones and keyboards** — with `w-[600px]` radar and `gap-10` top status bar overflowing mobile screens.
- **Technical/design term:** Unbounded media payload, non-responsive scroll-pinning, hover-only interaction, & missing video poster.
- **Why it matters to users:** Mobile visitors on cellular connections burn 19 MB just to load the homepage, wait on a black box, get stuck scrubbing 5,000px, and cannot tap the burger HUD at all.
- **Recommended fix:** Replace the 19 MB scroll-scrubbed video with an optimized WebP/AVIF hero image (or compressed `<2 MB` looping video with `poster`, cropped/re-exported without the `Veo` watermark), disable hero pinning on mobile & reduced-motion, and turn the interactive meal breakdown into accessible click/tap buttons with real macro bar widths.
- **Evidence:** `aidetection.tsx:209-216,305-309,478-479,561-563`; **Screenshot #3** (`Veo` `"V"` behind chatbot button).

**[LND-06] Framer Motion `whileInView` inside GSAP-transformed off-screen sections & `h-screen` clipping + sticky `-z-10` footer** · Severity: Medium · Confidence: Suspected (runtime clipping/observer timing varies by viewport height & open accordions) · Effort: M
- **Where:** `src/app/(main)/page.tsx:353`; `src/components/landing-subscription.tsx:27,36-37`; `src/components/faqs.tsx:80,86-88,130-133`; `src/components/newsletter.tsx:32,39-41`; `src/components/layout/footer2.tsx:43-69`
- **What's wrong (plain language):** Inside the pinned `md:h-screen md:overflow-hidden` stack, Pricing plays its entrance animation on initial page load (while hidden 6,000px off-screen!), while FAQs and Newsletter rely on Framer Motion's `whileInView={{ margin: "-100px" }}` inside sections pushed off-screen via GSAP `xPercent: -100` / `yPercent: 100`. On shorter laptop viewports (e.g., 768px tall) or when expanding FAQ answers, `md:h-screen` forces internal scrolling inside a pinned GSAP stage (fighting Lenis `allowNestedScroll: false`!). Finally, `footer2.tsx:69` uses `sticky bottom-0 -z-10` with a separate GSAP `yPercent: -35` scrub.
- **Technical/design term:** Competing animation engines (GSAP + Framer Motion + Lenis) & nested viewport-height clipping.
- **Why it matters to users:** Sections can appear stuck invisible, FAQ answers can clip off the bottom of laptop screens with no scrollbar visible, and the sticky `-z-10` footer can feel detached or jittery.
- **Recommended fix:** Resolved automatically by removing the pinned `h-screen` stack (`[LND-01]`) and replacing `FooterSection2` with a standard in-flow footer (`[RED-02]`).
- **Evidence:** `page.tsx:353`; `faqs.tsx:80,86-88`; `footer2.tsx:43-69`.

**[LND-07] Incomplete landing-page narrative: missing Pricing heading, generic CTA targets, and stacked fake newsletters** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `src/components/landing-subscription.tsx:25-33,89,162,237`; `src/components/newsletter.tsx:30-142` + `src/components/layout/footer2.tsx:143-167`; `src/components/content.tsx:353-373`
- **What's wrong (plain language):** The Pricing section (`#pricing`) has **no `<h2>` section heading** at all — it drops 3 pricing cards onto the screen with zero context, and all 3 buttons (`Start Free`, `Get Yearly Pro`, `Get Monthly Pro`) link to bare `/subscription` without remembering which plan was clicked. At the bottom of the page, a full-screen fake `NewsletterSection` sits directly above `FooterSection2` which displays a **second** fake newsletter box (`"Stay Healthy"`). And the 4 expert cards on Services Panel 3 show a pointer cursor but do nothing on click.
- **Technical/design term:** Broken conversion narrative & redundant conversion zones.
- **Why it matters to users:** Visitors lose clarity on what section they're viewing, waste extra clicks re-selecting their chosen pricing plan, and see duplicate newsletter prompts back to back.
- **Recommended fix:** Add a clear `"Simple, Transparent Pricing"` `<h2>` to `SubscriptionCards`, link `Start Free` → `/register` and Pro buttons → `/subscription?plan=yearly|monthly`, remove one of the two newsletter forms (and connect the remaining one to a real backend endpoint), and link real expert cards to `/consultations/nutritionists`.
- **Evidence:** `landing-subscription.tsx:25-35,89,162,237`; `page.tsx:359-362`.

---

### Category 6: Actions with No Indicators or Confirmation

**[ACT-01] 11 destructive or high-impact actions execute on a single click with ZERO confirmation** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where (11 actions):**
  1. `admin/moderation/page.tsx:96,259` — **Permanent `DELETE` community post**
  2. `admin/plans/page.tsx:172,332,413` — **1-click Archive/"Delete" live/seasonal plan** (right inside table row!)
  3. `admin/plans/page.tsx:156,596` — **Reject plan** (sends hardcoded reason without asking admin!)
  4. `admin/approvals/page.tsx:68,83,320,328` — **Approve / Reject nutritionist**
  5. `admin/users/page.tsx:128,240` — **1-click Ban user** in table row (no self-ban guard!)
  6. `admin/subscriptions/page.tsx:74,163` — **Reset live global pricing** to defaults
  7. `nutritionist/consultations/page.tsx:146,269` — **Cancel patient consultation**
  8. `nutritionist/consultations/page.tsx:146,260` — **Mark consultation Finished** (irreversible)
  9. `nutritionist/marketplace-plans/page.tsx:189,267` — **1-click Delete marketplace plan** (32×32px icon right next to Edit!)
  10. `client/calorie-tracker/page.tsx:413` / `AIMealConfirmationModal.tsx:246` — **Discard AI scan** (irreversibly consumes 30/day quota)
  11. `client/meal-plans/[id]/page.tsx:145,345` — **Mark Day Complete** (irreversible) + `FloatingChatbot.tsx:177` — **Clear Chat**
- **What's wrong (plain language):** Across all three dashboards, clicking a small delete, ban, cancel, archive, or reset button immediately destroys data or cancels real appointments with zero warning dialog. Worse, on `/nutritionist/marketplace-plans`, the unconfirmed Trash button sits flush against the Edit button with zero gap!
- **Technical/design term:** Missing destructive-action confirmation gates (safety & error-prevention heuristic).
- **Why it matters to users:** One accidental tap or mis-click permanently deletes a meal plan, bans a user, cancels a client's appointment, or resets live pricing for the entire platform.
- **Recommended fix:** Wrap every destructive/irreversible action in a reusable Radix `<ConfirmDialog>` that names the exact target (e.g., *"Delete 'Keto Reset Plan'?"*), labels the confirm button specifically (*"Delete plan"*, not *"OK"*), styles it with `variant="destructive"`, and disables buttons while submitting.
- **Evidence:** See Action Inventory Table (Section 3.4) and exact `file:line` citations above.

**[ACT-02] Six critical runtime state & action bugs causing deadlocks, crashes, and silent data corruption** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where:**
  1. `src/components/subscription/subscription.tsx:58-75` — `setCheckoutPlan(planType)` is **never reset** in `catch`/`finally` → any error permanently locks both Pro buttons on `"Starting Checkout..."`.
  2. `src/components/payment.tsx:997-1008` + `310-311` — When `stripePromise` is `null`, `<PaymentFormInner>` renders **outside `<Elements>`** and unconditionally calls `useStripe()`/`useElements()`, crashing React!
  3. `src/app/(main)/(dashboards)/admin/blog/page.tsx:190` — Modal `X` calls `setEditorOpen(false)` without resetting `editingId` → clicking `"New Article"` next **overwrites the previously edited article**!
  4. `src/app/(main)/(dashboards)/nutritionist/marketplace-plans/page.tsx:284` — `"Back to Plans"` doesn't call `resetForm()` → clicking `"Create Public Plan"` next **overwrites the previously edited plan**!
  5. `src/app/(main)/(dashboards)/admin/users/page.tsx:496` — Banning inside the detail modal never updates `selectedUser`, so clicking `"Unban User"` re-sends `is_banned: true` instead of unbanning!
  6. `src/app/(main)/(dashboards)/client/meal-plans/[id]/page.tsx:160-165,183-188` — Any HTTP `400`, `404`, or `status: 'error'` on `advanceMealPlanDay` opens the **"Congratulations!" completion celebration modal**!
  7. `src/components/dashboard/shared/NotificationDropdown.tsx:108` — Clicking any notification item does **nothing** (no mark-as-read, no navigation, no "Mark all read" button), so the unread red dot can never be cleared from the header.
- **What's wrong (plain language):** Clicking normal buttons triggers permanent UI freezes, silent record overwriting (editing Post A then creating Post B destroys Post A!), error screens celebrating plan completion, and dead notification bells.
- **Technical/design term:** Broken state transitions, unguarded hook context, & stale closure/form-reset defects.
- **Why it matters to users:** Direct data corruption, stuck checkouts, and total loss of confidence in the app.
- **Recommended fix:** Add `finally { setCheckoutPlan(null) }`; guard `PaymentFormInner` behind `stripePromise` with a friendly unavailability banner; always call `resetForm()` on modal/builder close; update `selectedUser` on ban toggle; handle 400/404 as errors in `meal-plans/[id]`; and wire `NotificationDropdown` items to mark-as-read + route navigation.
- **Evidence:** Verified directly in `subscription.tsx:58-75`, `meal-plans/[id]/page.tsx:160-188`, `NotificationDropdown.tsx:108`, `admin/blog/page.tsx:190`, `marketplace-plans/page.tsx:284`, `admin/users/page.tsx:496`.

**[ACT-03] Missing loading states and double-submit protection across 14+ mutating actions** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `admin/approvals:320,328`, `admin/blog:160`, `admin/inquiries:162`, `admin/moderation:259,267,274`, `admin/plans:332,413,596,609`, `admin/subscriptions:163`, `admin/users:240,530`; `nutritionist/consultations:260,269`, `nutritionist/marketplace-plans:267`, `nutritionist/schedule:650`; `client/community:239`, `public/communitypage.tsx:277,610-615` (Enter key unguarded!), `MealLoggingSection.tsx:303`; `SettingsPanel.tsx:223,268`
- **What's wrong (plain language):** Even though `<Button>` has a built-in `isLoading` prop (`Button.tsx:49`), **0 out of 17 admin mutations** use it, and over a dozen delete, ban, resolve, cancel, and comment actions neither show a loading spinner nor disable the button while the network request is running. Clicking twice quickly fires duplicate `DELETE`/`POST`/`PATCH` calls.
- **Technical/design term:** Missing in-flight feedback & missing idempotency / double-submit guards.
- **Why it matters to users:** Users think their click didn't register, click again, and trigger duplicate posts, duplicate comments, or error toasts on already-deleted items.
- **Recommended fix:** Track per-row/action `pendingId` state, pass `isLoading` + `disabled` to every submit/delete button (fixing `Button.tsx:71` so `isLoading` shows spinner *beside* children instead of collapsing button width!), and guard `onKeyDown` Enter in `communitypage.tsx:610` with `if (commentingPostId === post.id) return`.
- **Evidence:** `Button.tsx:71`; `admin/inquiries/page.tsx:41-62` (zero submitting state); `communitypage.tsx:610-615`.

**[ACT-04] Inconsistent confirmation patterns, zero undo toasts, and zero unsaved-changes protection** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** Native `window.confirm` (3×: `admin/blog:93`, `nutritionist/patients:361`, `communitypage.tsx:278`); Radix `AlertDialog` (2×: `admin/users:520`, `client/community:239`); 0 undo toasts across all 117 `toast.*` calls; 0 `beforeunload` / dirty-form exit warnings across all 15+ forms (`Registration-Flow`, `NutritionistRegistrationForm`, `client/profile`, `nutritionist/profile`, `marketplace-plans`, `patients` designer, `admin/blog`, `admin/inquiries`, `schedule`, `support`, `AIMealConfirmationModal`).
- **What's wrong (plain language):** Three screens pop up an ugly browser-native `confirm()` alert (`"Are you sure you want to delete this article?"` without naming which article), two screens use a styled modal, and eleven destructive actions show nothing at all. Meanwhile, closing a meal-plan builder or clicking "Back" after spending 10 minutes entering 7 days of meals silently throws away all your work with zero `"Discard unsaved changes?"` prompt.
- **Technical/design term:** Inconsistent confirmation grammar & missing dirty-form navigation guards.
- **Why it matters to users:** Browser `confirm()` looks jarring and breaks design trust; losing 10 minutes of meal-plan data on an accidental click is deeply frustrating.
- **Recommended fix:** Replace all 3 `window.confirm()` calls with a unified `<ConfirmDialog>`, add a reusable `useUnsavedChangesGuard(isDirty)` hook on all long editors/wizards, and consider soft-delete with Sonner's `action: { label: "Undo" }` for reversible items like removing ingredients or holidays.
- **Evidence:** `admin/blog/page.tsx:93`; `nutritionist/patients/page.tsx:361`; `communitypage.tsx:278`; `marketplace-plans/page.tsx:284`; `patients/page.tsx:672`.

**[ACT-05] Silent error swallowing and unrolled-back optimistic updates** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `SettingsPanel.tsx:175-203` (`// Optimistic update even when backend action fails`); `client/community/page.tsx:77-79` (removes post on error with no toast); `useAICalorieTracker.ts:411-438` (swallows cancel/discard errors, still toasts `"discarded"`); `communitypage.tsx:255-275` (creates post with zero success or moderation notice); `admin/approvals/page.tsx:44-45,51-61` (no `catch` on list fetch, silent detail error); `admin/page.tsx:29-31` (stuck on `"Loading statistics..."` forever on error!)
- **What's wrong (plain language):** Several actions pretend they worked even when the server rejected them, never roll back the screen, or stay silent after a user submits content (for example, submitting a post on public `/community` clears the box with zero confirmation, so if it's held for moderation, the user thinks it vanished!).
- **Technical/design term:** Unrolled-back optimistic UI & silent exception swallowing.
- **Why it matters to users:** Users believe notifications are marked read, posts are deleted, or changes are saved — only for everything to snap back on reload.
- **Recommended fix:** Always await server confirmation (or snapshot state and roll back + show `toast.error(getUserFacingErrorMessage(err))` on failure), and always show clear toast confirmation when creating a community post (stating if it is pending moderation).
- **Evidence:** `SettingsPanel.tsx:178-180,194-196`; `client/community/page.tsx:77-79`; `communitypage.tsx:255-275`.

**[ACT-06] Missing essential user management & reversibility actions** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** `client/calorie-tracker` & `history` (no edit or delete for logged meals); `client/consultations` (no cancel or reschedule); `client/subscription` (no cancel, pause, or switch plan — contradicting `/subscription` FAQ `subscription.tsx:86-88`!); `nutritionist/marketplace-plans` & `patients` (can `+ Add Day`, **cannot remove a day!**); `nutritionist/earnings` (no payout request or Stripe Connect onboarding); `SettingsPanel` (no password change or notification preference toggles despite subtitle `"Manage notification preferences"` at `SettingsPanel.tsx:56`).
- **What's wrong (plain language):** Several everyday tasks are one-way streets: if a client accidentally logs a meal twice, they can never delete or fix it; if they subscribe to Pro, there is zero button anywhere to cancel or switch billing cycle despite the FAQ promising easy cancellation; if a nutritionist clicks `+ Add Day` by mistake, they cannot remove that day.
- **Technical/design term:** Incomplete CRUD lifecycle & missing self-service account controls.
- **Why it matters to users:** Being unable to cancel a paid subscription or fix a mistaken meal entry creates severe frustration and legal/trust risk ("dark pattern" perception).
- **Recommended fix:** Add Edit/Delete to logged meals, add Remove Day to meal plan builders, add Cancel/Manage Subscription to `/client/subscription` (Stripe Customer Portal or backend endpoint), and align `SettingsPanel` copy with actual controls (or add real preference toggles & password change).
- **Evidence:** `subscription.tsx:86-88` vs `client/subscription/page.tsx:174-367`; `SettingsPanel.tsx:56`.

---

### Category 7: Bad or Lazy Mobile UI Design

**[MOB-01] Nutritionist Weekly Schedule renders completely blank on mobile (390×844)** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where:** `src/app/(main)/(dashboards)/nutritionist/schedule/page.tsx:343-345,419`
- **What's wrong (plain language):** On phones (`<768px`), the Schedule page displays a header reading `"Current Day Overview"`, but then puts `hidden md:block` on **every single day column** (`line 419`). The result is an empty hour axis beside a blank white void — **zero consultations and zero holidays are visible on mobile!**
- **Technical/design term:** Responsive breakpoint visibility bug (complete content loss on mobile).
- **Why it matters to users:** Nutritionists checking their daily appointments on a phone literally see an empty schedule.
- **Recommended fix (Proper Mobile Pattern):** Render a mobile **Day Switcher** (horizontal 7-day pill strip at top with Today highlighted) above a **vertical agenda card list** of that day's consultations (time, patient name, status badge, one-tap Join Zoom / Details button), reserving the 7-column time-grid for `md:`/`lg:` viewports.
- **Evidence:** `nutritionist/schedule/page.tsx:343-345` (`md:hidden`) + `:419` (`className="h-full border-r border-border/50 relative hidden md:block"`).

**[MOB-02] Sticky sidebars stay pinned on 390px mobile and collide directly over page content** · Severity: Critical · Confidence: Confirmed (Screenshot #5) · Effort: S
- **Where:** `src/components/blogpage.tsx:65` (`md:col-span-3 sticky top-28`); `src/components/SingleBlogPostPageComponent.tsx:142` (`md:col-span-4 sticky top-2`); `src/components/About.tsx:95` (`sticky top-32`); `src/components/scheduleconsultation.tsx:523` (`sticky top-8`, overlaps desktop header too!)
- **What's wrong (plain language):** Because `sticky` was applied without a `md:` prefix, the entire 699px-tall Blog sidebar stays glued to the phone screen while the articles and search bar scroll **right underneath and through it**. As proven in **Screenshot #5**, the `"Search articles, topics..."` input literally stamps itself across the middle of the `"Downloadable Guides"` / `"Upcoming Webinars"` list!
- **Technical/design term:** Unscoped `position: sticky` mobile stacking collision.
- **Why it matters to users:** Renders `/blog` and `/blog/[slug]` visually broken and nearly unusable on every smartphone.
- **Recommended fix (Proper Mobile Pattern):** Scope sticky positioning to desktop (`md:sticky md:top-24`), and replace the bulky mobile blog sidebar with a **horizontal scrollable category pill bar** above the search box + a collapsible `"Resources"` accordion or bottom sheet.
- **Evidence:** `blogpage.tsx:65`; **Screenshot #5** (`/blog` at 390×844, `scrollY=350`, `aside` height `699px` colliding with search input).

**[MOB-03] Guaranteed horizontal overflow and clipped controls at 390px across 7 screens** · Severity: High · Confidence: Confirmed (Screenshot #7 + code) · Effort: M
- **Where:**
  - `admin/plans/page.tsx:207` — `<TabsList className="grid grid-cols-3 w-[480px]">` (hardcoded **480px** width!)
  - `admin/users/page.tsx:156-178,481-514` — non-wrapping `w-40` + `w-80` + `gap-4` = **496px** filter toolbar & 3-button non-wrapping modal footer
  - `AIMealConfirmationModal.tsx:244` — 3-button non-wrapping footer overflows `<500px`
  - `nutritionist/patients/page.tsx:911-938` — 3-button footer (`min-w-[120px]` + Cancel + `min-w-[160px]` ≈ 379px) overflows 310px card width
  - `SettingsPanel.tsx:60-93` — `flex w-fit` 3-tab bar overflows 320–375px screens
  - `FloatingChatbot.tsx:156,261` — `w-[350px]` + `right-6` sits off-center (`left: 16px`, overflows 320–360px phones) and **horizontally clips `"How to track my mac|"`** suggestion pill in half (**Screenshot #7**)
  - `content.tsx:350` — `flex overflow-x-auto justify-center` with 4×280px cards pushes Card #1 off the unreachable left edge!
- **What's wrong (plain language):** Multiple toolbars, tab bars, and modal footers hardcode desktop pixel widths (`w-[480px]`, `w-80`) or forget `flex-wrap`, physically breaking out of 390px phone screens or cutting off buttons and text.
- **Technical/design term:** Viewport overflow & flexbox `justify-center` scroll clipping.
- **Why it matters to users:** Buttons get pushed off-screen or cut in half on phones, forcing awkward sideways scrolling or making actions untappable.
- **Recommended fix (Proper Mobile Pattern):** Replace fixed pixel widths with `w-full sm:w-[480px]`, stack modal footers vertically on mobile (`flex-col-reverse sm:flex-row`), use full-width **bottom sheet** (`inset-x-3 bottom-3 w-auto`) for `FloatingChatbot` on mobile with `flex-wrap` suggestions, and use `justify-start lg:justify-center` on `content.tsx:350`.
- **Evidence:** **Screenshot #7** (`chatRect: left 16, right 366`, clipped suggestion pill); exact lines cited above.

**[MOB-04] Multi-column desktop tables squeezed onto mobile with invisible scrollbars and missing search** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** All 9 dashboard data tables (`admin/approvals`, `admin/users`, `admin/moderation`, `admin/plans`, `client/invoices`, `client/calorie-tracker/history:436`, `nutritionist/consultations`, `nutritionist/patients`, `nutritionist/marketplace-plans`, `nutritionist/earnings`) + `src/app/globals.css:318-320` (`*::-webkit-scrollbar { display: none; }`)
- **What's wrong (plain language):** Every single data table uses a desktop `<table>` with 4–7 `whitespace-nowrap` columns (`patients:413` forces `w-[300px]` on column 1 alone!), pushing action buttons (`View`, `Ban`, `Delete`) completely off the right edge of a phone screen. Worse, `globals.css:318-320` globally hides all WebKit scrollbars, so mobile users receive **zero visual hint** that tables scroll sideways! On `calorie-tracker/history:436`, the table isn't even wrapped in `overflow-x-auto` and hides Protein/Carbs/Fat on `<640px`. On `marketplace-plans:216`, the search input has `hidden sm:block`, **vanishing completely on phones**.
- **Technical/design term:** Unresponsive table overflow & hidden scroll affordance.
- **Why it matters to users:** Phone users cannot find table actions, cannot view meal macros in History, and cannot search their marketplace plans at all.
- **Recommended fix (Proper Mobile Pattern):** Remove global `*::-webkit-scrollbar { display: none; }`; render **stacked mobile cards** (`md:hidden`) for every table row (title + status pill top, key metadata middle, full-width action buttons bottom), unhide mobile search on `marketplace-plans`, and show compact `P / C / F` pills inside mobile History rows.
- **Evidence:** `globals.css:318-320`; `ui/table.tsx:11,73,86`; `marketplace-plans/page.tsx:216`; `calorie-tracker/history/page.tsx:436-477`.

**[MOB-05] Hover-only interactions and undersized touch targets (<44×44px)** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** Hover-only interactions: `aidetection.tsx:478-479` (SVG food HUD), `NutritionistRegistrationForm.tsx:371` (`"CHANGE"` photo button `opacity-0 group-hover:opacity-100`), `MealLoggingSection.tsx:342` (`"Change Image"` `opacity-0 hover:opacity-100`), `nutritionist/patients:569` (disabled reason in `title` attribute only); Tiny touch targets (30+ controls at 16–32px): bare 16px `<Checkbox>` in `meal-plans/[id]:385-540`, 24px `X` close buttons (`admin/approvals:171`, `admin/moderation:217`, `admin/plans:442`, `client/community:137`, `AIMealConfirmationModal:70`, `client/subscription:377`), 24px `+ Ingredient` & 28px trash (`marketplace-plans:485,488`, `patients:855,858` — crushing ingredient input to ~80px wide!), 32px flush Edit/Delete buttons (`marketplace-plans:264-269`), 32px `Button size="sm"` table buttons everywhere.
- **What's wrong (plain language):** Several controls only reveal themselves when a mouse hovers over them (impossible on a phone!), and dozens of tap targets — especially modal close buttons, checkboxes, and meal-builder ingredient rows — are tiny 16–32px squares packed tightly together.
- **Technical/design term:** Hover-gated affordances & WCAG 2.5.8 / Apple HIG / Material touch-target violations (<44×44px).
- **Why it matters to users:** Touch users literally cannot change their registration photo or inspect the hero food breakdown, and frequently mis-tap adjacent tiny Delete/Edit buttons.
- **Recommended fix (Proper Mobile Pattern):** Make photo `"Change"` / `"Remove"` buttons permanently visible below the avatar; turn hero HUD hotspots into tap-toggleable buttons; enforce minimum `h-11 min-w-11` (44×44px) hit areas on all mobile buttons/close icons; wrap checkboxes in full-row `<label>` tap zones; and stack Meal Plan ingredient fields into 2 clean rows on `<640px`.
- **Evidence:** `NutritionistRegistrationForm.tsx:371`; `marketplace-plans/page.tsx:264-269,480-490`; `meal-plans/[id]/page.tsx:385-540`.

**[MOB-06] Form inputs trigger iOS zoom (<16px) and lack mobile keyboard / camera hints** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `text-sm` (14px) inputs/textareas on mobile: `calorie-tracker/history:328`, `client/community:132`, `client/profile:469`, `client/support:96`, `ReviewModal:129`, `schedule:547,560` (`text-xs` 12px!); 0 `inputMode` / `autoComplete` attributes across all public, auth, client, and nutritionist forms; missing `capture="environment"` on `MealLoggingSection.tsx:362`; `next.config.ts:77` (`Permissions-Policy: camera=(), microphone=(), geolocation=()`).
- **What's wrong (plain language):** Text fields styled with `text-sm` (14px) or `text-xs` (12px) cause iOS Safari to awkwardly zoom into the page whenever tapped. Numeric fields (age, weight, price, grams) don't specify `inputMode="decimal"`/`"numeric"`, email/password fields omit `autoComplete` (breaking password managers & autofill), and the meal-photo scanner doesn't offer direct camera capture (while the site's HTTP header blocks camera access!).
- **Technical/design term:** iOS Safari auto-zoom (<16px font-size) & missing virtual-keyboard / autofill ergonomics.
- **Why it matters to users:** Typing on a phone feels clunky, triggers disorienting viewport zooming, and adds friction to snapping a meal photo.
- **Recommended fix:** Enforce `text-base md:text-sm` (16px on mobile) on all inputs/textareas/selects; add proper `autoComplete` (`email`, `current-password`, `new-password`, `given-name`, `family-name`, `cc-name`) and `inputMode` (`numeric`/`decimal`); add camera option on meal photo upload and update `Permissions-Policy` to `camera=(self)` if live camera capture is desired.
- **Evidence:** `client/profile/page.tsx:469`; `nutritionist/schedule/page.tsx:547`; `next.config.ts:77`.

**[MOB-07] Clipped short-viewport modals, `100vh` mobile jumps, hidden mobile TOCs, and top-heavy mobile navigation** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** Clipped modals without `max-h-[90dvh] overflow-y-auto`: `client/subscription/page.tsx:370`, `ReviewModal.tsx:69`, `nutritionist/schedule/page.tsx:678`, `login.tsx:260` (`h-[600px] overflow-hidden`); **33 instances** of `h-screen`/`min-h-screen`/`100vh` (`HeroGlTransition:392`, `aidetection:301`, `page.tsx:342,353`, `admin/client/nutritionist` layouts, etc.); hidden mobile TOCs (`FaqPage.tsx:259`, `PrivacyPolicy.tsx:86`); top-left mobile hamburger only (`DashboardHeader.tsx:139`).
- **What's wrong (plain language):** Several modals and the `/login` card use fixed heights or `overflow-hidden` without scrolling, clipping submit buttons on small phones or landscape screens. Thirty-three elements use `100vh` instead of modern dynamic viewport height (`100dvh`), causing content to jump when mobile browser address bars collapse. Long FAQ and Privacy pages hide their table of contents entirely on mobile, and dashboard users have to reach the top-left corner of their phone screen for every single navigation switch.
- **Technical/design term:** Mobile viewport-unit (`100vh`) shift, unscrollable modal clipping, & poor thumb-zone ergonomics.
- **Why it matters to users:** Users on small phones can't scroll to reach modal buttons, and everyday client tasks (Overview, Tracker, Meal Plans, Consultations) require stretching to the top corner instead of comfortable thumb reach.
- **Recommended fix (Proper Mobile Pattern):** Replace `100vh`/`h-screen`/`min-h-screen` with `100dvh`/`min-h-dvh`; add `max-h-[90dvh] overflow-y-auto` (or mobile **bottom sheets**) to all modals; add a collapsible `"Jump to section"` dropdown on mobile FAQ/Privacy; and add a **4-item bottom tab bar** on mobile Client & Nutritionist dashboards (with `pb-[env(safe-area-inset-bottom)]` for iPhone home indicator).
- **Evidence:** **Screenshot #6** (`/login` mobile); automated `vh-units` scan (33 hits); `client/subscription/page.tsx:370`; `FaqPage.tsx:259`.

---

### Category 8: Inconsistent Dashboard Design

**[DSH-01] No shared dashboard page template — 7 container widths and 5 competing header patterns** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `DashboardHeader.tsx:136` (`max-w-[1240px]`) vs 27 dashboard pages across `admin/`, `client/`, `nutritionist/`
- **What's wrong (plain language):** Every dashboard screen was built from scratch without a shared layout wrapper. Container widths jump wildly as you click through the sidebar: `max-w-[1240px]` on Overview pages, `max-w-7xl` (1280px, wider than the top header!) on 8 pages, `max-w-6xl` with double horizontal padding on `client/consultations`, `max-w-4xl` on 9 pages, **left-aligned** (`mx-auto` missing!) on `nutritionist/schedule` (`max-w-[1400px]`) and `nutritionist/profile` (`max-w-4xl`), and **full-bleed edge-to-edge** with no max-width on `nutritionist/consultations`, `patients`, and `marketplace-plans`. Even headings break: 4 Nutritionist pages (`consultations`, `patients`, `marketplace-plans`, `schedule`) have **no `<h1>` at all** (`consultations` doesn't even have a page title!), while others swing from `text-3xl` to `text-4xl font-extrabold` to `text-[52px]`.
- **Technical/design term:** Missing canonical page-shell template & layout grid drift.
- **Why it matters to users:** Clicking from page to page feels like jumping between different apps as margins, titles, and alignment shift unpredictably.
- **Recommended fix:** Enforce one single `max-w-[1240px] mx-auto` wrapper inside the dashboard layouts (`admin/layout.tsx`, `client/layout.tsx`, `nutritionist/layout.tsx`) and create one `<DashboardPageHeader title description action breadcrumb />` used on all 27 pages.
- **Evidence:** `nutritionist/schedule/page.tsx:290` (`max-w-[1400px]` no `mx-auto`); `nutritionist/profile/page.tsx:142` (`max-w-4xl` no `mx-auto`); `client/consultations/page.tsx:103` (double `px-4`); `nutritionist/consultations/page.tsx:168` (no heading).

**[DSH-02] Split visual language between Overview dashboards, sub-pages, and Profile forms** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** Overview pages (`admin/page.tsx`, `client/page.tsx`, `nutritionist/page.tsx`) vs all sub-pages (`admin/*`, `client/*`, `nutritionist/*`) vs Profile pages (`client/profile/page.tsx`, `nutritionist/profile/page.tsx`)
- **What's wrong (plain language):** The three Overview pages look like a bespoke glossy consumer app (`rounded-[28px]`/`rounded-[32px]`/`rounded-[44px]` Bento cards, `text-[52px]` hero headings, `shadow-xs`, custom pill badges), the sub-pages look like default shadcn SaaS tables (`rounded-xl` cards, `text-3xl`, `shadow-sm`), and both Profile pages suddenly switch to giant floating frosted-glass inputs (`bg-card/40 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.05)] py-4 px-6 rounded-2xl`) found nowhere else in the dashboards!
- **Technical/design term:** Multi-generation UI drift (inconsistent component surface language).
- **Why it matters to users:** The product looks patched together by different developers at different times rather than one cohesive system.
- **Recommended fix:** Standardize all dashboard cards on one radius (`rounded-2xl` = 16px), one border (`border border-border`), one elevation (`shadow-xs`), and one standard `<Input>` surface across Overview, sub-pages, and Profile forms.
- **Evidence:** `client/page.tsx:186,214` (`rounded-[28px]`, `rounded-[44px]`) vs `client/invoices/page.tsx:228` (`Card` `rounded-xl`) vs `client/profile/page.tsx:365` (`backdrop-blur-md rounded-2xl shadow-[0_8px_32px_...]`).

**[DSH-03] Fragmented loading, empty, error, chart, and table patterns across dashboards** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** All 27 dashboard pages (9 tables, 3 charts)
- **What's wrong (plain language):** Every dashboard handles states and data widgets differently:
  - **5 loading patterns:** full-screen spinner (`client/page`), plain text `"Loading statistics..."` (`admin/page`, `nutritionist/earnings`, `consultations`, `profile`, `marketplace-plans`), `<Skeleton>` rows (`admin/approvals`, `users`, `plans`, `client/invoices`, `meal-plans/[id]`), broken comment `<Table>{/* Skeleton logic... */}</Table>` (`admin/moderation`), and zero loading indicator (`admin/blog`, `admin/inquiries`, `patients` biometrics flashing `0 kg` / `0 cm`!).
  - **4 empty-state patterns & 5 missing empty states:** `admin/approvals`, `admin/users`, `admin/plans` Pending tab, `nutritionist/consultations`, and `nutritionist/earnings` render completely blank `<TableBody>`s; `marketplace-plans:252` uses `colSpan={6}` on a 7-column table (leaving a broken gap!).
  - **6 error patterns:** Only 3 pages (`admin/moderation`, `client/invoices`, `client/meal-plans/[id]`) offer a **Retry** button; the rest either silently inject fake mocks, hang on loading text forever (`admin/page.tsx:30`), or flash a transient toast.
  - **3 incompatible chart styles:** Recharts `AreaChart` (`nutritionist/page` — mislabeled `"Earnings This Week"` while summing **all-time** revenue!), Recharts `BarChart` (`nutritionist/earnings` — both Gross & Net bars share identical `var(--primary)` fill!), and custom CSS div bars (`client/page`, `ProgressChart.tsx`).
  - **Zero pagination and zero column sorting** across all 9 dashboard tables (`admin/plans` hardcodes `page_size: 200`; `admin/users` omits `page` completely).
- **Technical/design term:** Missing system-wide state & data-visualization primitives.
- **Why it matters to users:** Users see blank tables without knowing if data failed or is truly empty, can't retry errors without reloading the browser, and can't navigate large user/invoice/plan lists.
- **Recommended fix:** Build shared `<TableSkeleton>`, `<EmptyState>`, `<ErrorState onRetry>`, and `<Pagination>` components; standardize charts on Recharts with distinct semantic series colors; and fix `marketplace-plans:252` `colSpan={7}` and `nutritionist/page` weekly date filtering.
- **Evidence:** `admin/moderation/page.tsx:148`; `nutritionist/marketplace-plans/page.tsx:252`; `nutritionist/earnings/page.tsx:400-414`; `lib/nutritionist/service.ts:274-286`.

**[DSH-04] Same data types formatted differently across dashboards (dates, money, badges, statuses)** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** Dates (7 formats across `client/`, `admin/`, `nutritionist/`); Currency (`$null` in `admin/approvals:248`, unformatted `$${price}`, 3 conflicting commission rates `15%` / `0%` / `20%` in `earnings:346,607` & `pdfReceipt:273`); Badges (6 styles + inverted consultation colors `nutritionist/consultations:38-52` vs `schedule:128,283-286`; green `<Check />` on pending counts `admin/page:103-106`, `nutritionist/page:444-449`)
- **What's wrong (plain language):** Dates jump between `"May 12, 10:00:00"`, `"5/12/2026"`, `"Tuesday, May 12, 2026"`, `"2026-05-12"`, and raw ISO timestamps (`marketplace-plans:261`), and `client/consultations:166` parses dates in UTC so western timezones see the **wrong calendar day**! Status badges contradict each other directly: a `"scheduled"` consultation is neutral gray on `/nutritionist/consultations` and bright green on `/nutritionist/schedule`, while a `"cancelled"` consultation is red on `/consultations` and coerced to **green `"finished"`** on `/schedule`! Pending admin/nutritionist review badges display a green checkmark `<Check />` even when items are awaiting review.
- **Technical/design term:** Data formatting drift & semantic status-encoding conflicts.
- **Why it matters to users:** Seeing a cancelled appointment rendered as green `"finished"` or seeing the previous day's date causes missed appointments and billing confusion.
- **Recommended fix:** Centralize `formatDate()`, `formatTime()`, `formatCurrency()` (`Intl.NumberFormat`), and `<StatusBadge status={...} />` in `src/lib/formatters.ts` and `src/components/ui/StatusBadge.tsx`, and fix `schedule/page.tsx:128` so `cancelled` maps to `cancelled` (red).
- **Evidence:** `client/consultations/page.tsx:166` vs `client/page.tsx:390`; `nutritionist/schedule/page.tsx:128,283-286` vs `nutritionist/consultations/page.tsx:38-52`; `admin/page.tsx:103-106`.

**[DSH-05] Floating DevTools collides directly with `FloatingChatbot` & sidebar/header naming drifts** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `nutritionist/layout.tsx:155` vs `FloatingChatbot.tsx:140`; `nutritionist/layout.tsx:23,28-36`, `DashboardHeader.tsx:47-51`, `nutritionist/patients/page.tsx:388`, `marketplace-plans/page.tsx:212`
- **What's wrong (plain language):** When `NEXT_PUBLIC_ENABLE_NUTRITIONIST_APPROVAL_DEVTOOLS` is enabled, `nutritionist/layout.tsx:155` pins a panel at `fixed bottom-6 right-6 z-50` — the **exact same pixel coordinates and z-index** as `FloatingChatbot.tsx:140`, so the chatbot FAB stamps right on top of the DevTools buttons. Meanwhile, sidebar labels and icons don't match headers or pages (`"Patient list"` vs `"Active Consultations"`, `"Meal Plans"` vs `"Marketplace Plans"`, `ClipboardList` vs `MessageSquare`).
- **Technical/design term:** Fixed-layer z-index/coordinate collision & navigation taxonomy drift.
- **Why it matters to users:** Overlapping widgets block clicks; mismatched names between sidebar, header, and page force users to second-guess whether they clicked the right link.
- **Recommended fix:** Move DevTools to `bottom-6 left-6` (and hide `FloatingChatbot` on dashboards where it isn't needed, or dock it cleanly); drive sidebar labels, icons, and header titles from a single route-config array per role.
- **Evidence:** `nutritionist/layout.tsx:155` (`fixed bottom-6 right-6 z-50`) == `FloatingChatbot.tsx:140` (`fixed bottom-6 right-6 z-50`).

---

### Category 9: Inconsistent UI for Uploads

**[UPL-01] Zero shared uploader component — 6 different upload visual styles across 10 surfaces** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** All 10 upload surfaces listed in Section 3.5 (`MealLoggingSection.tsx`, `client/community`, `communitypage.tsx`, `client/profile`, `nutritionist/marketplace-plans`, `nutritionist/patients`, `nutritionist/profile`, `StepSignUp.tsx`, `NutritionistRegistrationForm.tsx` ×2, plus URL-only `admin/blog`)
- **What's wrong (plain language):** Uploading an image looks completely different everywhere you go: a tall dashed dropzone box on Calorie Tracker, a dashed box wrapped around a native browser button on Nutritionist Meal Plans, a plain `"Attach Image"` text link on Community, a raw browser file input buried at the bottom of Client Profile, a frosted-glass input with unreadable button text on Nutritionist Profile, a hover-only circle saying `"PFP"` on Nutritionist Sign Up, a broken-CSS raw input for Certificates, and a plain URL box (`https://example.com/image.jpg`) on Admin Blog!
- **Technical/design term:** Missing canonical upload primitive (interaction & visual fragmentation).
- **Why it matters to users:** Users have to re-learn how uploading works on every screen and frequently miss hidden or poorly styled file inputs.
- **Recommended fix:** Build **one** reusable `<FileUploadDropzone variant="card" | "avatar" | "inline" />` component and replace all 10 ad-hoc uploaders with it (including adding real file upload or previewable media picker on Admin Blog).
- **Evidence:** See Upload Comparison Table (Section 3.5).

**[UPL-02] Inconsistent validation limits, previews, and ObjectURL memory leaks across uploads** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `client/profile:555`, `nutritionist/profile:338`, `client/community:40`, `communitypage.tsx:242` (0 size validation); `marketplace-plans:389`, `patients:759`, `NutritionistRegistrationForm:566` (5 MB limit); `calorie-tracker:304`, `StepSignUp:61` (10 MB limit); ObjectURL leaks in `client/community:44` & `communitypage.tsx:246`; premature blob revocation in `marketplace-plans:91,143`
- **What's wrong (plain language):** Size limits change unpredictably (5 MB here, 10 MB there, unlimited on 4 surfaces), validation runs immediately on some screens, only after clicking away (`onBlur`) on Client Sign Up, and only on final form submit on Nutritionist Sign Up. Community uploads create `URL.createObjectURL` previews without ever revoking them (memory leak), while Marketplace Plans revokes a blob URL that is still being displayed in the plans table after editing (breaking the thumbnail!).
- **Technical/design term:** Inconsistent client validation lifecycle & unmanaged `ObjectURL` resource handling.
- **Why it matters to users:** Uploading a 6 MB photo works on Client Profile, fails silently until submit on Nutritionist Sign Up, fails immediately on Plan Cover, and can display a broken thumbnail after saving.
- **Recommended fix:** Centralize file-size, MIME validation, and `URL.revokeObjectURL` cleanup inside the single shared `<FileUploadDropzone />` hook.
- **Evidence:** `client/community/page.tsx:44` & `communitypage.tsx:246` (no `revokeObjectURL`); `marketplace-plans/page.tsx:91,143`; `StepSignUp.tsx:59-79`.

**[UPL-03] Broken remove/re-select behavior and leaked backend jargon on upload controls** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `client/community/page.tsx:48-51`; `communitypage.tsx:250-253`; `nutritionist/marketplace-plans/page.tsx:405,408-423`; `nutritionist/patients/page.tsx:775,778-793`; `client/profile/page.tsx:93`; `nutritionist/profile/page.tsx:117`
- **What's wrong (plain language):** On three uploaders (Client Community, Public Community, and both Nutritionist Plan Builders), clicking `"Remove"` clears React state **without clearing the underlying `<input type="file">` value** — so if the user removes a file and tries to re-select the same file, `onChange` never fires and nothing happens! On Plan Edit, removing an existing cover sends `undefined` instead of a delete flag, so the server image can **never actually be removed**. Worse, both Nutritionist builders show users raw developer helper text: *"sent as the backend `cover_image` multipart field"*.
- **Technical/design term:** Uncontrolled file-input value desync & leaked implementation jargon.
- **Why it matters to users:** Removing and re-picking a file silently breaks, saved cover images cannot be cleared, and non-technical nutritionists see confusing backend terminology.
- **Recommended fix:** Always reset `inputRef.current.value = ""` on clear/save; support explicit `remove_cover_image` flag on edit; replace helper text with plain guidance (*"JPG, PNG, or WebP up to 5 MB. Recommended 16:9 ratio."*).
- **Evidence:** `marketplace-plans/page.tsx:405` & `patients/page.tsx:775` (`"sent as the backend \`cover_image\` multipart field"`).

---

### Category 10: Incomplete Features for Uploads

**[UPF-01] Zero real drag-and-drop across all 9 uploaders — and 3 fake dropzones cause page navigation on drop** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** Dashed dropzone lookalikes with ZERO `onDragOver`/`onDrop` handlers: `MealLoggingSection.tsx:329-367`, `nutritionist/marketplace-plans/page.tsx:362-428`, `nutritionist/patients/page.tsx:732-798`; plus all 6 other file inputs (`client/community`, `communitypage`, `client/profile`, `nutritionist/profile`, `StepSignUp`, `NutritionistRegistrationForm` ×2). *(Note: only the UNUSED 1,455-line `components/ai/prompt-input.tsx:622` implements drag-and-drop!)*
- **What's wrong (plain language):** Three upload boxes literally look like modern drag-and-drop zones (big dashed borders and upload icons), yet **none of them handle drag-and-drop at all**! If a user drags a photo onto the Calorie Tracker or Plan Cover box, the browser's default drop handler triggers — **navigating away from the entire web app to display the raw image file and wiping all unsaved form data!**
- **Technical/design term:** False dropzone affordance & unhandled browser drag-drop navigation.
- **Why it matters to users:** Directly matches the owner's complaint — modern users instinctively drag files into dashed boxes and lose their entire form when the page navigates away.
- **Recommended fix:** Implement full `onDragEnter`/`onDragOver`/`onDragLeave`/`onDrop` with `e.preventDefault()`, clear highlight border on drag-over, and a document-level `dragover`/`drop` safety listener when a form is mounted so accidental misses never navigate away.
- **Evidence:** `MealLoggingSection.tsx:329-367` (zero drag handlers despite `border-2 border-dashed`); `marketplace-plans/page.tsx:364`; `patients/page.tsx:734`.

**[UPF-02] Broken AI meal photo preview before submission and missing live previews on profile avatars** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `client/calorie-tracker/page.tsx:300-311,546` + `MealLoggingSection.tsx:334` + `useAICalorieTracker.ts:325`; `client/profile/page.tsx:261,555`; `nutritionist/profile/page.tsx:157,346`; `StepSignUp.tsx:239`; `NutritionistRegistrationForm.tsx:557`
- **What's wrong (plain language):** When a client picks a meal photo on Calorie Tracker, **nothing visibly changes** — no image preview and no filename appear! That's because `handleAiUpload` only stores `selectedAiFile`, while `aiTracker.previewUrl` isn't created until *after* the user clicks `"Analyze Image"` (at which point the uploader is already hidden by the processing spinner!). Similarly, picking a new avatar on Client Profile or Nutritionist Profile never updates the avatar preview until after clicking Save; picking a client registration photo shows text only; and picking a nutritionist certificate shows no preview at all.
- **Technical/design term:** Missing pre-submission file preview feedback.
- **Why it matters to users:** Users think file selection failed, click the box repeatedly, or accidentally submit the wrong photo (burning AI daily quota or uploading the wrong document).
- **Recommended fix:** Create and display an instant `ObjectURL` thumbnail + filename + formatted byte size immediately on `onChange`/drop (with cleanup on unmount/change) across all image uploaders, and show a PDF icon + filename + size card for PDF certificates.
- **Evidence:** `calorie-tracker/page.tsx:300-311` (sets `selectedAiFile` only; passes `aiPreview={aiTracker.previewUrl}` at `:546` which is `null` until `useAICalorieTracker.ts:325` runs inside `submitPhoto`).

**[UPF-03] Missing upfront rules, MIME validation, PDF certificate support, upload progress, paste, crop, and camera access** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** All 9 file upload surfaces (`next.config.ts:77` `Permissions-Policy: camera=()`; `NutritionistRegistrationForm.tsx:562` `accept="image/*"` blocking PDFs; 8/9 omit accepted types & max size text; 9/9 omit client MIME checks; 9/9 omit upload `%` progress, clipboard paste, avatar crop/resize, and mid-upload cancel/retry)
- **What's wrong (plain language):** Almost every upload surface fails to tell users what file types or sizes are allowed *before* they pick a file. Nutritionist certification upload only accepts `image/*`, rejecting **PDF certificates** (the standard format for medical/dietetic licenses!). None support pasting screenshots from the clipboard, cropping avatars, showing upload progress percentages, retrying a failed photo without re-picking it (`MealLoggingSection:247` wipes the selected file on `"Try Another Photo"`), or capturing via phone camera (blocked by `Permissions-Policy: camera=()`).
- **Technical/design term:** Incomplete modern file-upload feature set.
- **Why it matters to users:** Nutritionists with PDF diplomas are blocked from registering; users waste time uploading rejected files; failed AI uploads force re-browsing the gallery.
- **Recommended fix:** Show explicit format & size constraints before selection; accept `.pdf,image/jpeg,image/png,image/webp` for certificates; validate MIME & empty/0-byte files upfront; preserve the selected file on `"Retry"`; add `onPaste` image support on Calorie Tracker & Community; wire Axios `onUploadProgress` for a real progress bar; and add basic square avatar cropping.
- **Evidence:** `NutritionistRegistrationForm.tsx:562`; `MealLoggingSection.tsx:247`; `next.config.ts:77`.

**[UPF-04] Keyboard and screen-reader barriers on file upload controls** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** `MealLoggingSection.tsx:361` (`className="hidden"`); `client/community/page.tsx:146` (`className="hidden"`); `communitypage.tsx:427` (`className="hidden"`); `NutritionistRegistrationForm.tsx:363` (`className="hidden"`); plus all 9 uploaders lack `aria-describedby` and `aria-live="polite"` status announcements.
- **What's wrong (plain language):** Four upload controls hide their `<input type="file">` with Tailwind's `hidden` (`display: none`), which completely removes them from keyboard Tab navigation and screen readers! Keyboard-only users literally cannot reach or trigger photo uploads on Calorie Tracker, Community, or Nutritionist Sign Up.
- **Technical/design term:** `display: none` keyboard exclusion & missing ARIA upload status regions.
- **Why it matters to users:** Violates WCAG 2.1.1 (Keyboard) and makes core features impossible for keyboard and assistive-technology users.
- **Recommended fix:** Replace `className="hidden"` with `className="sr-only"` plus `focus-within:ring-2 focus-within:ring-ring` on the wrapping dropzone/label, link constraint copy via `aria-describedby`, and announce file selection/errors/completion via an `aria-live="polite"` status region.
- **Evidence:** `MealLoggingSection.tsx:361`; `client/community/page.tsx:146`; `communitypage.tsx:427`; `NutritionistRegistrationForm.tsx:363`.

---

### Category 11: Incoherent, Inconsistent UI Design (Overall)

**[COH-01] Invisible CTA buttons on `/services` in Light & Dark themes + 45 broken/non-existent CSS tokens** · Severity: Critical · Confidence: Confirmed (Screenshot #1) · Effort: S
- **Where:** `src/components/services.tsx:94,182,338,408,567,638,731` (`bg-btn-primary` without `bg-button-primary`); `src/app/globals.css:269,294-296`; non-existent tokens: `text-brand-foreground` (5× `SingleMarketPlacePlanComponent.tsx`), `border-border-subtle` (`navbar.tsx:330`), `border-inner` (`client/meal-plans:137`), `font-headline` (9× `About`, `FaqPage`), `font-syne` (3× `content`, `calltoaction`, `hero-section`), `font-body` (2× `consultations`, `subscription`), `font-display` (`features`), `@keyframes shimmer` (`client/invoices:426`, `nutritionist/earnings:705`), and 22 undefined `sidebar-*` color tokens (`ui/sidebar.tsx`, `Sidebar.tsx`).
- **What's wrong (plain language):** All 7 main CTA buttons on `/services` use `bg-btn-primary`, which only paints a gradient in the `"special"` dark-teal theme (`globals.css:269`). In Light mode (the default for most visitors!) and Dark mode, that gradient variable doesn't exist, leaving the buttons **completely transparent** with invisible white-on-white or black-on-black text — confirmed directly in **Screenshot #1**! Alongside that, 45 class names across the app reference color, border, font, or animation names that do not exist in `globals.css` and silently fail.
- **Technical/design term:** Theme-scoped utility breakage & undefined design-token references.
- **Why it matters to users:** Visitors on `/services` literally cannot see the buttons to start AI tracking, book consultations, or browse the marketplace!
- **Recommended fix:** Replace `bg-btn-primary` on all 7 buttons in `services.tsx` with `<Button>` (or add `bg-button-primary` fallback directly inside `@utility bg-btn-primary`); define `--font-display: var(--font-syne)` in `@theme inline` or replace dead font/color classes with valid canonical tokens.
- **Evidence:** **Screenshot #1** (`"Explore Services"` computed `bgColor: rgba(0,0,0,0)`, `bgImage: none`, `color: rgb(255,255,255)`); `globals.css:269,294-296`.

**[COH-02] Three conflicting themes with broken Light/Dark/Special parity** · Severity: High · Confidence: Confirmed (Screenshots #1, #2, #6) · Effort: M
- **Where:** `theme-provider.tsx:17`; `app/(main)/payment/page.tsx:10` & `consultations/schedule/page.tsx:28` (`className="dark"`); `payment.tsx:53` (`#1e293b` Stripe text); `SettingsPanel.tsx:66,77,87,329`; `theme-toggle.tsx:19,30-32` vs `UserProfileDropdown.tsx:131-135`; `About.tsx` & `PrivacyPolicy.tsx`
- **What's wrong (plain language):** Maintaining **three** themes (`light`, `dark`, `special`) broke parity across the entire site:
  - `/payment` and `/consultations/schedule` hardcode a stale `className="dark"` even though `globals.css:5` triggers dark mode via `[data-theme='dark']`, while Stripe's CardElement hardcodes dark `#1e293b` text — making typed credit-card numbers nearly invisible in dark/special modes!
  - On `SettingsPanel.tsx:64-92`, the **same 3-button tab bar** styles Tab 1 (`Profile`) with `bg-primary` and Tabs 2 & 3 (`Notifications`, `Appearance`) with hardcoded `bg-emerald-600 text-white`!
  - Clicking `ThemeToggle` from default `system` (when OS is Light) hits `else setTheme("light")` (`theme-toggle.tsx:32`), so the **first click does nothing visually**!
  - Pages authored for `special` mode (`/about`, `/privacypolicy`, `/services`) collapse visually in Light mode (**Screenshots #1 & #2**).
- **Technical/design term:** Broken multi-theme parity & inconsistent theme-switcher state machine.
- **Why it matters to users:** The site feels broken and unpredictable whenever someone toggles themes or moves between pages.
- **Recommended fix:** Consolidate from 3 themes down to **2 rock-solid themes (`light` and `dark`**, adopting the signature deep-teal `#002027` / `#0D3239` brand palette as the single Dark theme — or fully audit all 47 routes in all 3 themes), read `resolvedTheme` cleanly in `ThemeToggle`, remove stale `.dark` wrapper classes, and dynamically theme Stripe `CardElement` from computed CSS variables.
- **Evidence:** `payment.tsx:53` + `payment/page.tsx:10`; `SettingsPanel.tsx:66,77,87`; `theme-toggle.tsx:30-32`; **Screenshots #1 & #2**.

**[COH-03] Low design-system adoption: 17 hand-rolled modals, 95 raw `<button>`s, 2 UI libs, 2 icon sets** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** 17 hand-rolled `fixed inset-0` modals vs 1 Radix `Dialog` (`meal-plans/[id]`) & 2 `AlertDialog` (`admin/users`, `client/community`); 95 raw `<button>` vs 156 `<Button>`; 28 raw `<input>` vs 61 `<Input>`; `@headlessui/react` (`navbar`, `NutritionistProfileModal`) vs `radix-ui`; `@heroicons/react` (`navbar`) vs `lucide-react` (86 files)
- **What's wrong (plain language):** Even though a shadcn/Radix component library (`Button`, `Card`, `Input`, `Dialog`, `AlertDialog`, `Select`, `Tabs`, `Badge`) is already installed in `src/components/ui/`, over a third of buttons and inputs and **85% of modals** bypass it completely and hand-write raw HTML + random Tailwind classes.
- **Technical/design term:** Design-system non-adoption / primitive bypassing.
- **Why it matters to users:** Modals open with 4 different backdrop opacities and 3 different corner radii; buttons jump between pill, rounded, and sharp rectangles; and icons change stroke style in the top navigation bar.
- **Recommended fix:** Enforce an ESLint / code-review rule banning hand-rolled `fixed inset-0` modals and raw `<input>`/`<select>` where primitives exist; migrate all 17 modals to `ui/dialog.tsx` / `ui/alert-dialog.tsx` and switch `navbar.tsx` icons to `lucide-react`.
- **Evidence:** Automated primitive adoption scan (`17` hand-rolled overlays vs `1` Dialog + `2` AlertDialog; `95` raw `<button>`, `28` raw `<input>`).

**[COH-04] Inconsistent button styles, `isLoading` layout collapse, and mixed copy casing** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** `Button.tsx:71` (`isLoading` replaces `{children}` with spinner only); 6 different destructive button styles across Admin/Nutritionist/Client; row detail triggers (`outline` no icon vs `ghost` + `<Eye>`); casing/grammar drifts (`"Patient list"`, `"Ai calorie tracker"`, `"Delete Permanent"` vs `"Delete Permanently"`, `"Save Restrictions"` for `"Weekly Availability Rules"`).
- **What's wrong (plain language):** Similar buttons look and act differently across pages: a red delete button is solid red on one screen, outlined red on another, plain gray outline on a third, and ghost text on a fourth. When `<Button isLoading>` activates, it deletes the button text and shrinks the button to a tiny circle, shifting neighboring buttons sideways!
- **Technical/design term:** Inconsistent component variant semantics, loading-state layout shift, & microcopy convention drift.
- **Why it matters to users:** Inconsistent visual cues force users to read every button carefully instead of recognizing patterns automatically.
- **Recommended fix:** Update `Button.tsx:71` to render `{isLoading && <Loader2 className="animate-spin" />}{children}` (preserving width and accessible text); define strict button variant rules (Primary = `default`, Secondary = `outline`/`secondary`, Destructive = `destructive`, Table row icon = `ghost`); and standardize on Sentence case or Title Case consistently.
- **Evidence:** `src/components/ui/Button.tsx:71`; `admin/users/page.tsx:511` (`"Delete Permanent"`) vs `:534`; `footer.tsx:9` (`"Ai calorie tracker"`).

**[COH-05] Fragmented feedback mechanisms across toasts, banners, native alerts, and silence** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** Sonner `<Toaster position="top-right" richColors />` (`app/layout.tsx:58`, 117 calls) mixed with 3 `window.confirm()`, inline error cards, silent state mutations, and fake demo toasts.
- **What's wrong (plain language):** Performing an action gives a crisp Sonner toast on one screen, an inline banner hidden behind a modal on another (`client/subscription:141-142`), a browser `confirm()` popup on a third, and complete silence on a fourth (`public/community` create/delete, `NotificationDropdown`, `SettingsPanel`).
- **Technical/design term:** Inconsistent system-feedback taxonomy.
- **Why it matters to users:** Users never know where to look to confirm whether their action worked.
- **Recommended fix:** Document and apply a clear 3-tier feedback rule: (1) **Validation errors** → inline beneath the offending field; (2) **Action results** (save, delete, copy, invite) → Sonner toast (bottom-right or top-center, away from `DashboardHeader` bell/profile menu); (3) **Page-load failures** → inline `<ErrorState>` with a Retry button.
- **Evidence:** `app/layout.tsx:58`; `client/subscription/page.tsx:141-142`; `admin/blog/page.tsx:93`.

---

### Category 12: The Colored Strip on Cards ("AI Slop" Design)

**[SLP-01] Decorative thin colored edge strips on cards and callouts (8 locations)** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:**
  1. `nutritionist/marketplace-plans/page.tsx:291` — `<div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-primary/70">` (**Purely decorative** 4px top gradient strip on Plan Designer card)
  2. `nutritionist/patients/page.tsx:687` — identical 4px top gradient strip (**Purely decorative**)
  3. `SingleMarketPlacePlanComponent.tsx:460` — `border-l-[6px] border-brand` on Provider Bio card (**Purely decorative** thick 6px left bar)
  4. `SingleMarketPlacePlanComponent.tsx:607` — `border-l-[4px] border-brand` on Daily Instructions callout (**Semi-meaningful callout**, heavy 4px strip)
  5. `PrivacyPolicy.tsx:275` — `border-l-2 border-[#3DDC97] bg-[#3DDC97]/10` (**Semi-meaningful callout**, hardcoded hex)
  6. `ai/aidetection.tsx:429,527` — `border-l border-[#97E7CC]/50` + 2px top gradient bar on HUD card (**Purely decorative**)
  7. `About.tsx:76` & `FaqPage.tsx:250` — `border-l pl-6/8` vertical bar beside hero intro text (**Purely decorative**)
  *(Checked & cleared as **meaningful**: `blogpage.tsx:81-126` active category nav `border-l-4` [though a clean pill background is more modern], `client/page.tsx:594` & `ProgressChart.tsx:79` dashed calorie target lines, `client/page.tsx:460,502` progress bars.)*
- **What's wrong (plain language):** These are the exact generic "AI-generated" colored accent strips glued onto the top or left edges of cards that carry zero real status meaning.
- **Technical/design term:** Decorative edge-accent strips (generic template/AI-generated card styling).
- **Why it matters to users:** Immediately gives cards a dated, auto-generated template look without communicating any information.
- **Recommended fix:** Delete the top `h-1 bg-gradient-to-r` strips on both Nutritionist plan designers and the 6px left bar on Provider Bio (let clean typography, whitespace, and a subtle `border-border` frame the card). For real callouts (`Daily Instructions`, `Neural Governance`), replace thick `border-l-[4px]` bars with a subtle `bg-muted/50 border border-border rounded-xl p-4` card paired with a clear icon + label (`Info` icon + `"Daily Guidance"`).
- **Evidence:** `marketplace-plans/page.tsx:291`; `patients/page.tsx:687`; `SingleMarketPlacePlanComponent.tsx:460,607`; `PrivacyPolicy.tsx:275`.

**[SLP-02] Generic AI-template tropes: glow orbs, gradient text, broken shimmers, vanity badges, and fake mini-widgets** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:**
  - **Ambient blur orbs (Purely decorative):** `(main)/loading.tsx:7` (`400px`), `landing-subscription.tsx:30` (`500px`), `newsletter.tsx:35` (`500px`), `subscription.tsx:106,255` (`800px` & `256px`)
  - **Gradient text (Purely decorative):** `newsletter.tsx:57`, `subscription.tsx:116,138` (`bg-clip-text text-transparent`)
  - **Broken shimmer animations & vanity trust badges (Purely decorative):** `client/invoices:320-335,424-426` (`"SECURE PAYMENT"`, `animate-[shimmer_1.5s_infinite]`), `nutritionist/earnings:587-589,703-705` (hover highlight on static box + broken `shimmer`), `client/subscription:411` (`"ENCRYPTED TRANSACTION"`), `client/meal-plans:98-115` (oversized `w-32 h-32` watermark + pulsing dot even on completed plans!)
  - **Fake static mini-widgets (Purely decorative / misleading):** `nutritionist/page.tsx:375-382` (overlapping static `<User>` + `<Plus>` circles that aren't avatars and do nothing) & `:416-425` (static `M T W T F S S` weekday pills that never highlight real days); `services.tsx:223,260` (pulsing dots on static mockups)
  - **Neon glow shadows (Purely decorative):** `consultations.tsx:52,97,113,129,197,328` (6× `rgba(61,220,151,...)`), `Registration-Flow.tsx:387`, `client/consultations:116`, `ReviewModal:145`
- **What's wrong (plain language):** Dozens of flashy visual gimmicks — giant glowing background blobs, rainbow shimmer buttons whose CSS keyframes don't even exist, pulsing dots on finished items, and fake calendar/avatar decorations on the Nutritionist dashboard — add visual noise while conveying zero real data.
- **Technical/design term:** Gratuitous visual ornamentation / AI-generated SaaS template cliché.
- **Why it matters to users:** Distracts from real health/clinical data and creates false affordances (users try clicking fake `<Plus>` circles or hover-reactive static boxes).
- **Recommended fix:** Strip ambient blur orbs, gradient text, broken shimmer sweeps, vanity `"SECURE PAYMENT"` pills, and fake avatar/weekday pills. Replace the Nutritionist Overview's fake widgets with real data (e.g., actual next 2 appointments and real recent patient names).
- **Evidence:** `nutritionist/page.tsx:375-382,416-425`; `client/invoices/page.tsx:332,426`; `subscription.tsx:106,116`.

**[SLP-03] Overused glassmorphism on solid backgrounds & repetitive `scale-105` icon-card grids** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** 75 `backdrop-blur-*` usages across the codebase — notably **18 instances across all 10 Client Registration steps** (`Step*.tsx`) on a completely solid `bg-background`, plus `client/profile`, `nutritionist/profile`, and `GenericDropdown.tsx`; repetitive 3-col icon+title+one-liner grids with `scale-105` center cards (`subscription.tsx:142-191,195-371`, `landing-subscription.tsx:109`, `consultations.tsx:92-140,276-350`, `PlanMarketplace.tsx:687-732`, `payment.tsx:1032-1060`).
- **What's wrong (plain language):** Frosted-glass blur (`backdrop-blur-md`) is slapped onto form fields sitting over flat white/solid backgrounds (where there is literally nothing behind them to blur, only washed-out contrast and GPU overhead), and multiple marketing pages repeat the exact same 3-column icon-card template back to back.
- **Technical/design term:** Unmotivated glassmorphism & repetitive card-grid monotony.
- **Why it matters to users:** Washes out input contrast, wastes mobile GPU/battery, and makes marketing pages look generic and interchangeable.
- **Recommended fix:** Reserve `backdrop-blur` strictly for true overlays (sticky translucent header, modal backdrop). Use solid crisp `bg-card` surfaces for all forms and cards, and replace repetitive marketing icon-card grids with compact typographic lists or real product screenshots.
- **Evidence:** `StepCountrySelect.tsx:53,64`; `client/profile/page.tsx:365`; `subscription.tsx:142-191,250`.

**[SLP-04] Emojis used in place of Lucide icons** · Severity: Low · Confidence: Confirmed · Effort: S
- **Where:** `AIMealConfirmationModal.tsx:98` (`⚠️` printed literally right beside Lucide `<AlertTriangle>`!); `choosenutritionist.tsx:398` (`📍 {nutri.country_name}` while `NutritionistProfileModal.tsx:176` uses `<MapPin>`); `FaqPage.tsx:81,329,342` (`👉 /services`).
- **What's wrong (plain language):** Raw OS emojis appear inside clinical warning banners, doctor location tags, and FAQ links — even duplicating a vector warning icon right next to it!
- **Technical/design term:** Mixed iconography (system emoji vs vector icon set).
- **Why it matters to users:** Emojis render inconsistently across Windows, macOS, and Android and undermine clinical polish.
- **Recommended fix:** Delete `⚠️` (keep `<AlertTriangle>`), replace `📍` with `<MapPin className="size-4" />`, and replace `👉 /services` with a clean `<Link href="/services">Explore our services <ArrowRight /></Link>`.
- **Evidence:** `AIMealConfirmationModal.tsx:96-98`; `choosenutritionist.tsx:398`; `FaqPage.tsx:342`.

---

### Category 13: Inconsistent Colors, Borders, Radii, Border Colors

**[TOK-01] Inverted border-radius scale in `globals.css` + 24 distinct radius classes across the app** · Severity: Critical · Confidence: Confirmed (Screenshot #6) · Effort: S
- **Where:** `src/app/globals.css:60-62` (`--radius-sm: 0.75rem`, `--radius-md: 1rem`, `--radius-lg: 1.5rem`, leaving `--radius-xl: 0.75rem` & `--radius-2xl: 1rem` at defaults!) + 24 distinct `rounded-*` classes across `src/` (see Section 3.3B)
- **What's wrong (plain language):** Someone enlarged Tailwind's small/medium/large corner radius tokens in `globals.css` without updating `xl` and `2xl`. As a result, **`rounded-lg` (24px) and `rounded-md` (16px) are BIGGER than `rounded-xl` (12px)**! Every `<Button>`, `<Input>`, and `<Select>` (`rounded-md` = 16px) sitting inside a `<Card>` (`rounded-xl` = 12px) looks pill-rounded inside a sharper box — and on `/login` (**Screenshot #6**), inputs, submit button, and outer card all compute to an identical `24px` radius! On top of that, components use **24 different corner-radius values** from `2px` up to `44px`.
- **Technical/design term:** Inverted radius scale & nested-radius geometry violation (`r_inner < r_outer - padding`).
- **Why it matters to users:** Gives every form and card a subtly "off", bloated, amateur look even to an untrained eye.
- **Recommended fix:** Restore a strictly monotonic radius scale in `globals.css` (`sm: 6px`, `md: 8px`, `lg: 12px`, `xl: 16px`, `2xl: 20px`) and remove all one-off arbitrary radii (`[12px]`, `[14px]`, `[20px]`, `[28px]`, `[32px]`, `[36px]`, `[44px]`).
- **Evidence:** `src/app/globals.css:60-62`; **Screenshot #6** (`inputRadius: 24px`, `btnRadius: 24px`, `cardRadius: 24px`).

**[TOK-02] Widespread WCAG 2.2 AA color-contrast failures in theme tokens and hardcoded colors** · Severity: Critical · Confidence: Confirmed (Mathematical WCAG 2.2 calculation + Screenshots #1, #2, #6) · Effort: M
- **Where:** `src/app/globals.css:75-271`; `About.tsx` & `PrivacyPolicy.tsx`; `services.tsx`; `landing-subscription.tsx:168`; `not-found.tsx:5,20`; `login.tsx`; `nutritionist/profile/page.tsx:349`; `nutritionist/patients/page.tsx:485`; `nutritionist/schedule/page.tsx:576`; `GenericDropdown.tsx:117`
- **What's wrong (plain language):** Multiple core theme colors and hardcoded hex values fail WCAG AA minimum contrast (`4.5:1` for normal text, `3:1` for large text & UI input borders):

| Color Pairing | Measured Contrast | WCAG AA Target | Verdict |
|---|---:|---:|---|
| Light: `text-brand` (`#3DDC97`) on `card` (`#ffffff`) / `bg` (`#f9fafb`) — **155 uses** | **1.77:1 / 1.69:1** | 4.5:1 | **FAIL** |
| Light: `text-[#c0c8c8]` on `card` (`#ffffff`) — **23 uses (`About`/`PrivacyPolicy`)** | **1.70:1** | 4.5:1 | **FAIL** |
| Light: `white` on `bg-brand` (`#3DDC97`) — `landing-subscription.tsx:168` | **1.77:1** | 4.5:1 | **FAIL** |
| Light: `not-found.tsx` white text on `emerald-400` / `teal-500` | **1.92:1 / 2.49:1** | 4.5:1 | **FAIL** |
| Light: `--accent-foreground` (`#10b981`) on `--accent` (`#ecfdf5`) | **2.41:1** | 4.5:1 | **FAIL** |
| Light & Special: `--destructive-foreground` (`#fff`) on `--destructive` (`#f87171`) | **2.77:1** | 4.5:1 | **FAIL** |
| Light: `--primary-foreground` (`#fff`) on `--primary` (`#059669`) | **3.77:1** | 4.5:1 (normal text) | **FAIL (normal)** |
| Dark: `--destructive-foreground` (`#fff`) on `--destructive` (`#ef4444`) | **3.76:1** | 4.5:1 (normal text) | **FAIL (normal)** |
| Input borders (`--input` on `--card`): Light `#e5e7eb`, Dark `#374151`, Special `#072b31` | **1.24 / 1.59 / 1.10:1** | 3.0:1 (UI boundary) | **FAIL (all 3)** |
| Card borders (`--border` on `--card`): Light `#dddddd`, Dark `#1f2937`, Special `#15464e` | **1.36 / 1.12 / 1.32:1** | 3.0:1 (if sole boundary) | **Low visibility** |

- **Technical/design term:** WCAG 2.2 AA Contrast (1.4.3) & Non-Text Contrast (1.4.11) failures.
- **Why it matters to users:** Normal-vision users on bright screens struggle to read `/about`, `/privacypolicy`, `/login` sign-up link, error badges, and form field outlines; low-vision users cannot read them at all.
- **Recommended fix:** Adopt the verified AA-compliant Canonical Token Set at the end of Category 13; never place bright mint `#3DDC97` as text or white-text button fill on Light surfaces (use `#047857` / `emerald-700` on Light, `#3DDC97` only on Dark).
- **Evidence:** Computed WCAG luminance ratios; **Screenshots #1, #2, #6**.

**[TOK-03] 171 hardcoded arbitrary hex values & mixed gray families bypassing tokens** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** 21 distinct hex codes across `PrivacyPolicy.tsx` (58 lines), `About.tsx` (29 lines), `aidetection.tsx`, `SettingsPanel.tsx`, `payment.tsx`, `features.tsx`; mixed `gray-*` (22× in `NotificationDropdown`, `SettingsPanel`, `testimonials`) vs `slate-*` (6× in `features.tsx`).
- **What's wrong (plain language):** Instead of referencing semantic tokens like `text-muted-foreground` or `border-border`, dozens of lines hardcode raw hex codes (`#c0c8c8`, `#414848`, `#1c5a64`, `#3DDC97`, `#1e293b`) and mix Tailwind `gray` and `slate` families.
- **Technical/design term:** Token bypass & neutral-palette family mixing.
- **Why it matters to users:** Hardcoded colors don't adapt when themes change, causing broken contrast and clashing grays across screens.
- **Recommended fix:** Replace all hardcoded hexes and `gray-*`/`slate-*` classes in production components with semantic CSS-variable tokens (`text-foreground`, `text-muted-foreground`, `border-border`, `bg-card`, `bg-muted`).
- **Evidence:** Section 3.3A automated hex & gray-family scan (`171` hex uses, `28` raw gray/slate uses).

**[TOK-04] Proliferation of 50+ border colors, 19 border widths, and 19 shadow classes** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** Across all 110+ component and page files (see Section 3.3C)
- **What's wrong (plain language):** Identical component types (cards, modals, inputs, dividers) use over 50 border-color combinations (`border-border`, `border-border/60`, `border-border/50`, `border-border/40`, `border-border/20`, `border-[#414848]`, `border-primary/10..50`, `border-brand/20..50`) and 19 shadow classes ranging from flat `shadow-none` to dramatic `shadow-2xl` and colored neon glows.
- **Technical/design term:** Unconstrained elevation & stroke-token sprawl.
- **Why it matters to users:** Subtle edge and depth inconsistencies make adjacent screens look visually noisy and unpolished.
- **Recommended fix:** Collapse to 3 border colors (`border-border`, `border-input`, semantic `border-destructive`/`border-primary`), 2 border widths (`border` 1px default, `border-2` active/focus), and 3 elevation steps (`shadow-xs`, `shadow-md`, `shadow-xl`).
- **Evidence:** Section 3.3C automated token counts.

**[TOK-05] Semantic color misuse across dashboards and skeletons** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `ui/skeleton.tsx:7` (`bg-accent` mint green in Light mode!); `client/calorie-tracker/history/page.tsx:64-92` (rainbow amber/emerald/violet/rose meal gradients); `admin/page.tsx:103` & `nutritionist/page.tsx:444` (green Check on pending items; ember badge on 0 pending); `nutritionist/consultations` vs `schedule` (inverted status colors); `client/community:201` (rejected post styled amber instead of destructive red).
- **What's wrong (plain language):** Colors don't carry consistent meaning: loading skeletons pulse mint green instead of neutral gray; pending queues show green checkmarks; cancelled appointments turn green on the calendar; rejected community posts show warning yellow instead of red; and Calorie History introduces 4 off-brand rainbow card themes.
- **Technical/design term:** Semantic color inconsistency.
- **Why it matters to users:** Users rely on color cues (green = good/done, amber = pending/warning, red = error/cancelled) to scan quickly; inverted cues cause mistakes.
- **Recommended fix:** Switch `Skeleton` to `bg-muted`; enforce one `<StatusBadge>` mapping (`success`=emerald, `warning/pending`=amber, `danger/rejected/cancelled`=destructive, `neutral/draft`=muted); and tone down Calorie History meal icons to neutral cards with small semantic icons.
- **Evidence:** `ui/skeleton.tsx:7`; `calorie-tracker/history/page.tsx:64-92`; `nutritionist/schedule/page.tsx:128,283-286`.

**[TOK-06] Off-scale arbitrary spacing values and 6 different input heights** · Severity: Low · Confidence: Confirmed · Effort: S
- **Where:** 17 arbitrary spacing classes (`aidetection.tsx:319-339`, `faqs.tsx:156`, `schedule/page.tsx:452`, `tabs.tsx:29`, `input-group.tsx:45-47`); 6 input heights (`h-7` 28px in meal builders, `h-8` 32px in schedule, `h-9` 36px default `<Input>`, `h-10` 40px, `h-11` 44px in StepSignUp, `h-14` 56px in `admin/users:171` right next to a 40px `GenericDropdown`!).
- **What's wrong (plain language):** Inputs on the exact same toolbar don't even match height (`admin/users` places a 56px search box beside a 40px dropdown!), and hero/FAQ layouts use arbitrary pixel offsets (`pt-[26px]`, `mt-[18px]`, `pl-[68px]`) outside Tailwind's 4px spacing scale.
- **Technical/design term:** Off-grid spacing & control-height misalignment.
- **Why it matters to users:** Misaligned adjacent inputs look sloppy and break horizontal visual flow.
- **Recommended fix:** Lock all standard inputs/selects/buttons to `h-10` (40px desktop) / `h-11` (44px mobile touch) with compact `h-8` (32px) only inside dense desktop tables, and snap all arbitrary spacing values to the 4px/8px Tailwind scale.
- **Evidence:** `admin/users/page.tsx:157-177` (`py-2` dropdown next to `h-14` input); Section 3.3C spacing scan.

#### Proposed Canonical Token Set (Summary — Full Spec in Section 5)
- **Themes:** 2 first-class themes — **Light** (`#f8fafc` bg / `#ffffff` card / `#0f172a` text / `#047857` primary [5.48:1] / `#dc2626` destructive [4.83:1] / `#94a3b8` input border [3.0:1+]) and **Dark (Brand Deep Teal)** (`#03171c` bg / `#0b2830` card / `#f1f5f9` text / `#3DDC97` primary w/ `#021b14` fg [10.6:1] / `#f87171` destructive w/ `#1f0707` fg / `#2e616b` input border [3.1:1]).
- **Radii (monotonic!):** `rounded-sm` (6px badges/checkboxes), `rounded-md` (8px buttons/inputs/selects), `rounded-lg` (12px inner panels/dropdowns), `rounded-xl` (16px cards/modals), `rounded-full` (avatars/pills).
- **Borders:** `1px solid var(--border)` default, `1px solid var(--input)` form fields, `2px solid var(--ring)` focus/active.
- **Shadows:** `shadow-xs` (cards/buttons), `shadow-md` (dropdowns/popovers), `shadow-xl` (modals/drawers) — zero colored neon glows.

---

### Category 14: Bad UX Flows (Task-Level)

**[FLW-01] Bloated 10-step Client Registration wizard loses data and forces manual re-login** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** `src/components/auth/Registration-Flow.tsx` (430L) + `src/components/forms/Step*.tsx` (10 files, 1,364L)
- **What's wrong (plain language):** Signing up as a client forces users through **10 consecutive steps** — including one whole screen just for Height (`StepHeight`) and another read-only screen just to display their BMI (`StepBMI`). Clicking `"Next"` silently refuses to work if a field is out of range (`age` / `weight`) with **zero explanation** (error messages are only passed to Step 9!). On Step 10 (`Review`), you can't click a section to edit it — you have to click Back up to 9 times. Refreshing the page wipes all 10 steps. Worse, if you type a custom goal on Step 2 (`goalCustom`), **the app silently throws it away** and never sends it to the server! After finally finishing all 10 steps, the app redirects you to `/login` and makes you type your email and password all over again.
- **Technical/design term:** Excessive wizard fragmentation, silent validation gating, & post-signup auth friction.
- **Why it matters to users:** Every extra step drops signup conversion sharply; silently losing custom goals and forcing immediate re-login makes onboarding feel tedious and buggy.
- **Recommended fix (Before → After):** Consolidate from **10 steps / 3 page loads → 4 steps / 1 page load**: (1) Goals & Region, (2) Body Metrics (Gender, Age, Weight, Height + live inline BMI card), (3) Activity, Diet & Medical History, (4) Account, Photo & Terms → **auto-login directly to `/client`**. Make steps clickable from Review, persist draft in `sessionStorage` (excluding password), show inline validation on every step, and actually send `goalCustom`.
- **Evidence:** `Registration-Flow.tsx:237-271` (`goalCustom` omitted from `FormData`), `:281-285` (redirects to `/login`), `:322` (`errors` passed only to Step 9); `StepReview.tsx:105` (`peer hidden` checkbox).

**[FLW-02] Broken AI Calorie Tracker flow: render-abort polling loop, orphaned modal, and broken mass math** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where:** `src/app/(main)/(dashboards)/client/calorie-tracker/page.tsx:173-181,300-349,429-431`; `src/hooks/useAICalorieTracker.ts:121-132,250-298,325`; `src/components/calorie-tracker/MealLoggingSection.tsx`; `client/page.tsx:271`
- **What's wrong (plain language):** The flagship AI photo meal-logging flow is undermined by 5 compounding bugs:
  1. Clicking `"Upload Meal"` on the Client Overview lands on the **Manual Entry** tab instead of AI Photo!
  2. Picking a photo shows **no preview and no filename** before clicking Analyze (`[UPF-02]`).
  3. Inline `onSuccess`/`onError` callbacks (`calorie-tracker/page.tsx:173-181`) recreate `startPolling` on every React render; `useEffect` (`useAICalorieTracker.ts:250-298`) depends on `startPolling`, causing **every 1-second timer tick or keystroke to abort the active request and re-poll `/ai/active/`**!
  4. Clicking `X` or `Cancel` on the review modal closes it while leaving the server job stuck in `pending_user_review` with **no `"Resume Review"` button** — stranding the user until full page reload (or 409 conflict on next scan).
  5. Editing an ingredient's gram mass by backspacing to `""` sets `oldMass = 1`, so typing `100` **multiplies calories 100×**, and `recalculateTotals` leaves Protein, Carbs, and Fats frozen at the original unedited numbers!
- **Technical/design term:** Unstable `useEffect` callback dependency abort loop, orphaned async workflow state, & broken recalculation invariant.
- **Why it matters to users:** The platform's #1 headline AI feature flickers/aborts mid-scan, strands pending reviews, and saves wildly inaccurate calories and macros (with no Edit/Delete button to fix them afterwards!).
- **Recommended fix (Before → After):** Stabilize callbacks via `useRef` inside `useAICalorieTracker`; deep-link `/client/calorie-tracker?tab=ai`; render instant photo preview; add a persistent `"Resume Pending Scan Review"` banner whenever `uiStatus === "review"` and modal is closed; store `perGram` ratios (`kcal/P/C/F per gram`) when editing mass; and allow editing/deleting logged meals. **(6 clicks with 5 failure traps → 3 reliable clicks: Pick → Analyze → Confirm)**
- **Evidence:** `calorie-tracker/page.tsx:173-181,318-349,429-431`; `useAICalorieTracker.ts:250-298`.

**[FLW-03] Broken Meal Plan daily tracking flow: infinite retry loop, multi-snack deadlock, and fake completion** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where:** `src/app/(main)/(dashboards)/client/meal-plans/[id]/page.tsx:117-143,160-188,204-237,345-350,533-581`; `client/page.tsx:285`
- **What's wrong (plain language):** Opening a daily meal plan has 4 severe UX defects:
  1. On fetch failure, `fetchContent` lists `error` in its `useCallback` dependencies (`line 136`) while `useEffect` depends on `fetchContent` (`line 143`) — creating an **infinite error-retry network loop**!
  2. If a day has more than 1 snack, `snacksComplete` requires **all** snacks to be checked, but the JSX only renders `snacks[0]` — **permanently disabling `"Mark Day Complete"`**!
  3. Even when enabled, `"Mark Day Complete"` gives zero hint while disabled that all 4 meal checkboxes must be ticked first, and any HTTP `400` or `404` response pops up the **"Congratulations!" completion celebration**!
  4. Meal checkmarks are saved only in browser `localStorage` (lost across devices and disconnected from the Calorie Tracker).
- **Technical/design term:** React hook infinite-loop defect, impossible completion invariant, & false-positive success handling.
- **Why it matters to users:** Clients following a paid meal plan literally get stuck unable to advance days, hammer the server infinitely on network errors, or get congratulated when an API call actually failed.
- **Recommended fix (Before → After):** Remove `error` from `fetchContent` deps; render all snacks dynamically via `<MealPlanMealCard />`; treat 400/404 as explicit errors; show `"Check all X meals to complete Day N"` helper text + a `"Complete Day"` quick-check option; and link the Client Overview `"Current Plan"` card directly to `/client/meal-plans/${activePlan.id}`. **(2 pages / 7 clicks with deadlocks → 1 page / 2–5 clicks)**
- **Evidence:** `meal-plans/[id]/page.tsx:136,143,160-165,183-188,232-237,533-581`.

**[FLW-04] Fragmented Consultation Booking (4 pages, 7+ clicks) and Split Nutritionist Management** · Severity: High · Confidence: Confirmed · Effort: L
- **Where:** `consultations.tsx`, `choosenutritionist.tsx`, `NutritionistProfileModal.tsx`, `scheduleconsultation.tsx:291-299,386,425,505`, `nutritionist/consultations/page.tsx:327`, `nutritionist/schedule/page.tsx:64-69,128`
- **What's wrong (plain language):** Booking a consultation takes **4 separate pages and 7+ clicks** through multiple traps: `/consultations` has a dead `"View Providers"` button; opening `"View Profile"` on a nutritionist has **no `"Book"` button** (you must close it and click `"Select"`); on `/consultations/schedule`, the `<ChevronLeft>`/`<ChevronRight>` date arrows are dead (trapped in 7 days), afternoon slots print `"14:00 PM"` (24h + PM!), and if you aren't logged in, clicking `"Confirm & Proceed to Payment"` throws a raw error with **no Login link** and loses your picked slot! On the nutritionist side, managing consultations is split across `/schedule` (calendar with **no Prev/Next Week buttons** and cancelled sessions shown as `"finished"`, blank on mobile) and `/consultations` (table with **no Join Zoom link**, Finish/Cancel without confirmation, and clinical notes truncated to 3).
- **Technical/design term:** Multi-hop booking funnel friction & split-brain practitioner workflow.
- **Why it matters to users:** Prospective paying clients hit dead arrows and unrecovered login errors right before paying; nutritionists cannot see next week's bookings or read older patient notes.
- **Recommended fix (Before → After):** Merge the nutritionist directory directly onto `/consultations`, add `"Book Consultation"` inside `NutritionistProfileModal`, wire week pagination + 12h formatting + `isAuthRequiredError` login banner (`?next=`) on `/consultations/schedule` (**4 pages / 7+ clicks → 2 pages / 4 clicks**). For nutritionists, unify `/schedule` and `/consultations` around one shared `<ConsultationDetailDrawer>` with Prev/Next Week navigation, Join Meeting, Finish/Cancel confirmations, and full scrollable notes.
- **Evidence:** `scheduleconsultation.tsx:291-299,386,425,505`; `nutritionist/schedule/page.tsx:64-69,128`; `nutritionist/consultations/page.tsx:327`.

**[FLW-05] High-friction Marketplace discovery and broken Subscription upgrade/cancel flow** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `PlanMarketplace.tsx:228-229,321-384,483`; `subscription.tsx:58-75,86-88`; `client/subscription/page.tsx:93-94,346`; `proxy.ts:118`
- **What's wrong (plain language):** On `/marketplace`, typing in the search bar only searches **already-loaded** plans (not the full catalog!), changing min/max price fires a fresh API request on **every single keystroke** (no debounce), and seasonal plans are fetched by looping through every page of the regular API on the client! On `/subscription`, logged-out visitors are blocked from viewing pricing (`proxy.ts:118`), checkout errors permanently freeze the buttons (`[ACT-02]`), `"Save 15%"` conflicts with `/client/subscription`'s `"Save 20%"`, and active subscribers have **zero way to cancel or switch plans**.
- **Technical/design term:** Un-debounced filter thrashing, client-side search pagination trap, & incomplete subscription lifecycle.
- **Why it matters to users:** Users miss matching meal plans on page 2+, trigger API rate limits typing a 3-digit price, and cannot view pricing before signing up or cancel after subscribing.
- **Recommended fix (Before → After):** Move search & seasonal filtering server-side with 300ms debounce on all inputs; make `/subscription` public (prompt login on click with `?next=`); fix checkout deadlock; and add active subscription management/cancellation to `/client/subscription`. **(Broken/blocked flows → smooth 2-click browse-to-checkout & 2-click cancel)**
- **Evidence:** `PlanMarketplace.tsx:228-229,331-384`; `subscription.tsx:58-75`; `proxy.ts:118`.

**[FLW-06] Broken Nutritionist patient-list state & intimidating single-scroll Nutritionist Registration** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `nutritionist/patients/page.tsx:112-122,460-489`; `NutritionistRegistrationForm.tsx:126-140,316,562,622-649`
- **What's wrong (plain language):** On `/nutritionist/patients`, the code initializes every patient with `goals: ""` and `status: "pending_plan"` — so the **"Health Goals" column is 100% blank**, searching by goal never works, and **every single patient falsely shows amber `"Pending Plan"`** until clicked individually! Meanwhile, `NutritionistRegistrationForm` forces all 12 fields onto one long screen with validation only on submit, mislabels the `username` field `"Fullname"` (so errors say `"Username must be..."`), prints raw schema jargon (`"Please add at least one language ID"`), rejects PDF diplomas, and never navigates to `/register/pending` after submission.
- **Technical/design term:** Unhydrated list-view projection & unchunked onboarding validation.
- **Why it matters to users:** Nutritionists cannot prioritize which patients genuinely need a meal plan, and qualified applicants struggle through a confusing registration form.
- **Recommended fix (Before → After):** Return `goals` and real `has_active_plan` status in the patients list endpoint (and render real `profile_picture_url` instead of hardcoded indigo `ui-avatars.com`); split `NutritionistRegistrationForm` into a 3-step wizard with on-blur validation, PDF certificate support, plain error copy, and automatic routing to `/register/pending`. **(Broken list + 12-field wall → accurate status list + guided 3-step onboarding)**
- **Evidence:** `nutritionist/patients/page.tsx:112-122`; `NutritionistRegistrationForm.tsx:126-140,389,562`.

---

### Category 15: Additional Areas (States, Accessibility, Forms, Wayfinding, Typography, Interactions, Performance, Copy, Auth/Safety, Print & Theming)

**[ADD-01] *(15.1 States)* Missing error boundaries, broken 404, missing empty states, and raw null/edge rendering** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** Missing `src/app/error.tsx` & `src/app/global-error.tsx`; `src/app/not-found.tsx:5-28`; `admin/approvals:239,248` (`"N/A years"`, `$null`); `admin/plans:245` (`plan.plan_type.replace(...)` unguarded crash risk); `client/invoices:251` (`total_paid` unguarded); 5 tables missing empty states (`admin/approvals`, `admin/users`, `admin/plans` Pending tab, `nutritionist/consultations`, `nutritionist/earnings`); `nutritionist/earnings:360` blank white chart when empty; `nutritionist/patients:200-219` biometrics flash `0 kg / 0 cm` while loading.
- **What's wrong (plain language):** If any unexpected React error occurs (like Stripe's unwrapped `<Elements>` crash or an unguarded null string), there is **no `error.tsx` fallback** — the entire app white-screens to a generic Next.js crash page! The 404 page uses unreadable contrast (`1.92:1`) and links to a broken `/contact` page; five tables render blank empty rows when there is no data; and null numbers render literally as `$null` or `0 kg`.
- **Technical/design term:** Missing Next.js Error Boundaries (`error.tsx`), incomplete empty/loading states, & unguarded edge-case formatting.
- **Why it matters to users:** Edge cases (0 records, null price, network drop, unexpected exception) produce blank screens, ugly `$null` strings, or unrecoverable crashes.
- **Recommended fix:** Add branded `src/app/error.tsx` and `src/app/global-error.tsx` with a `"Try Again"` button; redesign `not-found.tsx` using semantic theme tokens and valid links; guard all nullable currency/string fields; and add explicit `<EmptyState>` rows to all 5 tables and the Earnings chart.
- **Evidence:** File scan of `src/app/` (0 `error.tsx`/`global-error.tsx`); `admin/approvals/page.tsx:248`; `admin/plans/page.tsx:245`.

**[ADD-02] *(15.2 Accessibility — Modals, Landmarks, Semantics & Keyboard)* 17 inaccessible modals, triple-nested `<main>`, invalid `<a><button>`, and keyboard traps** · Severity: Critical · Confidence: Confirmed · Effort: L
- **Where:**
  - **17 hand-rolled `fixed inset-0` modals** lacking `role="dialog"`, `aria-modal`, `aria-labelledby`, focus trap, Escape close, & scroll lock (`admin/approvals:164`, `admin/blog:175`, `admin/inquiries:109`, `admin/moderation:210`, `admin/plans:433`, `admin/users:257`, `client/invoices:277`, `client/subscription:369`, `nutritionist/consultations:216`, `nutritionist/earnings:544`, `nutritionist/schedule:678`, `NutritionistRegistrationForm:623`, `AIMealConfirmationModal:63`, `communitypage:53`, `ReviewModal:68`, plus overlay wrappers in `navbar:426`, `NutritionistProfileModal:88`)
  - **Double & triple nested `<main>` landmarks:** `app/layout.tsx:55` wraps every page in `<main>`, then 14 public `page.tsx` files add a 2nd `<main>` (wrapping `<header>` & `<footer>` inside `<main>`!), and 12 components (`aidetection:297`, `not-found:5`, `PlanMarketplace:388`, `About:47`, `PrivacyPolicy:64`, `FaqPage:227`, `payment:859`, etc.) add a **3rd `<main>`**!
  - **10 invalid nested interactive elements (`<a>` wrapping `<button>` or `<button>` wrapping `<a>`):** `services.tsx:334,404,563,634,718`; `landing-subscription.tsx:89,161,236`; `calltoaction.tsx:40`; `content.tsx:252`
  - **Keyboard-dead controls:** `StepReview.tsx:105` (`peer hidden` Terms checkbox — unreachable via Tab/Space!), 4× `hidden` file inputs (`[UPF-04]`), clickable `<li onClick>` dropdowns (`GenericDropdown:111`, `StepCountrySelect:113`, `StepDiet:101`, `NutritionistRegistrationForm:139`), clickable `<div>` tabs/cards (`content.tsx:262`, `nutritionist/patients:437`, `nutritionist/schedule:447`), custom tab bars missing `role="tablist"`/`aria-selected` (`SettingsPanel:60`, `MealLoggingSection:171`)
  - **25+ unlabeled icon-only buttons** (`navbar` mobile menu buttons, `FloatingChatbot` open & send buttons, modal `X` buttons, star rating buttons, prev/next chevrons, row edit/delete buttons) and **23 instances of `outline-none` without focus ring** (`navbar:193,202,314,323`, `tabs.tsx:85`, modal close buttons)
- **What's wrong (plain language):** Keyboard-only and screen-reader users hit wall after wall: they cannot check the Terms box to finish signing up (`StepReview`), cannot press Escape to close modals (and Tab leaks right out behind the modal!), cannot operate custom dropdowns or upload photos with the keyboard, and hear broken nested `<main>` landmarks and unlabeled `"button"` announcements on every screen.
- **Technical/design term:** WCAG 2.2 AA structural, keyboard (2.1.1/2.1.2), focus-visible (2.4.7), and Name/Role/Value (4.1.2) violations.
- **Why it matters to users:** Excludes users with motor, visual, or cognitive disabilities and creates serious compliance risk for a healthcare platform.
- **Recommended fix:** Migrate all 17 modals to Radix `<Dialog>`/`<AlertDialog>`; keep **exactly one `<main>`** per page (with `<header>` and `<footer>` outside it); use `<Button asChild><Link>` instead of nesting `<button>` inside `<a>`; replace `hidden` with `sr-only` on checkboxes/file inputs; replace custom `<li onClick>` dropdowns with Radix `<Select>`; add `aria-label` to every icon button; and restore visible `focus-visible:ring-2` everywhere.
- **Evidence:** Automated modal & a11y scans; `app/layout.tsx:55` + `aidetection.tsx:297`; `StepReview.tsx:105`; `landing-subscription.tsx:89-97`.

**[ADD-03] *(15.2 Accessibility — Reduced Motion, Live Regions & Scrollbars)* Missing `prefers-reduced-motion`, 0 `aria-live` announcements, and globally hidden scrollbars** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `SmoothScrolling.tsx:42`; `ai/aidetection.tsx:207,378`; `app/(main)/loading.tsx:7-38`; `globals.css:318-320` (`*::-webkit-scrollbar { display: none; }`); 0 `aria-live` / `role="status"` regions on AI polling, upload errors, loading spinners, or form errors; progress bars & SVG donut missing `role="progressbar"`.
- **What's wrong (plain language):** Turning on "Reduce Motion" in Windows/macOS/iOS does NOT stop Lenis scroll-hijacking, the 4,900px hero video scrub, or the spinning orbital loading screen. Globally hiding all WebKit scrollbars removes visual scroll position cues on every table, dropdown, and drawer. Screen readers receive zero spoken status announcements during multi-stage AI meal scanning or when async errors appear.
- **Technical/design term:** Missing `prefers-reduced-motion` compliance (WCAG 2.3.3), missing ARIA live regions (WCAG 4.1.3), & hidden scrollbar anti-pattern.
- **Why it matters to users:** Triggers vestibular discomfort for motion-sensitive users, leaves blind users unaware that AI analysis succeeded or failed, and hides scrollable overflow for sighted users.
- **Recommended fix:** Remove `*::-webkit-scrollbar { display: none; }` (style thin subtle scrollbars instead); honor `prefers-reduced-motion: reduce` globally (and wrap app root in `<MotionConfig reducedMotion="user">`); add `role="status" aria-live="polite"` to loading/AI/upload notices and `role="alert"` to inline errors.
- **Evidence:** `globals.css:318-320`; `SmoothScrolling.tsx:42-52`; `aidetection.tsx:207-294`.

**[ADD-04] *(15.3 Forms & Inputs)* Unassociated labels, placeholder-only fields, misused `<label>` tags, and hidden login errors** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** Missing `htmlFor`/`id` or missing `<label>` on 20+ forms (`login:305,328`, `admin/approvals:309`, `admin/blog:200-239`, `admin/plans:196`, `admin/users:171`, `client/history:323`, `client/community:128`, `client/invoices:148`, `client/support:77-97`, `AIMealConfirmationModal:196-220`, `MealLoggingSection:415-431`, `nutritionist/schedule:537,608`, `nutritionist/support:53,63`, `StepSignUp`, `StepHeight:38`, `blogpage:179`, `communitypage:394,602`, `newsletter:74`, `footer:113`, `payment:694`, `ReviewModal:122`); **11 misused `<label>` tags on read-only text** (`admin/moderation:228-247` ×4, `admin/plans:460-584` ×7); `login.tsx:59-178` disables Submit while invalid so users can't see inline Zod errors; zero required `*` indicators across auth/wizard forms.
- **What's wrong (plain language):** Dozens of inputs rely on placeholder hints that vanish the instant you start typing, or have `<label>` elements that aren't wired to the input via `htmlFor`/`id` (so clicking the label doesn't focus the field). On `/login`, the `"Sign in"` button stays disabled while empty/invalid — which means the inline Zod validation errors inside `handleLogin` are unreachable! Meanwhile, read-only detail rows use `<label>` tags instead of `<dt>`/`<p>`.
- **Technical/design term:** Unassociated form labels, placeholder-as-label anti-pattern, & disabled-submit validation trap.
- **Why it matters to users:** Users forget what a field expected mid-typing, can't tap labels on mobile to focus fields, and don't know *why* the Login or Next button is disabled.
- **Recommended fix:** Wire every input to a visible `<Label htmlFor="...">` (or `aria-label` on search bars), mark required fields consistently, keep Submit buttons enabled so clicking surfaces clear inline field errors (disabling only while `isSubmitting`), and replace read-only `<label>` tags with semantic `<dl>/<dt>/<dd>`.
- **Evidence:** `auth/login.tsx:305,328`; `admin/plans/page.tsx:460-584`; `StepHeight.tsx:38` (range slider with no label).

**[ADD-05] *(15.4 Navigation & Wayfinding)* Global chatbot cluttering auth/admin screens, dead notifications, and 1.5s sidebar hover lag** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** `app/layout.tsx:57` (`FloatingChatbot` on every route including `/login`, `/register`, `/payment`, `/admin/*`, `/nutritionist/*`); `NotificationDropdown.tsx:108`; `Sidebar.tsx:47` (`HOVER_OPEN_DELAY_MS = 1500`)
- **What's wrong (plain language):** The floating NutriBot bubble sits on top of `/login` (**Screenshot #6**), `/payment`, `/admin/*`, and `/nutritionist/*` (even colliding with DevTools!), lacks an `aria-label` or Escape-key close, and takes space away from forms. Clicking any item in the top Notification bell does nothing. And hovering over the collapsed desktop dashboard sidebar forces a **1.5-second freeze** (`1500ms`) before expanding labels — so long that users assume hover-expand doesn't exist!
- **Technical/design term:** Over-scoped global widget, dead notification items, & excessive hover-intent delay.
- **Why it matters to users:** Clutters focused tasks (checkout/login/admin), leaves unread notification dots impossible to clear from the header, and makes sidebar navigation feel sluggish.
- **Recommended fix:** Render `FloatingChatbot` only on public marketing & client dashboard routes (exclude `/login`, `/register`, `/payment`, `/admin/*`, `/nutritionist/*`); reduce sidebar hover-open delay to `250ms–350ms` (with a clear pin toggle); and wire `NotificationDropdown` clicks to mark-as-read + navigate to the target item.
- **Evidence:** `app/layout.tsx:57`; **Screenshot #6**; `Sidebar.tsx:47` (`const HOVER_OPEN_DELAY_MS = 1500`); `NotificationDropdown.tsx:108`.

**[ADD-06] *(15.5 Typography & Spacing)* 35 font sizes (72 sub-12px hits), 4 broken font classes, and unloaded system `font-serif`** · Severity: High · Confidence: Confirmed · Effort: S
- **Where:** 72 sub-12px occurrences (`text-[9px]` ×2, `text-[9.5px]` ×1, `text-[10px]` ×62, `text-[11px]` ×8 across `AIMealConfirmationModal`, `invoices`, `earnings`, `CalorieDailySummary`, `admin/plans`, `services`, `PrivacyPolicy`, `Sidebar`, `NotificationDropdown`, `aidetection`, etc.); 4 undefined font classes (`font-headline` ×9, `font-syne` ×3, `font-body` ×2, `font-display` ×1); 13× `font-serif` (`SingleMarketPlacePlanComponent`, `scheduleconsultation`) falling back to unstyled system Times/Georgia; 33× arbitrary `font-[Syne]` instead of `var(--font-syne)`.
- **What's wrong (plain language):** Font sizes splinter into **35 different classes**, including 72 labels shrunk down to microscopic `9px–11px` (even form labels inside `AIMealConfirmationModal`!). Four font classes (`font-headline`, `font-syne`, `font-body`, `font-display`) aren't defined in `globals.css` at all, and two pages unexpectedly switch to browser-default Times New Roman (`font-serif`) because no serif font is loaded!
- **Technical/design term:** Broken typographic scale, undefined font tokens, & micro-typography legibility failure (<12px).
- **Why it matters to users:** `10px` labels are exhausting to read (especially on mobile and for older users), and accidental Times New Roman on Marketplace detail & Consultation booking pages makes them look unstyled.
- **Recommended fix:** Map `--font-display: var(--font-syne), system-ui, sans-serif;` in `globals.css` `@theme inline`; replace all `font-[Syne]`, `font-headline`, `font-syne`, `font-display`, and `font-serif` usages with `font-display` (headings) and `font-sans` (body); and establish a strict `12px` (`text-xs`) floor across the entire app (using `14px`/`text-sm` minimum for form labels and body copy).
- **Evidence:** Automated font scan (Section 3.3C); `app/layout.tsx:8-18` vs `globals.css:72` (only `--font-sans` mapped).

**[ADD-07] *(15.6 Interaction Patterns)* Conflicting modal backdrops, `z-50` modal stacking, artificial chat delay, and uncleaned timers** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** 4 modal backdrop variants (`bg-black/50`, `bg-black/60 backdrop-blur-md`, `bg-background/80 backdrop-blur-sm`, `bg-black/50` no blur); `admin/users/page.tsx:257` + `:520` (AlertDialog opens on top of hand-rolled modal both at `z-50`!); `FloatingChatbot.tsx:73-95` (artificial 20–60ms/word typing delay with no unmount cleanup); `ReviewModal.tsx:48` (uncleaned 3s `setTimeout`); `GenericDropdown.tsx:58` (`z-20` clips behind sticky elements); `navbar.tsx:221,342` (HeadlessUI Popover doesn't close on same-page hash link click).
- **What's wrong (plain language):** Modals look and behave differently everywhere; Admin Users stacks a confirmation dialog on top of a hand-rolled modal at the exact same z-index; the chatbot purposefully slows down an already-finished API response word by word; and clicking a Services dropdown anchor while already on `/services` leaves the dropdown stuck open over the page.
- **Technical/design term:** Layering/z-index conflicts, modal-on-modal anti-pattern, & uncleaned async side effects.
- **Why it matters to users:** Creates sluggish, glitchy interactions and potential z-index overlap traps.
- **Recommended fix:** Standardize all modals on Radix `<Dialog>` (consistent `bg-black/50 backdrop-blur-xs`), replace modal-on-modal in `admin/users` with an inline confirmation state or slide-over `<Sheet>` + `<AlertDialog>`, render chatbot responses immediately (or stream real tokens), clean up all `setTimeout`s in `useEffect`, and close nav popovers on click.
- **Evidence:** `FloatingChatbot.tsx:73-95`; `admin/users/page.tsx:257,520`; `ReviewModal.tsx:48`.

**[ADD-08] *(15.7 Perceived Performance)* 19 MB hero video, 1.3 MB login PNGs, 36 raw `<img>` tags, page-scraping loop, and double fetches** · Severity: High · Confidence: Confirmed · Effort: M
- **Where:** `public/branding/HeroVideo.mp4` (`19.0 MB`, `preload="auto"`, no `poster`); `public/branding/login-bg2.png` (`1.32 MB`), `login-bg3.png` (`1.30 MB`), `login-div2.png` (`1.22 MB`), `login-div3.png` (`1.30 MB`); **36 raw `<img>` tags** bypassing `next/image` (no automatic WebP/AVIF, no `width`/`height` causing CLS layout shift); `PlanMarketplace.tsx:331-379` (client loops through every paginated API page to scrape seasonal plans!); `client/calorie-tracker/history/page.tsx:258` (`profile` in `useEffect` deps fires double API fetch on every mount).
- **What's wrong (plain language):** Visiting `/` downloads a 19 MB video upfront, visiting `/login` downloads 2.5+ MB of uncompressed PNG backgrounds, 36 images skip Next.js image optimization and explicit dimensions (causing pages to jump as images load), and `/marketplace` hammers the backend in a loop across all pages just to find seasonal plans.
- **Technical/design term:** Unoptimized media payloads, Cumulative Layout Shift (CLS) risk, & N+1 client pagination scraping.
- **Why it matters to users:** Slow First Contentful Paint / Largest Contentful Paint, high mobile data usage, and visible layout shifts during browsing.
- **Recommended fix:** Compress hero & login assets to WebP/AVIF (`<200 KB` each) or compressed `<2 MB` video with poster; convert raw `<img>` tags to `next/image` (with `sizes` and `fill`/explicit dimensions); add a dedicated `?category=seasonal` backend query param; and remove `profile` from `history/page.tsx:258` deps.
- **Evidence:** File sizes in `frontend/public/branding/`; automated `raw-img-tag` scan (36 hits); `PlanMarketplace.tsx:331-379`; `calorie-tracker/history/page.tsx:258`.

**[ADD-09] *(15.8 Content & Microcopy)* Leaked developer jargon, forced `"Dr."` titles, `"14:00 PM"`, and always `"Good morning"`** · Severity: Medium · Confidence: Confirmed · Effort: S
- **Where:** Developer jargon in UI: `marketplace-plans:405` & `patients:775` (`"sent as the backend \`cover_image\` multipart field"`), `schedule:511` (`"Manage your recurring temporal arrays for booking slots."`), `schedule:733` (`"transition the status to 'notified'"`), `NutritionistRegistrationForm:140` (`"Please add at least one language ID"`), `payment.tsx:1032-1060` (backend jargon); Misleading copy: `lib/utils.ts:26` (automatically prepends `"Dr. {lastName}"` to **every** nutritionist regardless of doctorate!), `client/page:254` & `nutritionist/page:214` (hardcodes `"Good morning"` 24 hours a day!), `scheduleconsultation.tsx:505` (`"14:00 PM"`), `consultations.tsx:46` (`"consultation!."`), `client/invoices:127,340` (`.replace("_", " ")` leaves 2nd underscore intact!).
- **What's wrong (plain language):** Technical programmer language leaks directly into user screens (`"temporal arrays"`, `"multipart field"`, `"language ID"`), every nutritionist is automatically called `"Dr."` even if they are not a medical doctor, the dashboard greets you with `"Good morning"` at midnight, and 2:00 PM displays as `"14:00 PM"`.
- **Technical/design term:** Implementation-leakage microcopy & localization/formatting defects.
- **Why it matters to users:** Calling non-doctoral nutritionists `"Dr."` is a clinical/legal misrepresentation risk; programmer jargon confuses everyday users.
- **Recommended fix:** Rewrite all developer copy into plain user language; remove automatic `"Dr."` prepending from `formatNutritionistName` (use a verified title field if applicable); compute time-of-day greeting dynamically (`Good morning/afternoon/evening`); fix 12h/24h time formatting; and use `.replaceAll("_", " ")`.
- **Evidence:** `lib/utils.ts:12-27`; `nutritionist/schedule/page.tsx:511,733`; `scheduleconsultation.tsx:505`; `client/page.tsx:254`.

**[ADD-10] *(15.9 Trust, Auth & Safety UX)* Broken Turnstile login, missing Forgot Password, PDF receipt XSS & wrong labels, and false payment claims** · Severity: Critical · Confidence: Confirmed · Effort: M
- **Where:** `src/app/api/auth/login/route.ts:22,34-44` vs `src/components/auth/login.tsx:86-89`; missing Forgot/Reset Password route across entire app; `src/lib/pdfReceipt.ts:176-181,200,208,212,227,250`; `src/components/subscription/subscription.tsx:94` (claims `"Apple Pay and Google Pay"` accepted when only Stripe `CardElement` exists); `navbar.tsx:533-539` (unawaited mobile logout race condition); `proxy.ts:54-63` (logged-in users not redirected away from `/login`).
- **What's wrong (plain language):**
  1. The login backend route (`api/auth/login/route.ts`) rejects logins without a valid Cloudflare `turnstile_token` when Turnstile is enabled in production — yet `login.tsx` **never renders a Turnstile widget and never sends a token**, completely blocking all logins!
  2. There is **no "Forgot password?" link or password reset flow anywhere** in the product (locked-out users have zero recovery path) and no `"Remember me"` option.
  3. `pdfReceipt.ts` builds receipt HTML using **raw unescaped template-string interpolation** (`clientName`, `itemName`, `transactionRef`, `nutritionistName`), creating an **XSS injection vector** inside the print popup, AND checks `item_type === "CONSULTATION"` while real invoices use `"consultation_advice"` / `"consultation_custom"` — printing the wrong product name (`"Personalized Dietary Plan"`) on consultation receipts!
  4. The Subscription FAQ falsely promises Apple Pay and Google Pay.
- **Technical/design term:** Broken bot-protection handshake, missing account-recovery UX, client-side HTML injection (XSS), & inaccurate payment disclosures.
- **Why it matters to users:** Blocks production logins, strands anyone who forgets their password, introduces a security vulnerability on receipts, and misleads buyers on payment methods.
- **Recommended fix:** Mount the Turnstile widget in `login.tsx` and send `turnstile_token`; build `/forgot-password` & `/reset-password`; HTML-escape every interpolated field in `pdfReceipt.ts` and fix `item_type.toLowerCase().includes("consultation")`; update FAQ payment copy (or upgrade to Stripe `PaymentElement` to actually support Apple/Google Pay); and `await clearAuthSession(true)` before navigating on mobile logout.
- **Evidence:** `api/auth/login/route.ts:34-44` vs `auth/login.tsx:86-89`; `lib/pdfReceipt.ts:176-181,200-227`; `subscription.tsx:94`.

**[ADD-11] *(15.10 Responsiveness Beyond Phones, Print & Theming)* Missing print CSS on Invoices, popup-blocked PDF downloads, and ultra-wide full-bleed tables** · Severity: Medium · Confidence: Confirmed · Effort: M
- **Where:** `client/invoices/page.tsx` & `nutritionist/earnings/page.tsx` (0 `print:` / `@media print` rules); `lib/pdfReceipt.ts:10,164` (`window.open` popup); `nutritionist/consultations:168`, `patients:379`, `marketplace-plans:209` (no `max-w-*` on ultra-wide monitors); `nutritionist/schedule:290` & `profile:142` (left-aligned without `mx-auto` on 1440px+ screens).
- **What's wrong (plain language):** Pressing Ctrl+P on `/client/invoices` prints the entire dashboard sidebar and dark modal backdrop instead of a clean receipt; clicking `"Download PDF"` opens a browser popup (`window.open`) which mobile Safari and strict browsers block instead of downloading a real PDF file. On wide desktop monitors (1440px–2560px), three Nutritionist tables stretch awkwardly edge-to-edge while Schedule and Profile hug the left side of the screen.
- **Technical/design term:** Missing print stylesheet, popup-dependent document export, & unbounded ultra-wide measure.
- **Why it matters to users:** Users cannot reliably save or print receipts on mobile, and desktop layouts look unbalanced on large displays.
- **Recommended fix:** Generate real downloadable PDFs (server-side or client blob) instead of `window.open` popups (or add clean `@media print` rules hiding sidebar/header/backdrop), and enforce `max-w-[1240px] mx-auto` globally inside the dashboard shell.
- **Evidence:** `lib/pdfReceipt.ts:10,164`; `nutritionist/consultations/page.tsx:168`; `nutritionist/schedule/page.tsx:290`.

---

## 5. Proposed Design Standard

To make the entire platform feel like **one cohesive, trustworthy health product**, adopt the following minimal, WCAG 2.2 AA–verified foundation before touching individual pages.

### 5.1 Canonical Design Tokens (`src/app/globals.css`)

> **Theme Strategy Recommendation:** Consolidate from 3 half-maintained themes (`light`, `dark`, `special`) down to **2 complete themes**: **Light** (crisp clinical daytime UI) and **Dark** (your signature deep-teal `#03171C` / `#0B2830` + `#3DDC97` mint brand identity). Eliminating the split between `dark` and `special` cuts theme maintenance by a third and removes the jarring theme cliff between `/` and the rest of the app.

#### Canonical Color Tokens (All Text/UI Pairs Verified ≥ WCAG 2.2 AA)

| Semantic Token | Light Theme | Dark Theme (Brand Teal) | Usage Rule |
|---|---|---|---|
| `--background` | `#F8FAFC` | `#03171C` | Page canvas |
| `--card` / `--popover` | `#FFFFFF` | `#0B2830` | Elevated surfaces, cards, modals, menus |
| `--muted` / `--secondary` | `#F1F5F9` | `#123640` | Subtle surface fills, skeletons, table headers |
| `--foreground` | `#0F172A` (17.9:1 on card) | `#F1F5F9` (14.1:1 on card) | Primary headings and body text |
| `--muted-foreground` | `#475569` (7.5:1 on card) | `#9BB5BC` (6.8:1 on card) | Captions, metadata, placeholders |
| `--primary` | `#047857` (5.48:1 w/ `#FFF`) | `#3DDC97` (10.6:1 w/ `#021B14`) | Primary actions, active nav, links |
| `--primary-foreground` | `#FFFFFF` | `#021B14` | Text on `--primary` (NEVER white on `#3DDC97`!) |
| `--accent` | `#ECFDF5` | `#13444D` | Soft tinted hover/selected background |
| `--accent-foreground` | `#065F46` (7.4:1 on accent) | `#6EE7B7` (8.1:1 on accent) | Text/icons inside tinted accent pills |
| `--destructive` | `#DC2626` (4.83:1 w/ `#FFF`) | `#EF4444` (w/ `#FFFFFF` ≥ 4.5:1 on `#B91C1C` btn) | Errors, delete/cancel actions |
| `--warning` *(new)* | `#B45309` (bg `#FEF3C7`) | `#FBBF24` (bg `#451A03`) | Pending approvals, warnings, alerts |
| `--success` *(new)* | `#047857` (bg `#ECFDF5`) | `#34D399` (bg `#064E3B`) | Verified, completed, paid statuses |
| `--border` | `#CBD5E1` | `#1D4B55` | Card/table/section 1px borders |
| `--input` | `#94A3B8` (3.0:1+ on `#FFF`) | `#386974` (3.1:1+ on `#0B2830`) | Form input boundaries (passes WCAG 1.4.11!) |
| `--ring` | `#047857` | `#3DDC97` | Keyboard `:focus-visible` outlines (`2px`) |
| Macro Tokens | Cal `#047857`, Pro `#0284C7`, Carbs `#EA580C`, Fat `#7C3AED` | Cal `#3DDC97`, Pro `#38BDF8`, Carbs `#FBBF24`, Fat `#C084FC` | Nutrition charts & macro bars only |

#### Canonical Radii, Borders, Shadows, Spacing & Type Scale

- **Border Radii (Strictly Monotonic — Fix `globals.css:60-62`!):**
  - `rounded-sm`: `6px` (checkboxes, inline code, tiny tags)
  - `rounded-md`: `8px` (buttons, inputs, selects, tabs)
  - `rounded-lg`: `12px` (dropdown menus, callouts, inner nested panels)
  - `rounded-xl`: `16px` (cards, modals, drawers)
  - `rounded-full`: `9999px` (avatars, status pills, icon buttons)
  - *Rule:* Never use arbitrary `rounded-[14px]`, `[28px]`, `[32px]`, `[44px]`. Inner radius must always be smaller than outer radius (`rounded-md` inside `rounded-xl`).
- **Borders:** `1px solid var(--border)` default; `1px solid var(--input)` inputs; `border-dashed` reserved exclusively for real drag-and-drop zones and empty states. Zero decorative `border-l-4` / top gradient strips.
- **Shadows (3 levels only):** `shadow-xs` (cards/buttons), `shadow-md` (popovers/dropdowns/sticky bar), `shadow-xl` (modals/sheets). Zero colored neon glow shadows.
- **Spacing Scale:** Strict 4px/8px grid (`gap-2` 8px tight, `gap-4` 16px default, `gap-6` 24px card/section rhythm, `p-6` card padding, `max-w-[1240px] mx-auto` page container). Zero arbitrary `mt-[18px]` / `pt-[26px]`.
- **Typography Scale (2 font families only):**
  - `--font-display`: `var(--font-syne), system-ui, sans-serif` (Hero & `h1`/`h2` marketing headings only)
  - `--font-sans`: `var(--font-space-grotesk), system-ui, sans-serif` (All UI, dashboards, body, forms)
  - Scale: Display `text-4xl`/`text-5xl` (36–48px) · Page `h1` `text-2xl md:text-3xl` (24–30px) · Section `h2` `text-lg md:text-xl` (18–20px) · Body `text-sm md:text-base` (14–16px; **16px mobile on all inputs!**) · Caption/Badge floor `text-xs` (**12px hard floor — zero 9px–11px text!**).

### 5.2 One-True Core Components Specification

1. **Button (`ui/Button.tsx`):** Variants `default` (primary), `secondary`, `outline`, `ghost`, `destructive`, `link`. Sizes `sm` (`h-8`), `default` (`h-10`, `h-11` on mobile touch), `lg` (`h-11 px-6`), `icon` (`size-10`, min `44px` hit target on mobile). Radius `rounded-md` (8px). **`isLoading` renders `<Loader2 className="animate-spin" />` *beside* `{children}`** so width never collapses. Always use `asChild` when wrapping `<Link>`.
2. **Card (`ui/Card.tsx`):** Single surface (`rounded-xl border border-border bg-card text-card-foreground shadow-xs`). No top gradient strips, no left colored bars, no hover translate unless the entire card is a semantic `<Link>`/`<button>`.
3. **Input / Select / Textarea (`ui/Input.tsx`, `ui/select.tsx`, `ui/textarea.tsx`):** Unified `h-10` (40px) desktop / `h-11` (44px) mobile, `rounded-md` (8px), `border-input`, `text-base md:text-sm`, paired with mandatory `<Label htmlFor>` + inline `<FieldError>` (`role="alert"`) + `autoComplete`/`inputMode`. **Delete `GenericDropdown.tsx`.**
4. **Modal & Confirm Dialog (`ui/dialog.tsx`, `ui/alert-dialog.tsx`, `ui/sheet.tsx`):** Every modal uses Radix `<Dialog>` (`bg-black/50 backdrop-blur-xs`, `rounded-xl`, `max-h-[90dvh] overflow-y-auto`, Escape + focus trap + scroll lock + labeled close button). Every destructive action uses a shared `<ConfirmDialog>` built on Radix `<AlertDialog>` naming the exact target item, with a specific destructive button label (`"Delete meal plan"`) and `isLoading` lock until the request completes.
5. **Toast (`sonner`):** Single `<Toaster position="bottom-right" richColors closeButton />` (keeping top-right header controls unobstructed). Used strictly for action results (success, error via `getUserFacingErrorMessage`, optional `"Undo"` button). Never fake `"demo mode"` success toasts.
6. **FileUploader (`ui/FileUploadDropzone.tsx` — *new*):** One shared component with variants `card` (meals/plans/certs), `avatar` (profiles/registration), and `inline` (community posts). Features: real drag-and-drop with drag-over highlight & page drop-prevention, `sr-only` keyboard-focusable input, visible accepted types & max size upfront, client MIME + byte-size check, instant `ObjectURL` preview (with cleanup) or PDF card, explicit `"Remove"` button that resets `inputRef.current.value = ""`, Axios upload progress `%`, clipboard paste option, and `aria-live="polite"` status announcements.
7. **PageHeader (`dashboard/shared/PageHeader.tsx` — *new*):** Renders breadcrumb trail (for nested routes), single `<h1>` (`text-2xl md:text-3xl font-bold`), optional concise subtitle, and right-aligned single primary action slot — eliminating duplicate titles in `DashboardHeader`.
8. **States (`ui/EmptyState.tsx`, `ui/ErrorState.tsx`, `ui/TableSkeleton.tsx` — *new*):**
   - `EmptyState`: Neutral muted icon, 1-line title, 1-line next-step explanation, and optional primary CTA button.
   - `ErrorState`: Destructive-tinted icon, human-readable message from `getUserFacingErrorMessage`, and mandatory `"Try again"` button.
   - `TableSkeleton`: Neutral `bg-muted` pulsing rows matching column count (never mint green, never raw `"Loading..."` text).

---

## 6. Fix Roadmap (Foundations First)

### Phase A — Quick Wins (Under 1 Hour Each, Immediate Impact)

1. **Fix `globals.css` foundations:** Restore monotonic `--radius-sm/md/lg` (`6px/8px/12px`), fix Light `--primary` (`#047857`), `--destructive` (`#DC2626`), `--accent-foreground` (`#065F46`), `--input` contrast, map `--font-display: var(--font-syne)`, add `scroll-margin-top: 6rem`, and remove global `*::-webkit-scrollbar { display: none; }` (`[TOK-01]`, `[TOK-02]`, `[ADD-03]`, `[ADD-06]`).
2. **Fix `/services` invisible CTAs & `Button.tsx` `isLoading` collapse:** Add `bg-button-primary` fallback to `@utility bg-btn-primary` (or swap to `<Button>`) and keep `{children}` visible beside `<Loader2 />` in `Button.tsx:71` (`[COH-01]`, `[COH-04]`).
3. **Kill production mock leaks & deceptive demo toasts:** Fix `hasNetworkError` in `nutritionist/service.ts:235-237` (remove `mocks.ts` fallback), remove `"Dr. Sarah Smith"` (`client/consultations`), remove fake notifications (`SettingsPanel`), and replace `"saved in demo mode"` catches in both Support pages with honest `toast.error` preserving typed input (`[PLC-01]`).
4. **Fix P0 runtime crashes, deadlocks & record-overwriting bugs:** Add `finally { setCheckoutPlan(null) }` in `subscription.tsx:58-75`; guard `PaymentFormInner` behind `stripePromise` in `payment.tsx:997`; call `resetForm()` on modal/builder close in `admin/blog:190` & `marketplace-plans:284`; remove `error` from `fetchContent` deps in `meal-plans/[id]:136`; handle 400/404 as errors in `meal-plans/[id]:160,183`; update `selectedUser` on ban in `admin/users:496`; fix `schedule/page.tsx:128` `cancelled` status mapping (`[ACT-02]`, `[FLW-03]`).
5. **Fix broken links, typos & security quick fixes:** Fix `privacypolicy/page.tsx:1` (`"use clint"`), `navbar.tsx:527` (`high_admin` → `admin`), `proxy.ts:72` (preserve `?next=`), `not-found.tsx:25` (`/contact`), `footer.tsx` (`/tos`, `/support`), `content.tsx:64` (`marketplace.png`), `SingleBlogPostPageComponent.tsx:13` (broken image URL), `pdfReceipt.ts:176-227` (HTML-escape XSS + fix consultation label), `client/meal-plans:86` (`/marketplace`), `payment.tsx:658` (route post-payment `"Continue"` to client dashboard), `payment.tsx:53` (Stripe CardElement theme color), and `blogpage.tsx:65` (`md:sticky`) (`[NAV-01]`, `[NAV-03]`, `[NAV-06]`, `[MOB-02]`, `[ADD-10]`).
6. **Unblock rejected nutritionists & remove dead UI:** Allowlist `/nutritionist/support`, `/profile`, `/settings` in `nutritionist/layout.tsx`; move DevTools to `left-6`; fix `admin/moderation:148` stub skeleton; fix `marketplace-plans:252` `colSpan={7}`; remove `testimonials.tsx`, `features.tsx`, `hero-section.tsx`, and unused `public/` starter SVGs; fix `StepReview.tsx:105` `peer hidden` → `peer sr-only`; fix `client/consultations:166` UTC date parse (`[NAV-02]`, `[DSH-05]`, `[PLC-03]`, `[RED-04]`).

### Phase B — Medium Effort (Half-Day to 2 Days Each, Core System Layer)

7. **Build & adopt `<ConfirmDialog>`, `<PageHeader>`, `<StatusBadge>`, `<EmptyState>`, `<ErrorState>`, and `formatters.ts`:** Add confirmation + loading + double-submit protection to all 11 unconfirmed destructive actions and replace all 3 `window.confirm()` dialogs; unify brand name (`BRAND_NAME`), dates, currency, and badges across all 47 routes; add `error.tsx`/`global-error.tsx` and per-page `metadata` (`[ACT-01]`, `[ACT-03]`, `[ACT-04]`, `[DSH-01]`, `[DSH-04]`, `[PLC-05]`, `[PLC-06]`, `[ADD-01]`).
8. **Replace all 17 hand-rolled modals & `GenericDropdown` with Radix primitives:** Migrate every custom `fixed inset-0` overlay to `ui/dialog.tsx` / `ui/alert-dialog.tsx` and replace `GenericDropdown` + custom `<li onClick>` dropdowns with `ui/select.tsx`; fix all nested `<main>` landmarks, `<a><button>` nests, `aria-label`s, `<Label htmlFor>` associations, and `autoComplete`/`inputMode` (`[COH-03]`, `[ADD-02]`, `[ADD-04]`).
9. **Build & adopt one shared `<FileUploadDropzone />` across all 9 upload surfaces:** Adds true drag-and-drop + page drop protection, instant live previews (fixing Calorie Tracker & Profiles), PDF support for certificates, upfront rules & MIME checks, clean reset on Remove, and keyboard accessibility (`[UPL-01]`–`[UPF-04]`).
10. **Fix Auth, AI Calorie Tracker & Meal Plan flows end-to-end:** Wire Turnstile widget into `login.tsx` + build Forgot/Reset Password; stabilize `useAICalorieTracker` callback refs (fixing abort loop), add `"Resume Review"` banner, fix mass-edit macro recalculation, deep-link `?tab=ai`, and add logged-meal edit/delete; fix multi-snack rendering in `meal-plans/[id]`; replace hardcoded hexes on `/about` & `/privacypolicy` and remove colored card strips & AI-slop tropes (`[FLW-02]`, `[FLW-03]`, `[ADD-10]`, `[SLP-01]`–`[SLP-04]`, `[TOK-03]`).
11. **Fix critical mobile screens & navigation shell:** Build mobile Day Switcher + Agenda view for `/nutritionist/schedule` (fixing blank mobile calendar); fix `admin/plans` (`w-[480px]`), `admin/users` (496px filter), `SettingsPanel` tab bar, `FloatingChatbot` mobile bottom sheet + route scoping; add stacked mobile cards for top tables; consolidate to one `FooterSection` & `(public)/layout.tsx`; unify `navbar.tsx` to one persistent `sticky` header on `lucide-react` + Radix with active-state highlighting and permanent Login button (`[MOB-01]`, `[MOB-03]`, `[MOB-04]`, `[RED-02]`, `[NAV-05]`, `[LND-02]`).

### Phase C — Larger Redesigns (2–5 Days Each, Architectural Payoff)

12. **Redesign the Main Landing Page (`/`) without scroll-hijacking:** Remove `SmoothScrolling` from `RootLayout`, remove the 6,300px multi-directional pinned stack, remove `HeroGlTransition` WebGL + 4,900px video scrub, compress/replace the 19 MB `HeroVideo.mp4` (removing the `Veo` watermark), make interactive food scanning tap/keyboard accessible, fetch real verified experts, and deliver a crisp ~4,000px vertical narrative (`[LND-01]`–`[LND-07]`, `[ADD-08]`).
13. **Decompose the monolithic "god pages" into clean sub-routes:** Split `nutritionist/patients` (1,116L) into `/patients` + `/patients/[clientId]` tabs + shared `<MealPlanBuilder>` with sticky clinical reference drawer; split `payment.tsx` (1,077L); unify Nutritionist `/schedule` (adding Prev/Next Week) and `/consultations`; unify duplicate `/community` & `/client/community` and `/subscription` & `/client/subscription` (adding real subscription cancellation/management); add pagination & server-side search to Marketplace and Admin tables (`[DEN-01]`–`[DEN-05]`, `[RED-01]`, `[FLW-04]`–`[FLW-06]`).
14. **Streamline Client & Nutritionist Onboarding Wizards:** Compress Client Sign Up from 10 steps → 4 steps with draft persistence, clickable Review jump-back, `goalCustom` support, and automatic login; turn Nutritionist Registration from a 12-field wall into a guided 3-step wizard routing cleanly to `/register/pending` (`[FLW-01]`, `[FLW-06]`).

---

## 7. Unverified Items

The following items were flagged during static code analysis as **Suspected** or depend on live authenticated backend/hardware behavior that was out of scope for a read-only audit without real credentials or destructive mutations:

| Item | Related Finding(s) | Why Unverified | How to Confirm |
|---|---|---|---|
| **Landing page animation frame rate, scrub smoothness & `whileInView` trigger timing** | `[LND-01]`, `[LND-03]`, `[LND-06]` | Static screenshots capture frozen moments and cannot measure scroll jank, Lenis wheel-capture conflicts inside nested scrollable panels, or Framer Motion `whileInView` misfiring during GSAP horizontal slides. | Scroll `/` manually at 1440×900 and 1366×768 with Chrome DevTools Performance HUD enabled, toggling `prefers-reduced-motion` and expanding FAQ accordions inside the pinned stack. |
| **Authenticated dashboard visual rendering & responsive overflow at 390×844** | `[MOB-01]`, `[MOB-03]`, `[MOB-04]`, `[DSH-01]`–`[DSH-05]` | All 27 Admin, Client, and Nutritionist pages are auth-gated by `proxy.ts` and require live Django/Redis sessions; per Hard Rules #7 and the Screenshot Policy, no accounts were created or logged into. Code proves structural defects (`hidden md:block`, `w-[480px]`, `fixed bottom-6 right-6`), while exact visual overlap of dynamic data rows remains uncaptured visually. | Sign into staging test accounts (1 Client, 1 Nutritionist, 1 High Admin) and inspect `/nutritionist/schedule`, `/nutritionist/patients`, `/admin/plans`, `/admin/users`, and `/client/invoices` at 1440×900 and 390×844 across Light and Dark modes. |
| **Live Stripe `CardElement` contrast & 3DS / expired-session flows** | `[COH-02]`, `[ACT-02]`, `[ADD-10]` | `/payment` requires a real `checkout_id` from a logged-in checkout session; `#1e293b` card text on dark background is confirmed in code (`payment.tsx:53`), but the Stripe iframe's rendered contrast depends on active `[data-theme]` at runtime. | Initiate a Stripe test-mode checkout in both Light and Dark themes and inspect typed card numbers and invalid-publishable-key fallback. |
| **Live AI Calorie Tracker polling abort behavior under real worker latency** | `[FLW-02]`, `[UPF-02]` | The unstable `useEffect` dependency chain (`calorie-tracker/page.tsx:173` → `useAICalorieTracker.ts:250-298`) is confirmed in code; exact server-side impact (duplicate `/ai/active/` calls or aborted uploads under real Redis worker latency) should be traced in DevTools Network tab. | Upload a test meal photo while watching the Network tab on `/client/calorie-tracker` to verify aborted XHR requests on every 1-second elapsed tick. |
| **Physical iOS Safari auto-zoom, safe-area insets, & popup blocker behavior** | `[MOB-06]`, `[MOB-07]`, `[ADD-11]` | Headless Chromium on Windows cannot emulate real iOS Safari `<16px` input auto-zoom, virtual keyboard occlusion, notch safe-area insets, or mobile Safari blocking `window.open()` on `pdfReceipt.ts`. | Test `/client/profile`, `/client/calorie-tracker/history`, `/client/invoices` (Download PDF), and `/login` on a physical iPhone (iOS Safari). |
| **Actual Turnstile enforcement on `/api/auth/login` in production** | `[ADD-10]` | `api/auth/login/route.ts:34-44` enforces `turnstile_token` conditionally when `TURNSTILE_SECRET_KEY` is configured in the environment (which we did not read per privacy/read-only rules). | Check staging/production env config for `TURNSTILE_SECRET_KEY` and attempt a test login via `/login`. |
| **Backend endpoint support for missing CRUD controls** | `[ACT-06]`, `[FLW-05]` | Confirmed absent from frontend UI (meal delete/edit, subscription cancel, server-side marketplace search, seasonal filter param, remove cover image, nutritionist payout request), but backend Django endpoints were outside audit scope. | Check `backend/nutriplatform/` URLs/views to see which endpoints already exist vs need backend additions before wiring UI. |
