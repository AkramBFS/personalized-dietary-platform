# SVMB Frontend UI/UX Implementation Report

**Branch:** `dev2` (11 logical commits, not pushed)  
**Scope:** `frontend/` implementation based on `UI-UX-AUDIT.md` and the 5 overriding Owner Decisions  
**API Contract Policy:** Frozen — zero backend files modified, zero endpoints or request/response schemas altered

---

## 1. Summary of Changes by Area

### 1.1 Foundations, Brand Unification & Shared Primitives (`c32dc96b`)
- **Single Brand (`SVMB`):** Replaced all user-facing occurrences of `Dieton`, `NutriPlatform`, `NutriBot`, and lowercase `svmb.` across `public/branding/logo.svg`, `logo2.svg`, `layout/logo.tsx`, root & per-route metadata, checkout copy, chatbot (`SVMB Assistant`), PDF receipts/statements, alt/aria labels, and `frontend/README.md`. Centralized brand and preserved contact constants in `frontend/src/lib/brand.ts`. Migrated local session key `"dieton_user"` → `"svmb_user"` with backward-compatible read fallback so existing sessions stay intact.
- **Design System (`frontend/src/app/globals.css`):** Fixed inverted radius scale (`--radius-sm/md/lg` monotonic), repaired `@utility bg-btn-primary` cascade so CTAs render legibly in Light mode, aligned WCAG 2.2 AA contrast tokens across all three themes (`light`, `dark`, `special`), added adaptive `--brand` / `--brand-foreground`, `--warning`, `--success`, `--font-display` (mapping `Syne`), restored thin subtle scrollbars (replacing `*::-webkit-scrollbar { display: none }`), and added `@media print` rules.
- **Shared Formatters, Hooks & Security:** Added `frontend/src/lib/formatters.ts` (`formatCurrency`, `formatDate`, `formatDateTime`, `formatTimeString`, `formatSnakeLabel`, `getTimeOfDayGreeting`), `frontend/src/hooks/useUnsavedChangesGuard.ts`, removed automatic `"Dr."` prepending in `frontend/src/lib/utils.ts`, HTML-escaped all interpolated receipt fields and fixed consultation item detection in `frontend/src/lib/pdfReceipt.ts`.
- **Canonical Shared UI Primitives:** Upgraded `Button` (loading spinner without text collapse), `Card`, `Input`, `Textarea`, `Select`, `Tabs`, `Dialog`, `AlertDialog`, `Skeleton`, `Badge`, and `ThemeToggle`. Added `ConfirmDialog`, `FileUploadDropzone`, `StatusBadge`, `EmptyState`, `ErrorState`, `TableSkeletonRows`/`CardListSkeleton`, `PaginationControls`, `PageHeader`, and `MotionProvider` (`<MotionConfig reducedMotion="user">`).
- **App Boundaries & Dead Code Removal:** Added `app/error.tsx` and `app/global-error.tsx`, fixed `app/not-found.tsx` (contrast + valid recovery links) and `app/(main)/loading.tsx` (reduced-motion safe), wrapped `SmoothScrolling.tsx` with `prefers-reduced-motion` guard, and deleted 10 zero-import dead components and 21 unused `public/` assets (~12.8 MB).

