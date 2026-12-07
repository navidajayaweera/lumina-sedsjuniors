# Lumina '26 — Objectives, Strategic Goals & Scope Boundaries

**Document ID:** `LUM26-OBJ-001`  
**Version:** 1.0 (Pre-Development Baseline)  
**Event:** Lumina '26 – Astrophotography Competition & Webinar Series (*Astrophotographer of the Year Sri Lanka 2026*)  
**Organizing Body:** SEDS Juniors (School-Level Branch of SEDS Sri Lanka)  
**Tagline:** `#FUTUREPIONEERS`  
**Reference Source:** [overview.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/overview.md)

---

## 1. Product Positioning & Core Mandate

**Lumina '26** is a standalone, single-purpose competition web platform built **exclusively** for:
1. **Competition Submission Collection:** Capturing verified astrophotography entries across Sri Lanka with strict rule enforcement, automated quota checks, EXIF telemetry extraction, and mandatory unedited RAW/original verification files.
2. **Public Submission Showcase:** Exhibiting approved entries, shortlisted finalists, People's Choice contenders, and official award winners in a high-resolution, telemetry-rich digital darkroom gallery.

### Strategic Distinction
This platform is **not** a general-purpose SEDS Juniors chapter portal, club directory, or ongoing community social network. Every route, data model, and UI surface exists to support the competition lifecycle (**November 12, 2026 – January 9, 2027**) — driving accurate submissions, fair expert judging, transparent public exhibition, and accessible educational webinar onboarding for competitors.

---

## 2. Strategic Objectives (4 Core Pillars)

### O1 — Integrity-First Submission Collection
Eliminate invalid, incomplete, or unverified competition entries before they reach the judging panel by embedding competition rules directly into a guided 4-step submission wizard:
- Enforce single-division participation (`Young ≤18` or `Open`) per competitor.
- Enforce live category and total entry quotas (`5` max in Young; `3` per category / `12` max in Open).
- Validate the capture date window (**January 1, 2026 – December 28, 2026**).
- Require both a high-resolution processed image (`JPEG`/`PNG`) and an untouched `RAW`/original verification file alongside structured EXIF metadata and an explicit ethics/authenticity sign-off.

### O2 — High-Resolution Exhibition & Telemetry Showcase
Elevate Sri Lankan amateur and youth astrophotography through a museum-grade, mobile-responsive digital exhibition (`/gallery`):
- Present approved entries with lazy-loaded, bandwidth-optimized image variants so large astrophotographs never degrade mobile load speed.
- Pair every photograph with a monospace technical telemetry sidebar (capture date, Sri Lankan location, camera/telescope/mount optics, integration/exposure settings, and calibration software) in a full-screen **Darkroom Lightbox**.
- Seamlessly transition the exhibition through live competition phases: **Approved Showcase** -> **Shortlisted & People's Choice Voting (Dec 28 – Jan 1)** -> **Winners Hall of Fame (Jan 8, 2027)**.

### O3 — Transparent Competition Operations & Auditable Judging
Provide SEDS Juniors organizers and expert panel judges with a secure, auditable workflow (`/admin`):
- Enable side-by-side inspection of processed images against private, signed-URL unedited RAW/original files.
- Standardize evaluation on the official **100-point rubric** (`30` Technical Quality / `25` Processing Skill / `25` Composition & Aesthetics / `20` Difficulty & Execution).
- Synchronize live phase status bars, `Asia/Colombo` countdown timers, Mission Control announcements, and webinar links from a single source of truth.

### O4 — Nationwide Accessibility & STEM Engagement
Bridge theoretical astronomy education and practical observational astrophotography for school students and independent observers across all provinces of Sri Lanka:
- Deliver a mobile-first submission experience tailored for smartphone astrophotographers uploading directly from mobile browsers over variable connections (resumable chunked uploads).
- Centralize Zoom webinar modules (Dec 1 – Dec 20, 2026), `.ics` calendar exports, speaker profiles, and clear rubric/ethics education so first-time entrants understand both optical capture and ethical post-processing.

---

## 3. SMART Goals & Measurable KPIs

| Goal ID | Objective Link | Metric | Target Value | Measurement Method & Verification |
| :--- | :--- | :--- | :--- | :--- |
| **G1** | O1, O4 | Total Verified Submissions | **>= 100 entries** nationwide across Young & Open divisions (aligned with `overview.md` §1.1) | Count of rows in `submissions` with status in (`APPROVED`, `SHORTLISTED`, `WINNER`) at Dec 28, 2026 close |
| **G2** | O1 | Rule & Schema Compliance | **100%** of persisted submissions pass track exclusivity, quota caps, capture-window, and RAW-attachment validation | PostgreSQL constraints/triggers + server-side Zod rejection logs |
| **G3** | O1 | First-Pass Submission Quality | **< 5%** disqualification/rejection rate due to missing RAW files or invalid capture dates | Ratio of `DISQUALIFIED` (technical/format error) to total submitted entries in `/admin` |
| **G4** | O2, O4 | Mobile Gallery & Portal Performance | Lighthouse Performance **>= 90** on `/` and `/gallery`; mobile 4G LCP **< 2.5s** | Lighthouse CI audit on throttled mobile preset using responsive `next/image` gallery derivatives |
| **G5** | O1, O4 | Large RAW Upload Reliability | **>= 98%** upload completion rate for verification files up to **150 MB** | Resumable TUS upload completion vs. abandoned upload telemetry |
| **G6** | O3 | Verification & Judging Auditability | **100%** of shortlisted finalists verified against private RAW file and scored by assigned judges across all 4 rubric criteria | Database completeness check (`judge_scores` + `audit_logs`) prior to Jan 8, 2027 |
| **G7** | O3 | Security & PII Protection | **0** unauthenticated exposures of private RAW files or competitor PII (DOB, phone, email) | Automated Supabase RLS policy tests & unauthenticated endpoint probes |
| **G8** | O2 | Exhibition & Public Engagement | Public showcase live by Dec 28, 2026 with shareable Open Graph cards and verified People's Choice tracking through Jan 1, 2027 | Production availability & People's Choice audit log review |

