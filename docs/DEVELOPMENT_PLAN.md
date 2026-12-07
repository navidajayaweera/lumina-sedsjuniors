# Lumina '26 — Detailed Development & Implementation Plan

**Document ID:** `LUM26-PLAN-001`  
**Version:** 1.0 (Pre-Development Execution Roadmap)  
**Target Stack:** Next.js 15+ (App Router), TypeScript, Tailwind CSS, Shadcn UI, Framer Motion, React Hook Form + Zod, Supabase (PostgreSQL + Auth + Storage)  
**Reference Documents:** [OBJECTIVES_AND_GOALS.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/docs/OBJECTIVES_AND_GOALS.md), [SRS_PRD.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/docs/SRS_PRD.md), [DESIGN_SYSTEM.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/docs/DESIGN_SYSTEM.md)

---

## 1. Tech Stack & Package Blueprint

| Layer | Selection | Purpose |
| :--- | :--- | :--- |
| **Framework** | `next` (15+), `react` (19), `typescript` (strict) | App Router SSR/RSC, dynamic OG routes, Server Actions |
| **Styling & UI** | `tailwindcss`, `shadcn/ui`, `lucide-react`, `clsx`, `tailwind-merge` | Frosted Alpine Glass design system, accessible primitives |
| **Animation** | `framer-motion` | Hardware-accelerated transitions, scroll-linked orbital timeline |
| **Forms & Validation** | `react-hook-form`, `@hookform/resolvers`, `zod` | 4-step submission wizard & shared client/server validation schemas |
| **Backend & Storage** | `@supabase/supabase-js`, `@supabase/ssr` | PostgreSQL, RLS, Email OTP Auth, signed URLs |
| **Resumable Uploads** | `tus-js-client` | Chunked, resumable uploads up to 150 MB for RAW verification files |
| **EXIF Inspection** | `exifr` | Client-side EXIF extraction (`ISO`, `ExposureTime`, `FNumber`, `FocalLength`, `Model`, `DateTimeOriginal`) to prefill Step 3 |
| **Calendar Export** | Custom RFC 5545 `.ics` utility | Zero-dependency `Asia/Colombo` calendar downloads for webinars |
| **Testing & QA** | `vitest`, `@testing-library/react`, `playwright` | Unit tests for rules/quotas/rubric, E2E flows for `/submit`, `/gallery`, `/admin` |

---

## 2. Target Repository & Directory Architecture