### 1.2 Navigation Shell, Footer, Chatbot & Dashboard Layouts (`0431af8b`)
- **Persistent Navbar (`navbar.tsx`):** Migrated off `@headlessui/react` and `@heroicons/react` to Radix `DropdownMenu` + `Sheet` + `lucide-react`. Stays reachable over the hero scroll, preserves Login and Sign Up on scroll, displays active route state, updates Services dropdown to all 5 dedicated service routes, maps `high_admin` → `/admin` on mobile, and awaits logout before redirect.
- **Unified Footer & Legal Routes:** Removed duplicate `footer2.tsx`, kept one non-sticky `footer.tsx` with real routes only (removed dead newsletter stub and `href="#"` social icons), added `/terms`, and wired redirects `/tos` → `/terms`, `/support` → `/faq`, and `/contact` → `/faq`.
- **Scoped Chatbot (`FloatingChatbot.tsx`):** Rebranded to `SVMB Assistant`, hidden on focused auth, checkout, admin, and nutritionist routes, added accessible triggers and Escape-key close, and removed artificial typing delay.
- **Dashboard Shell (`client`, `nutritionist`, `admin`):** Reduced sidebar hover delay, added `MobileBottomNav` across all three role dashboards, deduplicated header titles so each page renders one `<PageHeader>`, fixed `NotificationDropdown` click handling, removed fake demo notifications from `SettingsPanel`, and allowlisted `/nutritionist/support`, `/nutritionist/profile`, and `/nutritionist/settings` past the practitioner approval gate so pending/rejected nutritionists are never trapped.

### 1.3 Landing Page (`599269a3`, `b2816052`)
- **Section 1 Kept & Improved (`aidetection.tsx`):** Preserved the ~5,000px scroll-to-play video and interactive layered burger with hoverable/highlightable SVG masks and nutrient cards. Added clean poster frame (`/branding/final-frame.jpeg`, replacing the HUD-baked PNG), loading feedback, click/tap pinning + keyboard `Tab`/`Enter`/`Space`/`Escape` access + mobile layer selector pills, computed macro percentages (replacing hardcoded `70%/45%/30%` bars and fake sci-fi telemetry), WCAG AA mint contrast on Light mode, full `prefers-reduced-motion` static interactive mode, and eliminated the exit gap.
- **Section 2 Kept & Cleaned (`content.tsx`):** Preserved the 3-card sliding feature showcase and certified nutritionist staff showcase; replaced `"Dr. Luke Atme"` and hardcoded experts with live `getNutritionists()` data (plus honest fallback state), fixed `marketplace.png` filename casing, and removed non-interactive `cursor-pointer` styling.
- **Post-Showcase Sections Redone:** Replaced the fragmented, overlapping lower sections and deleted `footer2.tsx`, `newsletter.tsx`, `HeroGlTransition.tsx`, `HeroBleedBridge.tsx`, and `heroGlStore.ts` with a clean, single-direction vertical flow (detailed in Section 3.1).

### 1.4 Services Restructure (`985e72ea`)
- Split the monolithic `/services` page into a clean **Services Hub** plus dedicated pages per feature with shared header, footer, breadcrumbs, and cross-navigation (`ServicePageLayout`, `ServiceCrossNav`, `serviceData.ts`), folding existing `/consultations` and `/marketplace` in without duplication and adding legacy route and `#hash` redirects (detailed in Section 3.2).