---

## 4. Strict Scope Boundaries (MoSCoW Matrix)

To keep development tightly focused on **submission collection** and **submission showcase**, all features are categorized into strict priority tiers:

| Priority | Module / Capability | Rationale |
| :--- | :--- | :--- |
| **P0 — Core (Must Have)** | **4-Step Submission Portal (`/submit`)** | Primary intake mechanism with age/track lock, live quota bars, `exifr` prefill, resumable RAW + processed upload, and ethics declaration. |
| **P0 — Core (Must Have)** | **Track My Entries Drawer** | Allows competitors to inspect submission statuses (`Pending Verification`, `Approved`, `Shortlisted`, `Disqualified`), view remaining quotas, and withdraw/replace files prior to Dec 28. |
| **P0 — Core (Must Have)** | **Public Exhibition Gallery & Darkroom Lightbox (`/gallery`, `/gallery/[id]`)** | Primary showcase with Track/Category/Equipment filters, 3 competition modes, EXIF telemetry sidebar, People's Choice CTA, and Winners Hall of Fame. |
| **P0 — Core (Must Have)** | **Protected Admin & Judging Workbench (`/admin`)** | Side-by-side Processed vs. RAW verification, status moderation, 100-point rubric marksheets, and official winner publishing. |
| **P1 — Essential Support** | **Home Landing, Hero CTAs & Mission Control (`/`)** | Brief overview, Primary **"Submit Photograph"** CTA (`/submit`), Secondary **"Join WhatsApp Community"** CTA, live updates, and preview cards linking to core pages. |
| **P1 — Essential Support** | **Global Live Status Bar & Countdown** | `Asia/Colombo` phase-aware announcement banner with `DD:HH:MM:SS` monospace countdown timer. |
| **P1 — Essential Support** | **Competition & SEDS Juniors Overview (`/overview`)** | Comprehensive Lumina '26 + SEDS Juniors Sri Lanka overview, interactive Young vs. Open Tracks (`#tracks`), and synchronized 8-milestone Timeline (`#timeline`). |
| **P1 — Essential Support** | **Rules & 100-Pt Rubric (`/rules`)** | Eligibility, file/RAW rules, visual rubric breakdown (`30/25/25/20`), and permissible vs. prohibited processing matrix. |
| **P1 — Essential Support** | **Team & Contact (`/team`)** | Organizing Committee (OC) cards (**Shalini Vihansa**, **Navida Jayaweera**, coordinators), `sedsjuniors@gmail.com`, WhatsApp community card, and social channels. |
| **P2 — Event Module** | **Educational Webinar Series Hub (`/overview#webinars`)** | Zoom module cards (Dec 1 – Dec 20), status pills, `.ics` calendar exports, speaker profiles, and post-session YouTube replays managed via `/admin`. |

### Explicit Non-Goals (Out of Scope)
The following capabilities are **deliberately excluded** to preserve platform focus, security, and delivery speed:
1. **General Organization Website:** No general SEDS Juniors chapter history, membership dues, merchandise store, or unrelated club blog/news CMS.
2. **Payment & Ticketing Gateways:** Competition and webinars are 100% free and virtual; no payment processing.
3. **Social Network Features:** No user-to-user messaging, follower graphs, comment threads, or public user profile pages outside attributed gallery entries.
4. **In-Browser Image Manipulation:** No web-based RAW converter, stacking engine, or photo editor inside the portal.
5. **Automated Plate-Solving Backend:** No ASTAP/Astrometry.net server-side verification pipeline (RAW + EXIF human verification by judges is used instead).
6. **Group / Team Submissions:** Per `overview.md` §4.1, entries are strictly individual.

---

## 5. Target User Personas & Primary Journeys

| Persona | Primary Goal on Platform | Critical Friction Points to Eliminate |
| :--- | :--- | :--- |
| **1. Young Competitor (Age ≤ 18)** | Verify eligibility, upload up to 5 nightscape/mobile/DSLR entries, and track approval status. | Confusion over Young vs. Open rules; failed large uploads on mobile data; unclear EXIF fields. |
| **2. Open Competitor (All Ages)** | Submit up to 3 entries per Open category (max 12), attach stacked masters for *Best Astroprocessor*, and inspect telemetry display. | Repetitive re-entry of gear/EXIF metadata across multiple entries; uncertainty over RAW file support (`.CR2`, `.NEF`, `.ARW`, `.DNG`). |
| **3. Mobile Astrophotographer** | Submit directly from a smartphone browser with untouched original JPG/DNG verification and opt into *Best Mobile Photograph*. | Desktop-only upload forms; accidental submission of edited file in the "unedited original" slot. |
| **4. Public Visitor / Voter** | Browse high-res Sri Lankan astrophotography, learn acquisition settings, vote in People's Choice (Dec 28 – Jan 1), and share finalists. | Slow gallery loading on large images; missing attribution or technical specs. |
| **5. Expert Panel Judge** | Inspect finalists at full resolution, verify unedited RAW integrity, and submit 100-point rubric scores fairly. | Publicly leaked RAWs; cumbersome tab switching between processed image, RAW file, and rubric form. |
| **6. SEDS Juniors Committee Admin** | Moderate incoming entries, post live Mission Control updates, update Zoom/replay links, and publish Jan 8 winners. | Manual spreadsheet reconciliation; timezone mismatches around the Dec 28 deadline. |