```text
Lumina/
├── docs/
│   ├── OBJECTIVES_AND_GOALS.md
│   ├── SRS_PRD.md
│   ├── DESIGN_SYSTEM.md
│   └── DEVELOPMENT_PLAN.md
├── public/
│   ├── brand/                         # SEDS Juniors & Lumina '26 SVG lockups, OG fallback
│   └── textures/                      # Subtle alpine horizon SVG, starfield noise
├── supabase/
│   ├── config.toml
│   ├── migrations/
│   │   ├── 0001_core_schema.sql       # Tables, enums, constraints, quota/track triggers
│   │   ├── 0002_rls_and_views.sql     # Strict RLS + public_gallery_entries view
│   │   └── 0003_storage_buckets.sql   # submissions-public & submissions-raw-private policies
│   └── seed.sql                       # Initial settings, 8 milestones, 3+ webinar modules, speakers
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── layout.tsx             # Global Live Status Bar + Sticky 5-Link Glass Header + Footer
│   │   │   ├── page.tsx               # "/" Hero (Submit + WhatsApp CTAs), Stats, Live Updates, Page Previews
│   │   │   ├── overview/page.tsx      # Competition & SEDS Juniors Overview (#tracks, #timeline, #webinars)
│   │   │   ├── webinars/page.tsx      # Deep-link alias redirecting/rendering Overview Webinar Hub
│   │   │   ├── rules/page.tsx         # Rules, 100-pt rubric, processing matrix, FAQ
│   │   │   ├── gallery/
│   │   │   │   ├── page.tsx           # 3-mode exhibition showcase & filters
│   │   │   │   └── [id]/page.tsx      # Dedicated Darkroom Lightbox route + dynamic OG metadata
│   │   │   ├── team/page.tsx          # Organizing Committee (OC) cards, WhatsApp hub & contacts
│   │   │   ├── track/page.tsx         # Standalone Track My Entries fallback view
│   │   │   └── submit/page.tsx        # 4-step validated submission wizard
│   │   ├── admin/
│   │   │   ├── layout.tsx             # RBAC guard (admin / judge)
│   │   │   └── page.tsx               # Moderation + RAW side-by-side, Scoring, CMS, Winners
│   │   ├── auth/callback/route.ts     # Supabase OTP / Magic Link callback
│   │   ├── api/
│   │   │   ├── health/route.ts
│   │   │   ├── webinars/[id]/ics/route.ts
│   │   │   └── votes/route.ts         # Rate-limited / Turnstile People's Choice endpoint
│   │   ├── globals.css
│   │   └── layout.tsx                 # Fonts (Cinzel, Plus Jakarta Sans, JetBrains Mono)
│   ├── components/
│   │   ├── atmosphere/                # CosmicBackdrop, AlpineHorizonDivider, MeteorStreak
│   │   ├── layout/                    # LiveStatusBanner, Navbar, TrackEntriesDrawer, Footer
│   │   ├── submit/                    # Step1Competitor, Step2Entry, Step3UploadExif, Step4Ethics
│   │   ├── gallery/                   # GalleryGrid, GalleryFilters, DarkroomLightbox, VoteButton
│   │   ├── admin/                     # RawComparisonModal, RubricScorecard, AnnouncementForm, WebinarForm
│   │   └── ui/                        # Shadcn UI primitives styled with Frosted Alpine Glass
│   ├── lib/
│   │   ├── competition/
│   │   │   ├── constants.ts           # Categories, awards, dates, committee contacts, rubric weights
│   │   │   ├── phase.ts               # Asia/Colombo Phase State Machine
│   │   │   └── validation.ts          # Shared Zod schemas (DOB cutoff, quotas, EXIF, capture window)
│   │   ├── supabase/
│   │   │   ├── client.ts
│   │   │   ├── server.ts
│   │   │   └── admin.ts               # Server-only service role client (never imported in client)
│   │   └── ics.ts                     # RFC 5545 calendar generator
│   └── actions/
│       ├── submissions.ts             # Create entry, attach files, withdraw, replace RAW
│       ├── admin.ts                   # Moderate status, generate 15-min signed RAW URL, score, publish
│       └── announcements.ts           # Mission Control & Webinar CRUD
└── tests/
    ├── unit/                          # phase.test.ts, validation.test.ts, rubric.test.ts
    └── e2e/                           # submit-wizard.spec.ts, gallery.spec.ts, admin-raw.spec.ts
```

---

## 3. Phased Implementation Roadmap (Phases 0 – 7)

> **Build Sequence Rationale:** Core competition infrastructure (Design System -> Database/RLS -> `/submit` Collection -> `/gallery` Showcase) is built first so the platform's primary mandate is functional early, followed by competition context hubs, `/admin` judging, and end-to-end verification.