### 1.5 Auth & Registration Wizards (`1c78e3a7`)
- **Login (`login.tsx`):** Unified branding (`SVMB account`), mounted Cloudflare Turnstile widget when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is configured and forwarded `turnstile_token`, preserved disabled submit when fields are empty (existing Playwright contract), added on-blur field validation, redirected already-signed-in users, and cleaned mobile layout.
- **10-Step Client Registration (`Registration-Flow.tsx` + `Step*.tsx`):** Preserved all 10 steps in exact order (Owner Decision #3). Added `sessionStorage` draft persistence (excluding passwords and files), `useUnsavedChangesGuard`, inline validation on Next click, clickable Edit links on Step 10 Review, keyboard-accessible `sr-only` Terms checkbox linking to `/terms` and `/privacypolicy`, Radix `<Select>` for country/language/diet, and `<FileUploadDropzone variant="avatar">` on Step 9.
- **Nutritionist Application (`NutritionistRegistrationForm.tsx`):** Unified 3-step flow with Radix `<Select>`, keyboard-accessible multi-language selector, `<FileUploadDropzone>` for profile photo (5 MB) and certification document (10 MB), aligned `lib/constants.ts` limits and plain-English messages, and fixed redirect to `/register/pending` on submission.

### 1.6 Public Content, Storefront, Consultations, Subscription & Payment (`d6686e10`, `f31b31bc`, `b2816052`)
- **Public Content (`About`, `PrivacyPolicy`, `FaqPage`, `blogpage`, `SingleBlogPostPageComponent`, `communitypage`):** Fixed `"use clint"` directive typo, eliminated nested `<main>` tags, added per-page `metadata`, removed all hardcoded hex colors and dead links/buttons/`placehold.co` boxes, replaced fake related articles with real blog posts, added mobile TOC selectors, migrated modals/confirmations to Radix `<Dialog>` and `<ConfirmDialog>`, and added guest sign-in CTA in Community.
- **Storefront & Consultations:** Converted Marketplace hero to a clean two-column split layout, wired `?tab=seasonal` and debounced price filters, folded `<ServiceCrossNav>` into Marketplace and Consultations, fixed dead `"View Providers"` button, migrated `NutritionistProfileModal` off `@headlessui/react` to Radix `<Dialog>` and removed fabricated `"50+"` count, wired Prev/Next week navigation and `formatTimeString` in `scheduleconsultation.tsx`, and added 401 login prompt + missing `?id=` empty state.
- **Subscription & Checkout (`subscription.tsx`, `payment.tsx`):** Fixed checkout loading deadlock (`finally`), wired `"Start Free"` → `/register`, computed savings percentage dynamically from live API pricing, corrected payment FAQ copy (removed false Apple Pay/Google Pay claims), removed forced dark theme on `/payment`, dynamically themed Stripe `CardElement`, prevented `<Elements>` crash when Stripe is unconfigured, branded to `SVMB Pro`, and added item-specific post-payment CTAs.

### 1.7 Client Dashboard & AI Calorie Tracker (`7037c711`)
- Overhauled all 12 client screens plus `useAICalorieTracker.ts`, `MealLoggingSection.tsx`, `AIMealConfirmationModal.tsx`, `CalorieDailySummary.tsx`, `ProgressChart.tsx`, `CalorieStats.tsx`, and `ReviewModal.tsx`:
  - Stabilized polling callbacks and preview URL refs in `useAICalorieTracker.ts` (eliminating render-triggered polling aborts), fixed mass-edit macro recalculation using per-gram ratios, kept `client/calorie-tracker/page.tsx` under 700 lines, added `?tab=ai|manual` query support, and added `"Resume Review"` banner when an AI result is ready.
  - Fixed double-fetch bug on Calorie History, removed duplicate bottom totals and empty meal cards on 0-meal days.
  - Fixed `error` dependency loop on `client/meal-plans/[id]`, rendered all snacks dynamically via `<MealPlanMealCard>`, showed honest errors on day-advance failures, added `<ConfirmDialog>`, rendered `plan_cover` on `client/meal-plans`.
  - Removed `"Dr. Sarah Smith"` mock fallback and `console.log` payload dumps from `client/consultations`, killed `"saved in demo mode"` fake toast on `client/support`, fixed silent delete bug on `client/community`, synced live pricing on `client/subscription`, deduplicated totals on `client/invoices`, and split `client/profile` into two clean Radix `<Tabs>`.

### 1.8 Nutritionist Dashboard (`d6d2ce83`)
- **Honest Service Layer (`lib/nutritionist/service.ts`):** Removed all silent `hasNetworkError` mock fallbacks across all 17 API functions so real errors propagate cleanly (while preserving `mocks.ts` and the explicit `NEXT_PUBLIC_USE_BACKEND_MOCKS=true` opt-in).
- **Shared Practitioner Components:** Extracted `ConsultationDetailDialog.tsx` (URL validation, clickable Join Meeting link, full scrollable notes, plain-English `"Link Sent"`/`"Completed"` badges, `<ConfirmDialog>` on Complete/Cancel) and `MealPlanBuilder.tsx` (shared across Custom Plans and Marketplace Plans, with Add/Remove Day tabs, mobile-safe ingredient rows, `<FileUploadDropzone>`, `useUnsavedChangesGuard`, and a sticky Clinical Reference sidebar in custom-plan mode).
- **Pages Overhauled:** Dynamic greeting + accurate last-7-days earnings chart + real upcoming session list on `nutritionist/page.tsx`; **mobile 7-day switcher + agenda cards**, week navigation, fixed `cancelled` status mapping (no longer mapped to green `finished`), working-hour validation, and holiday `<ConfirmDialog>` on `nutritionist/schedule`; real API columns & zero `0 kg` loading flash on `nutritionist/patients`; fixed edit-overwrite bug & `colSpan={7}` on `nutritionist/marketplace-plans`; removed fabricated `mockPayouts`, unified commission rate to backend `20%`, and distinct Gross vs. Net chart bars on `nutritionist/earnings`; replaced `GenericDropdown` with Radix `<Select>` and `<FileUploadDropzone>` on `nutritionist/profile`; killed fake demo-mode toast and fixed dead `href="#"` links on `nutritionist/support` (with honest `403` email fallback).

### 1.9 Admin Dashboard (`423c8897`)
- Overhauled all 9 admin screens and deleted `GenericDropdown.tsx`:
  - `admin/page.tsx`: Fixed stuck `"Loading statistics..."`, exposed real `pending_approvals` and `total_clients` counts, fixed `"Active Nutritionists"` link → `/admin/users?role=nutritionist`, replaced green check on pending counts with warning tone, removed permanently empty `Recent Activity` widget.
  - `admin/users/page.tsx`: Added `?role=` query param filtering (`<Suspense>`), fixed mobile filter overflow with Radix `<Select>`, added `<PaginationControls>`, tabbed Radix `<Dialog>`, fixed stale `selectedUser` state on Ban/Unban, added `<ConfirmDialog>` with loading guards, fixed `"Delete Permanent"` typo.
  - `admin/approvals/page.tsx`: Added error handling + `<ErrorState>`, empty state, `<ConfirmDialog>` on Approve/Reject, reset rejection reason on applicant switch, formatted nullable currency/years safely.
  - `admin/plans/page.tsx`: Fixed `w-[480px]` mobile tab overflow, extracted `<AdminPlansTable>` (bringing empty state and mobile cards to all 3 tabs), removed dead `Edit` buttons, guarded `plan_type`, added rejection-reason `<ConfirmDialog>`, replaced misused `<label>` tags with `<dl>/<dt>/<dd>`.
  - `admin/moderation/page.tsx`: Replaced literal `{/* Skeleton logic stays same... */}` comment with `<TableSkeletonRows>`, added status filters, `<ConfirmDialog>` on Delete, and semantic `<dl>/<dt>/<dd>`.
  - `admin/blog/page.tsx`: Fixed record-overwrite bug by resetting form state on close, added Write/Preview tabs and cover URL preview inside Radix `<Dialog>`, replaced `window.confirm` with `<ConfirmDialog>`.
  - `admin/subscriptions/page.tsx`: Replaced false `"local browser state"` notice with accurate live-server pricing notice, added dynamic annual savings preview and `<ConfirmDialog>` on Reset to Defaults.
  - `admin/inquiries/page.tsx`: Added status filters, Radix `<Dialog>`, response validation + double-submit guard, displayed recorded past responses, and reset draft when switching tickets.

### 1.10 Dependency & Dead-Code Cleanup (`0c76641b`)
- Deleted remaining dead scaffold files (`components/ai/message.tsx`, `shimmer.tsx`, `suggestion.tsx`, `components/ui/command.tsx`) and uninstalled **18 confirmed unused npm packages** (`@dnd-kit/core`, `@dnd-kit/modifiers`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `@headlessui/react`, `@heroicons/react`, `@hookform/resolvers`, `@tabler/icons-react`, `@tailwindplus/elements`, `@tanstack/react-table`, `ai`, `cmdk`, `nanoid`, `ogl`, `react-hook-form`, `streamdown`, `use-stick-to-bottom`, `vaul`).
- Resolved all 15 ESLint errors (React Compiler ref/purity/set-state-in-effect rules and `no-explicit-any`).

---

## 2. Audit Findings Intentionally Skipped or Adapted

| Audit Finding | Decision | Reason |
| :--- | :--- | :--- |
| **`[LND-01]`** Replace the ~5,000px scroll-to-play hero & layered burger | **Overridden (Owner Decision #4)** | Kept the scroll-to-play video and interactive SVG-masked burger experience intact; improved loading/poster, keyboard & touch pinning, mobile pills, reduced-motion mode, and contrast instead. |
| **`[FLW-01]`** Compress 10-step Client Registration into 4 steps | **Overridden (Owner Decision #3)** | Kept all 10 steps in exact order; improved progress clarity, `sessionStorage` draft persistence, inline validation, Review-step quick edit links, and accessible uploads. |
| **`[PLC-05]`** Rename old-brand email addresses to new domain | **Adapted (Owner Decision #1)** | Preserved `support@nutriplatform.com`, `support@nutriplatform.local`, and `privacy@svmb-app.com` intact rather than inventing unprovisioned domains; listed in Section 4 for the owner. |
| **`[TOK-01]`** Consolidate 3 themes (`light`, `dark`, `special`) into 2 | **Adapted** | Kept all 3 existing themes so existing user preferences aren't dropped, and fixed WCAG AA contrast tokens across all three. |
| **`[ADD-04]`** Keep `/login` Submit button enabled when fields are empty | **Adapted (Test Contract)** | Existing `e2e/auth-flow.spec.ts:17-22` explicitly asserts that the login submit button is disabled when empty. Preserved that behavior and added on-blur inline validation so users still get immediate feedback. |
| **`[RED-04]`** Delete `src/lib/nutritionist/mocks.ts` and `/dashboard` redirect | **Adapted (Test Contract)** | Existing `phase6.test.ts:23-30` imports `nutritionist/mocks.ts` directly and `phase6.test.ts:67-73` + `e2e/auth-flow.spec.ts:31-36` verify `/dashboard` role-based redirects. Kept both while removing all silent error-time mock fallbacks from `service.ts`. |
| **`[UPF-02]`** Remove `camera=()` from `Permissions-Policy` in `next.config.ts` | **Skipped (Test Contract)** | Existing `phase5_security.test.ts:77` asserts `Permissions-Policy` includes `camera=()`. Kept header untouched so security test invariants remain intact. |
| **`[NAV-03]`** Append `?next=` in `src/proxy.ts` unauthenticated redirects | **Skipped (Test Contract)** | Existing `phase5_security.test.ts:268` asserts exact redirect target `http://localhost:3000/login`. Preserved exact `proxy.ts` redirect URL while handling `?next=` safely inside `login.tsx` and logged-out purchase prompts. |
| **`[ACT-06]` / `[FLW-05]`** Add Forgot Password, Meal Edit/Delete, Subscription Cancel, Payouts, Admin Plan Edit | **Deferred (Owner Decision #2)** | Backend endpoints do not exist and API contracts are frozen. Removed dead/fake controls and documented every missing endpoint in Section 4. |
| **`[RED-02]`** Move public routes into a `(public)` route group | **Adapted** | Kept existing App Router paths untouched to avoid breaking route contracts/redirects while standardizing every public page to a single `<main>` and shared header/footer. |

---

## 3. Design & Structure Decisions

### 3.1 Landing Page Flow After the Two Kept Sections
After Section 1 (Hero video + interactive layered burger) and Section 2 (3 sliding feature cards + verified nutritionist staff showcase), the lower page was redesigned into **four deliberate, non-overlapping sections** with consistent spacing, calm scroll choreography, and zero fabricated statistics, testimonials, or fake newsletter boxes:

1. **How SVMB Works (`components/landing/HowItWorksSection.tsx`):** A structured 3-step horizontal progression (`Create Your Profile` → `Scan Meals or Follow a Plan` → `Meet Certified Nutritionists`) linking directly to `/register`, `/services/ai-calorie-estimation`, and `/consultations`, followed by a concise 5-service gateway grid linking to the new Services architecture.
2. **Simple, Transparent Pricing (`components/landing-subscription.tsx`):** Fetches live monthly and annual rates via `fetchSubscriptionPricing()`, dynamically calculates annual savings %, compares Free Client Access vs. SVMB Pro vs. Pay-Per-Session Consultations/Marketplace without invented claims, and links directly to `/register`, `/subscription`, and `/consultations`.
3. **Frequently Asked Questions (`components/faqs.tsx`):** Clean Radix `<Accordion>` answering real platform questions (AI estimation workflow, consultation pricing without subscription, custom vs. marketplace plans, privacy) with a direct link to `/faq`.
4. **Final Call to Action (`components/calltoaction.tsx`) + Unified Footer (`components/layout/footer.tsx`):** Single focused conversion banner (`Create Free Account` + `Apply as a Nutritionist`) followed by one non-sticky footer (zero duplicate newsletter blocks).

Motion discipline: eliminated all opposing multi-direction GSAP/Framer timelines, removed the WebGL bridge (`HeroGlTransition` / `HeroBleedBridge`), kept subtle entrance reveals respecting `prefers-reduced-motion`, and updated `ScrollProgressIndicator.tsx` to track the new section IDs cleanly.

### 3.2 Services Architecture (One Page Per Feature)
Replaced the single cluttered `/services` page with a hub-and-spoke structure that integrates existing standalone features without duplication:

| Route | Role | Entry / Conversion Actions |
| :--- | :--- | :--- |
| **`/services`** | **Services Hub** (`components/services.tsx`) | Overview hero (preserves `"Explore Services"` with `bg-btn-primary`), 5 dedicated feature cards, goal-matching Quick Guide, and automatic legacy `#hash` redirect handling. |
| **`/services/ai-calorie-estimation`** | Dedicated page (`AiCalorieServiceContent.tsx`) | Explains photo-to-macro workflow, editable portion review, medical accuracy note → `/subscription` (`Unlock with SVMB Pro`) and `/register`. |
| **`/services/personalized-plans`** | Dedicated page (`PersonalizedPlansServiceContent.tsx`) | Explains clinical & lifestyle inputs and consultation-to-plan workflow → `/consultations` (`Book a Consultation`) and `/marketplace`. |
| **`/services/seasonal-programs`** | Dedicated page (`SeasonalProgramsServiceContent.tsx`) | Explains Ramadan fasting & seasonal transition protocols → `/marketplace?tab=seasonal` (`Browse Seasonal Plans`). |
| **`/consultations`** *(existing, folded in)* | Dedicated Online Consultations page | Retained existing route without duplication, added `<ServiceCrossNav>` and wired all CTAs to `/consultations/nutritionists`. |
| **`/marketplace`** *(existing, folded in)* | Dedicated Plan Marketplace page | Retained existing route without duplication, added `?tab=seasonal` support and `<ServiceCrossNav>`. |
| **`/services/online-consultation`** | Permanent redirect → `/consultations` | Ensures clean URL parity and prevents broken links or duplicate pages. |
| **`/services/plan-marketplace`** | Permanent redirect → `/marketplace` | Ensures clean URL parity and prevents broken links or duplicate pages. |

All 5 feature pages share the persistent `HeroHeader`, `FooterSection`, breadcrumb trail (`Home > Services > ...`), and `<ServiceCrossNav>` bar so visitors can move smoothly between features with zero orphan pages.

---

## 4. Items Needing Owner Attention

### 4.1 Old-Brand Email Addresses & Domains (Preserved Intact)
Because new domains/inboxes should never be invented, the following existing addresses were preserved in `frontend/src/lib/brand.ts` (and test files):
- `support@nutriplatform.com` — Client Support, Nutritionist Support, and FAQ contact links.
- `support@nutriplatform.local` — Billing footer inside generated PDF receipts/statements (`lib/pdfReceipt.ts`).
- `privacy@svmb-app.com` — Privacy Policy contact (`PrivacyPolicy.tsx`).
- `test@dieton.com` — Pre-existing unit test fixture string inside `frontend/src/lib/auth.test.ts` (non-user-facing).

### 4.2 Media & Raster Assets to Re-Export / Compress
- **`frontend/public/branding/HeroVideo.mp4` (19.0 MB):** Carries a visible `"Veo"` watermark in the bottom-right corner and is very large for mobile connections. Recommend re-exporting without the watermark and compressing (e.g., H.264/VP9 target ~2–4 MB).
- **`frontend/public/branding/marketplace.png` (1.47 MB):** Static UI screenshot used in the Marketplace hero contains the old lowercase `svmb.` wordmark and placeholder practitioner `"Dr. Sarah Jenkins"` baked into the raster image. Recommend replacing with an updated `SVMB` screenshot or clean food photography (WebP < 250 KB).
- **`frontend/public/branding/login-bg2.png` (1.32 MB), `login-bg3.png` (1.30 MB), `login-div2.png` (1.22 MB), `login-div3.png` (1.30 MB):** Large uncompressed PNGs on `/login` for Dark and Special themes. Recommend converting to optimized WebP/AVIF (< 200 KB each).

### 4.3 Confirmed Backend Gaps & Bugs (No Backend Changes Made)
1. **No Forgot Password / Reset Password endpoint** (`users/urls.py`) — `/login` links `"Need help signing in?"` to `/faq` until backend reset endpoints exist.
2. **No Edit or Delete Logged Meal endpoint** (`client/urls.py`) — Clients can confirm/edit AI scans before saving, but logged meals cannot be edited/deleted afterward.
3. **No Subscription Cancel / Pause endpoint** (`admin_panel/urls.py`) — `/client/subscription` manages upgrades/pricing honestly without fake cancel controls.
4. **No Client Consultation Cancel / Reschedule endpoint** (`client/urls.py`) — Only nutritionists currently have status-update endpoints.
5. **No Newsletter Subscription endpoint** — Removed fake `"Subscribed!"` form stubs from the landing page and footer.
6. **No Nutritionist Payouts endpoint** (`nutritionist/urls.py`) — Removed fabricated `mockPayouts` on `/nutritionist/earnings` and replaced with an honest payout notice.
7. **No Admin Edit Plan endpoint** (`admin_panel/urls.py`) — Removed non-functional `Edit` buttons from `/admin/plans`.
8. **`POST /client/feedback/` enforces `IsClient` permission** — Returns HTTP `403` for nutritionists on `/nutritionist/support`. Frontend now catches `403` honestly, preserves the user's message, and provides a pre-filled `mailto:` fallback.
9. **`RegisterClientSerializer` ignores `goalCustom`** — Custom goal text sent from registration is not persisted server-side.
10. **`MarketplacePlanListView` ignores `search` and `category=seasonal` query params** — Frontend still filters search/seasonal client-side to preserve behavior.
11. **`NutritionistPatientListSerializer` omits `goals` and `has_active_plan`** — Patient list displays real available fields (`patient_type`, `first_consultation_date`, `profile_picture_url`) and hydrates full biometrics/goals on profile view.
12. **Admin dashboard endpoint omits `recent_activity`** — Removed the permanently empty `Recent Activity` card on `/admin` and surfaced real `pending_approvals` and `total_clients` counts instead.

---

## 5. Verification Results & Unverified Items

### 5.1 Automated Checks Run & Passed
| Check | Command | Result |
| :--- | :--- | :--- |
| TypeScript | `npx tsc --noEmit` | **Passed** (0 errors) |
| ESLint | `npm run lint` | **Passed** (0 errors; 15 pre-existing `@next/next/no-img-element` warnings) |
| Unit & Component Tests | `npm test` (Vitest) | **Passed** — 10 / 10 test files, 83 / 83 tests |
| Production Build | `npm run build` | **Passed** — 64 / 64 routes compiled & generated |
| End-to-End Tests | `npx playwright test` | **Passed** — 15 / 15 Chromium specs (`auth-flow`, `checkout-flow`, `csrf-security`, `meal-plan-flow`) |
| Targeted Visual Inspection | Playwright Chromium at `1440×900` & `390×844` across `light`, `dark`, `special` | **16 / 16 views verified** — `0px` horizontal overflow, `0` broken images, `0` page errors; screenshots visually reviewed for `/`, `/services`, `/services/ai-calorie-estimation`, `/services/personalized-plans`, `/marketplace`, `/consultations`, `/login`, `/register`, `/about`, `/faq` |

### 5.2 Could Not Be Verified in This Environment
- **Authenticated Dashboard Live Visual Rendering (`/client/*`, `/nutritionist/*`, `/admin/*`):** Requires a running Django/PostgreSQL/Redis backend with seeded role accounts; verified via TypeScript, ESLint, Vitest component/security specs, production build, and route checks, not live authenticated browser screenshots.
- **Live Stripe `CardElement`, 3DS Challenges & Real Webhook Confirmation:** Not triggered to avoid real payment mutations; verified via `payment.smoke.test.tsx` (9/9) and Playwright PCI-DSS checks.
- **Live AI Calorie Tracker Celery Worker Latency:** Verified hook polling/abort stability and error paths via `useAICalorieTracker.test.tsx` (7/7), without a live ML worker.
- **Cloudflare Turnstile Production Verification:** Widget mounting and token forwarding implemented in `login.tsx`, but server-side enforcement requires production Turnstile keys.
- **Physical iOS Safari Testing:** Safe-area insets, mobile Safari viewport/zoom behavior, and native popup-blocker behavior on `window.open` PDF receipts could not be tested on physical iOS hardware.

---

## 6. Post-Review Owner Tweaks (Applied)

Following the owner's live visual review, the following refinements were applied and re-verified (`tsc`, `eslint`, Vitest 83/83, `next build` 64/64, Playwright `auth-flow` 5/5, and targeted screenshots):

- **Landing Navbar Scroll Choreography & Transparency (`frontend/src/components/layout/navbar.tsx`):** Preserved the updated navigation layout, `Services` dropdown, and mobile drawer while restoring the original dual-header GSAP ScrollTrigger behavior — State A (`bg-transparent`) fades and slides out cleanly across `end: "200px top"` (`scrub: 0.5`), leaving the scroll-to-play hero unobstructed, and State B (transparent frosted glass pill `bg-white/80 dark:bg-white/10 backdrop-blur-md`) reappears at `end: "+=5200"` on `#hero-ai-section`.
- **Original Refined Brand Logos Restored (`frontend/public/branding/logo.svg`, `logo2.svg`, `frontend/src/components/layout/logo.tsx`):** Restored the exact original `logo.svg` and `logo2.svg` artwork byte-for-byte from pre-audit HEAD (`746680ed`) and reverted `<Logo />` sizing (`h-5 w-auto`) and `<LogoIcon />` gradient (`#0e9859` → `#75a266`) across all navbars, footers, auth pages, sidebars, loading, and fallback views.
- **Login Dark-Mode Background Fix (`frontend/src/components/auth/login.tsx`):** Switched theme asset selection from `theme` to `resolvedTheme` (`theme === "special" ? "special" : (resolvedTheme ?? "light")`) so OS dark-mode users (`theme === "system"`) receive `login-bg3.png` and `login-div3.png` instead of falling back to the light-mode mint images, removed the blurring `bg-background/40 backdrop-blur-[2px]` overlay veil, and restored `md:h-[600px]` / `rounded-3xl` framing on the login card.