### Phase 0: Decisions Sign-Off, Repo & Environment Bootstrap
- **Objective:** Lock open competition rules (`SRS_PRD.md` §7), initialize the Next.js 15 project, and connect Supabase.
- **Deliverables:**
  1. Sign off on Open Decisions `D1–D7` (single-division lock, 5 vs. 3/12 caps, Mobile special award flag, Dec 28 cutoff, Email OTP, People's Choice mode, Supabase backend).
  2. Initialize Git repository and scaffold Next.js 15+ App Router (`TypeScript`, `Tailwind CSS`, `ESLint`) inside `Lumina/`.
  3. Install Shadcn UI, `framer-motion`, `lucide-react`, `react-hook-form`, `zod`, `@hookform/resolvers`, `@supabase/supabase-js`, `@supabase/ssr`, `tus-js-client`, `exifr`, and `vitest`.
  4. Configure `.env.local.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
- **Definition of Done:** `npm run build` and `npm run lint` succeed cleanly on empty shell.

### Phase 1: Design System, Cosmic Atmosphere & Global Layout Shell
- **Objective:** Establish the Lumina '26 visual identity and persistent phase-aware navigation.
- **Deliverables:**
  1. Configure `Cinzel`, `Plus Jakarta Sans`, and `JetBrains Mono` via `next/font/google` in `src/app/layout.tsx`.
  2. Implement Tailwind CSS theme tokens from `DESIGN_SYSTEM.md` (`#030816`–`#07132B`, Frosted Alpine Glass utilities, `#7DD3FC`/`#38BDF8`, `#F0F9FF`, `#EF4444`/`#DC2626`, `#4ADE80`, `#F8FAFC`/`#94A3B8`/`#64748B`).
  3. Build `CosmicBackdrop` (starfield + faint diagonal meteor + lunar halo glow) and `AlpineHorizonDivider` SVG with `prefers-reduced-motion` compliance.
  4. Build `src/lib/competition/phase.ts` (`Asia/Colombo` phase state machine) and `LiveStatusBanner` (`DD:HH:MM:SS` monospace countdown).
  5. Build Sticky Frosted Glass `Navbar` (dual lockup, 5 links: `Home`, `Overview`, `Rules`, `Gallery`, `Team & Contact`, **"Submit Photograph"** CTA, **"Track My Entries"** drawer trigger) and `Footer` (SEDS Juniors Sri Lanka branding + quick links).
- **Verification:** Visual check across `375px` mobile, `768px` tablet, and `1440px` desktop viewports; unit tests for `phase.ts` covering every milestone boundary.

### Phase 2: Database Schema, RLS Policies, Storage Buckets & Seed Data
- **Objective:** Build the relational core enforcing competition integrity at the database layer.
- **Deliverables:**
  1. Author `0001_core_schema.sql` (`user_roles`, `competition_settings`, `competitors`, `submissions`, `submission_files`, `judge_scores`, `awards`, `public_votes`, `announcements`, `webinars`, `speakers`, `audit_logs`) plus `enforce_submission_rules()` trigger (DOB check, track lock, 5 / 3-per-category caps, Jan 1–Dec 28 capture window).
  2. Author `0002_rls_and_views.sql` ensuring zero public access to `competitors` PII and exposing `public_gallery_entries` view.
  3. Author `0003_storage_buckets.sql` creating `submissions-public` (public read, ≤25 MB JPEG/PNG) and `submissions-raw-private` (private read, ≤200 MB RAW/master).
  4. Author `seed.sql` populating `competition_settings`, the 3 Webinar Modules (Dec 1, Dec 6 & 13, Dec 20), initial speakers (**Seti Astro**, **Thamara Dasantha**, **Gayana Gunasekara**), and initial Mission Control launch announcement.
- **Verification:** Apply migrations to Supabase dev instance; run SQL/RLS tests verifying an anonymous client cannot read `competitors.email`, `whatsapp_phone`, or `submissions-raw-private` objects, and cannot insert a 6th Young entry or 4th Open category entry.

### Phase 3: Core Build A — Multi-Step Submission Portal (`/submit`) & Entry Tracker
- **Objective:** Deliver the primary submission collection workflow.
- **Deliverables:**
  1. Shared `src/lib/competition/validation.ts` Zod schemas for all 4 wizard steps.
  2. Email OTP / Magic Link authentication gate + `/auth/callback` route.
  3. `/submit` 4-Step Wizard:
     - **Step 1:** Competitor Verification + real-time DOB ≤18 check (`2007-12-29`) + single-division track lock UI.
     - **Step 2:** Category/Subject selection + live quota progress bars + capture date (`2026-01-01`–`2026-12-28`) + Sri Lanka location + Special Award flags (`Best Mobile Photograph`, `Best Astroprocessor of the Year`).
     - **Step 3:** Dual File Uploader (Processed JPEG/PNG + TUS resumable RAW/original uploader with progress/retry + optional Stacked Master) + `exifr` auto-prefill + structured EXIF/Gear form.
     - **Step 4:** 3-point Ethics & Authenticity Declaration + idempotent Server Action submission + Entry Receipt (`LUM26-...`).
  4. **Track My Entries Drawer:** Authenticated list of competitor's entries, moderation statuses, remaining quotas, and pre-deadline Withdraw / Replace RAW actions.
- **Verification:** Unit tests for Zod validation edge cases; E2E walkthrough completing a full Young submission and an Open multi-category submission, verifying quota enforcement and resumable upload behavior.

### Phase 4: Core Build B — Public Exhibition Gallery & Darkroom Lightbox (`/gallery`, `/gallery/[id]`)
- **Objective:** Deliver the primary submission showcase experience.
- **Deliverables:**
  1. `/gallery` page with phase-aware mode switcher (*All Approved Entries*, *Shortlisted Finalists & Public Voting*, *Winners Hall of Fame*).
  2. Filter bar (Track, Category, Equipment/Mobile Only, Search) synced to URL query parameters for shareability.
  3. Responsive masonry/grid cards using `next/image` lazy loading and subtle telemetry badges.
  4. **Darkroom Lightbox** (modal intercept + standalone `/gallery/[id]` page with dynamic Open Graph metadata) featuring zoomable high-res view and `JetBrains Mono` telemetry sidebar.
  5. People's Choice voting button/links (active Dec 28 – Jan 1) with Turnstile/rate-limit protection and anti-bot notice.
- **Verification:** Verify no private RAW URLs or competitor PII appear in RSC payload or DOM; test keyboard navigation (`Esc`, arrows) and mobile lightbox scrolling; verify dynamic OG meta tags on `/gallery/[id]`.

### Phase 5: Competition Context & Core Pages (`/`, `/overview`, `/rules`, `/team`)
- **Objective:** Complete the landing page, competition/SEDS Juniors overview, rules, and OC contact pages using exact Lumina '26 copy.
- **Deliverables:**
  1. `/` **Home Page:** LUMINA '26 hero with Primary **"Submit Photograph"** CTA + Secondary **"Join WhatsApp Community"** CTA, 4 Key Stat Strip glass cards, curated preview cards to `/overview`, `/rules`, `/gallery`, `/team`, and filterable **Mission Control Updates** feed.
  2. `/overview`: Competition overview (*Astrophotographer of the Year Sri Lanka 2026*), **About SEDS Juniors Sri Lanka** (`#FUTUREPIONEERS`), `#tracks` (interactive Young vs. Open switcher + Special Awards + deep links to `/submit`), `#timeline` (scroll-linked 8-milestone roadmap), and `#webinars` (Dec 1–20 Zoom modules, `.ics` export via `/api/webinars/[id]/ics`, speaker grid, plus `/webinars` alias).
  3. `/rules`: Eligibility & division lock, file/RAW rules, interactive 100-point rubric chart (`30/25/25/20`), green/red Permissible vs. Prohibited processing matrix, copyright & disqualification clauses.
  4. `/team`: Organizing Committee (OC) profile cards (**Shalini Vihansa**, **Navida Jayaweera**, extensible coordinator cards), `sedsjuniors@gmail.com`, WhatsApp community join card, and SEDS Juniors / SEDS Sri Lanka social channels.
- **Verification:** Content audit against `overview.md` verifying zero placeholder text, exact phone numbers/emails, exact dates, and valid `.ics` import in Google/Apple Calendar.

### Phase 6: Protected Admin & Judging Workbench (`/admin`)
- **Objective:** Equip SEDS Juniors committee members and expert judges to verify, score, and publish results.
- **Deliverables:**
  1. `/admin/layout.tsx` server-side RBAC verification (`admin` or `judge`).
  2. **Moderation & RAW Verification View:** Side-by-side Processed Image + 15-minute signed-URL RAW/Master inspector + EXIF metadata + status actions (`Approved`, `Shortlisted`, `Disqualified` with reason) writing to `audit_logs`.
  3. **100-Point Rubric Judging Workbench:** Score inputs (`0–30`, `0–25`, `0–25`, `0–20`) per judge with auto-total, comments, and CSV marksheet export.
  4. **Winners Publisher:** Assign awards and toggle Jan 8 `results_published` state.
  5. **Mission Control & Webinar CMS:** Manage homepage announcements, Zoom links, speaker cards, and YouTube replay URLs.
- **Verification:** Test RBAC denial for normal competitors; test `judge` role cannot access CMS/winner publishing; verify signed RAW URL expires and is never cached publicly.

### Phase 7: End-to-End QA, Security Audit, Performance & Launch Readiness
- **Objective:** Validate reliability, security, and mobile speed prior to public release.
- **Deliverables:**
  1. Run full Vitest unit suite + Playwright E2E suite across desktop & mobile viewports.
  2. Execute Lighthouse CI audit on `/`, `/gallery`, `/submit`, `/rules` (target Performance ≥ 90, Accessibility ≥ 95).
  3. Security audit: verify RLS policies, storage bucket isolation, Turnstile rate limits, and zero secret leakage in client bundles.
  4. Verify `Asia/Colombo` timezone cutoffs using simulated system clocks (`Dec 2`, `Dec 24`, `Dec 28 23:59`, `Dec 29`, `Jan 1`, `Jan 8`).
- **Verification:** All automated tests green, zero high/critical security findings, production deployment smoke-tested end-to-end.

---

## 4. Verification & Testing Strategy

| Test Layer | Scope | Key Scenarios Verified |
| :--- | :--- | :--- |
| **Unit (`Vitest`)** | `phase.ts`, `validation.ts`, `ics.ts`, rubric calculations | DOB `2007-12-28` (rejected from Young) vs. `2007-12-29` (accepted); capture dates `2025-12-31` & `2026-12-29` rejected; 100-pt rubric bounds (`30/25/25/20`); Colombo timezone transitions |
| **Database / RLS** | Supabase SQL + RLS | Competitor locked to `YOUNG` blocked from `OPEN`; 6th `YOUNG` insert fails; 4th `OPEN` category insert fails; `WITHDRAWN` frees slot; anon user blocked from `competitors` & `submissions-raw-private` |
| **E2E (`Playwright`)** | Full browser journeys | 4-step `/submit` wizard (mobile 375px & desktop); resumable upload interruption recovery; Track My Entries withdrawal; `/gallery` filter + Darkroom Lightbox telemetry; `/admin` RAW signed-URL verification & scoring |

---

## 5. Technical Risks & Mitigations

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Large RAW uploads failing on mobile 4G** | Lost submissions from smartphone/rural entrants | Use `tus-js-client` resumable chunked uploads directly to Supabase Storage; auto-save wizard draft metadata in `localStorage` |
| **Bandwidth / Egress spikes on high-res Gallery** | Slow mobile page loads & storage cost overruns | Enforce `25 MB` processed upload cap, serve optimized responsive variants via `next/image` with `loading="lazy"`, and keep RAWs strictly out of gallery payloads |
| **Timezone drift around Dec 28 / Jan 1 cutoffs** | Premature lockouts or late accepted entries | Compute all phase checks server-side in `Asia/Colombo` (`UTC+05:30`); use DB `now()` inside `enforce_submission_rules()` trigger |
| **People's Choice vote manipulation / bots** | Unfair public voting outcome | Rate-limit `/api/votes`, require Cloudflare Turnstile / authenticated session + unique voter constraints, and log IP hashes for committee audit |
| **Accidental exposure of RAW files or minor PII** | Privacy breach (especially for Young ≤18 entrants) | Isolate RAWs in `submissions-raw-private`, serve public gallery exclusively from `public_gallery_entries` view omitting `date_of_birth`, `email`, and `whatsapp_phone` |
