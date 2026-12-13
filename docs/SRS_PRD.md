# Lumina '26 — Software Requirements Specification (SRS) & Product Requirements Document (PRD)

**Document ID:** `LUM26-SRS-001`  
**Version:** 1.0 (Pre-Development Specification)  
**Product:** Lumina '26 – Astrophotography Competition & Webinar Series Platform (*Astrophotographer of the Year Sri Lanka 2026*)  
**Organization:** SEDS Juniors (Sri Lanka) — `#FUTUREPIONEERS`  
**Authoritative Timezone:** `Asia/Colombo` (`UTC+05:30`)  
**Source Documents:** [overview.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/overview.md), [OBJECTIVES_AND_GOALS.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/docs/OBJECTIVES_AND_GOALS.md)

---

## 1. System Overview & Competition Phase State Machine

The **Lumina '26** web platform is a dedicated competition submission portal and public digital exhibition built with **Next.js 15+ (App Router)**, **TypeScript**, **Tailwind CSS**, **Shadcn UI**, **Framer Motion**, and **Supabase (PostgreSQL + Auth + RLS + Storage)**.

### 1.1 Official Competition Milestones (`Asia/Colombo`)

| # | Milestone / Stage | Start Date | End Date | Primary Deliverable / Platform Impact |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Concept, Requisition & Documentation Finalization | Nov 12, 2026 | Nov 24, 2026 | Approved Proposal & Requisition Form |
| 2 | PR Campaign Launch & Official Registration Opening | Nov 30, 2026 | Dec 02, 2026 | Promotional Flyers & Portal Pre-Launch |
| 3 | Educational Webinar Series via Zoom | Dec 01, 2026 | Dec 20, 2026 | 3 Tech Modules (Dec 1, Dec 6, Dec 13, Dec 20) via Zoom |
| 4 | Official Submission Window & Digital Intake Portal | Dec 02, 2026 | Dec 28, 2026 (`23:59:59 +05:30`) | Active `/submit` Intake; Closing Countdown Alert Dec 24–28 |
| 5 | Public Choice Voting Window | Dec 28, 2026 | Jan 01, 2027 (`23:59:59 +05:30`) | Shortlisted Finalists Showcase & People's Choice Voting |
| 6 | Expert Panel Evaluation & Marksheet Verification | Dec 28, 2026 | Jan 04, 2027 | 100-Point Rubric Scoring & RAW Verification in `/admin` |
| 7 | Official Winners & Category Results Announcement | Jan 08, 2027 | Jan 08, 2027 | Winners Hall of Fame Unlocked in `/gallery` |
| 8 | Virtual Awarding Ceremony, Certificate Distribution & Conclusion | Jan 09, 2027 | Jan 09, 2027 | Virtual Awarding Ceremony, Physical Certificates & Keytags/Trophies |

### 1.2 Deterministic Phase State Machine

A shared server-and-client `getCompetitionPhase(now, settings)` engine drives the Global Live Status Bar, `/submit` availability, `/gallery` default modes, and `/timeline` active highlights. Admins can override the computed phase via `competition_settings` if the committee grants an emergency extension.

| Phase Key | Active Window (`Asia/Colombo`) | Global Banner Behavior | `/submit` State | `/gallery` Default Mode |
| :--- | :--- | :--- | :--- | :--- |
| `PRE_LAUNCH` | `< Dec 02, 2026 00:00` | Countdown to Submission Opening (`Dec 2`) + Webinar CTA | Read-only preview + Rules checklist | Teaser / Empty Exhibition State |
| `SUBMISSIONS_OPEN` | `Dec 02 – Dec 23, 2026` | `"PHASE 2 ACTIVE: Submissions Open until Dec 28, 2026"` + Countdown + **Submit Entry** CTA | **Open** (Full 4-step wizard active) | **All Approved Entries** (as verified) |
| `CLOSING_SOON` | `Dec 24 – Dec 28, 2026 23:59:59` | Crimson alert accent: `"FINAL WINDOW: Submissions Close Dec 28"` + Countdown | **Open** (Urgency indicator shown) | **All Approved Entries** |
| `VOTING_AND_JUDGING` | `Dec 29, 2026 – Jan 04, 2027` | `"VOTING & EVALUATION ACTIVE"` (People's Choice countdown until Jan 1; Panel Review until Jan 4) | **Locked** (New entries closed; read-only tracker) | **Shortlisted Finalists & Public Voting** |
| `RESULTS_AWAITING` | `Jan 05 – Jan 07, 2027` | `"EVALUATION COMPLETE: Winners Announced Jan 8, 2027"` | **Locked** | **Shortlisted Finalists** (Voting closed) |
| `RESULTS_PUBLISHED` | `Jan 08 – Jan 09, 2027` | `"WINNERS ANNOUNCED: Astrophotographer of the Year Sri Lanka 2026"` | **Locked** | **Winners Hall of Fame** |
| `ARCHIVED` | `>= Jan 10, 2027` | `"LUMINA '26 ARCHIVE: Official Exhibition"` | **Locked** | **Winners Hall of Fame** + All Approved |

---

## 2. Authoritative Competition Rules & Domain Business Logic

All business rules below **must** be enforced on both the client (React Hook Form + Zod) and the server/database (Server Actions + PostgreSQL constraints/triggers):

### 2.1 Division / Track Exclusivity & Age Eligibility
1. **Two Competition Divisions:**
   - **Young Competition (`YOUNG`):** Eligible if competitor is **age 18 or below** on **December 28, 2026** (i.e., `date_of_birth >= '2007-12-29'`, making them ≤ 18 years old as of closing day).
   - **Open Competition (`OPEN`):** Open to all ages (including competitors aged 18 or below who choose to compete in Open instead of Young).
2. **Single-Division Lock:** **One competitor can participate in only ONE division** (`YOUNG` OR `OPEN`). Once a competitor profile creates its first non-withdrawn submission in a track, `competitors.locked_track` is permanently locked unless an Admin explicitly resets it before evaluation.
3. **Individual Entries Only:** Group or team entries are prohibited (`overview.md` §4.1).

### 2.2 Entry Quotas & Category Structure
- **Young Competition (`YOUNG`):**
  - **Quota:** Maximum **5 entries** total per competitor (counted across `PENDING_VERIFICATION`, `APPROVED`, `SHORTLISTED`, `WINNER`; `WITHDRAWN` entries free up a slot before Dec 28).
  - **Categories:** Young entries do not compete in separate Open category brackets, though entrants tag their subject type (`Deep Sky`, `Solar System`, `Nightscapes`, `People & Space`, or `Mobile`) for gallery filtering.
  - **Official Young Titles:**
    - *Young Astrophotographer of the Year Sri Lanka 2026*
    - *Best Amateur Astrophotograph of the Year 2026* (Winner, Runner-up, 2nd Runner-up)
    - *Most Popular Photograph* (Young division / overall People's Choice)
- **Open Competition (`OPEN`):**
  - **Quota:** Maximum **3 entries per category** across 4 official categories (**12 entries maximum** per competitor).
  - **4 Judged Categories** (each awarding *Winner*, *Runner-up*, and *2nd Runner-up*):
    1. **Deep Sky Imaging (`DEEP_SKY`):** Galaxies, Star Clusters, Nebulae & all Deep-Sky Objects (DSO).
    2. **Lunar, Solar & Planetary Imaging (`SOLAR_SYSTEM`):** Moon, Sun (with appropriate safety filters), Planets, Asteroids, Alignments, Comets, Meteors.
    3. **Nightscapes (`NIGHTSCAPES`):** Wide-field imaging, Milky Way core, Constellations, star trails integrated with terrestrial landscapes.
    4. **People and Space (`PEOPLE_AND_SPACE`):** Manmade structures and astronomy, ISS transits/passes, and light pollution awareness.
  - **Overall Open Titles:**
    - *Astrophotographer of the Year Sri Lanka 2026*
    - *Best Astrophotograph of the Year 2026* (Winner, Runner-up, 2nd Runner-up)
  - **Special Open Awards:**
    - *Most Popular Photograph* (Public Choice)
    - *Best Mobile Photograph* (Exclusively smartphone hardware — flagged via `is_mobile_capture = true`)
    - *Best Astroprocessor of the Year* (Excellence in pre/post-processing — flagged via `astroprocessor_opt_in = true`, strongly requiring stacked master frame + processing notes)

### 2.3 Capture Window & Location Rules
- **Capture Date Range:** `2026-01-01` through `2026-12-28` inclusive. Any capture date outside this range is rejected by Zod and PostgreSQL `CHECK` constraint.
- **Location:** Capture location in Sri Lanka (Province/District + specific site name, e.g., *Horton Plains, Nuwara Eliya*).

### 2.4 File & Verification Specifications
1. **Final Processed Image (`PROCESSED`):**
   - Formats: `JPEG` (`.jpg`, `.jpeg`) or `PNG` (`.png`).
   - Max Size: **25 MB**.
   - Stored in public CDN bucket (`submissions-public`) with generated responsive gallery variants / `next/image` optimization.
2. **Mandatory Unedited Verification File (`RAW_VERIFICATION`):**
   - Formats: Camera RAW (`.cr2`, `.cr3`, `.nef`, `.arw`, `.dng`, `.orf`, `.raf`, `.rw2`, `.pef`, `.tiff`, `.tif`) or untouched original smartphone `JPG`/`DNG`.
   - Max Size: **150 MB** (uploaded via resumable TUS protocol).
   - Stored in **strictly private** bucket (`submissions-raw-private`), accessible only to the owning competitor (read/delete before deadline) and authenticated `admin`/`judge` roles via short-lived signed URLs (15-minute TTL).
   - Server verifies SHA-256 checksums / file sizes and ensures the verification file is not byte-identical to an edited non-DNG/non-original file where detectable.
3. **Optional Stacked Master Frame (`STACKED_MASTER`):**
   - Formats: `.tiff`, `.tif`, `.fits`, `.fit`, `.xisf`, `.png`.
   - Max Size: **200 MB** (Private bucket). Recommended for DSO and required when opting into *Best Astroprocessor of the Year*.

### 2.5 Ethics, Processing Matrix & Copyright
- **100% Self-Captured:** No stock imagery, no remote commercial observatories (e.g., iTelescope, Chilescope), no AI generation or generative fill.
- **Copyright:** Competitor retains full copyright. Submission grants **SEDS Juniors** and **SEDS Sri Lanka** a non-exclusive, royalty-free license to display, reproduce, and exhibit the work across digital media, websites, and publications with full photographer attribution.

### 2.6 Official 100-Point Judging Rubric

| Criterion | Weight | Key Evaluation Focus |
| :--- | :---: | :--- |
| **Technical Quality** | **30 pts** | Focus accuracy, signal-to-noise ratio (SNR), star trailing control, tracking precision |
| **Processing Skill** | **25 pts** | Natural color balance, detail retrieval, absence of processing artifacts/halos |
| **Composition & Aesthetics** | **25 pts** | Framing, foreground alignment (nightscapes), visual impact, creativity |
| **Difficulty & Execution** | **20 pts** | Target challenge, equipment constraints, acquisition conditions, detail depth |
| **Total Score** | **100 pts** | Aggregated across assigned panel judges |

---

## 3. Functional Requirements (`FR-01` to `FR-10`)

### `FR-01`: Global Navigation, Live Status Bar & Entry Tracker Access
- **Description:** Persistent top navigation across all public routes consisting of a dynamic Top Announcement Banner and a Sticky Frosted Glass Header.
- **Requirements:**
  - Top Banner renders the current phase message, a live `DD:HH:MM:SS` `JetBrains Mono` countdown timer synced to `Asia/Colombo`, and a context-sensitive CTA (`Submit Entry`, `Vote Now`, or `View Winners`).
  - Sticky Header displays:
    - Left: **SEDS Juniors Sri Lanka** + **Lumina '26** dual lockup.
    - Center (5 core navigation items): `Home` (`/`), `Overview` (`/overview`), `Rules` (`/rules`), `Gallery` (`/gallery`), `Team & Contact` (`/team`).
    - Right: **"Submit Photograph"** primary glowing cyan CTA (`/submit`) + **"Track My Entries"** button opening a slide-over drawer (with `/track` fallback route).
  - Responsive mobile hamburger drawer preserving full access to all 5 pages, **"Submit Photograph"**, and **"Track My Entries"**.
- **Acceptance Criteria:** Countdown updates every second without layout shift (`tabular-nums`); active route highlighted in `#7DD3FC`; mobile nav opens/closes cleanly via keyboard and touch.

### `FR-02`: Landing / Home Page (`/`) & Mission Control Updates
- **Description:** Concise, high-impact entry point summarizing Lumina '26, routing visitors to core pages, and rallying competitors into submission and the community WhatsApp group.
- **Requirements:**
  - Hero Section featuring **LUMINA '26** luminous serif wordmark, *Astrophotography Competition & Webinar Series*, `#FUTUREPIONEERS` badge, brief SEDS Juniors Sri Lanka overview, and dual CTAs:
    - **Primary CTA:** **"Submit Photograph"** (glowing cyan button -> `/submit`).
    - **Secondary CTA:** **"Join WhatsApp Community"** (frosted glass community button -> official WhatsApp group link to gather participants).
  - **4 Key Stat Strip Glass Cards:**
    1. `100% Virtual Nationwide`
    2. `Jan 1 – Dec 28, 2026 Capture Window`
    3. `2 Competition Tracks (Young & Open)`
    4. `100-Point Expert Judging Rubric`
  - **Section Preview Cards:** Dedicated Frosted Alpine Glass link cards routing users to **Competition & SEDS Juniors Overview** (`/overview`), **Rules & Judging Rubric** (`/rules`), **Submission Gallery** (`/gallery`), and **Organizing Team & Contact** (`/team`).
  - **Mission Control Updates Feed:** Compact, filterable announcement stream fetched from `announcements` (`All`, `Submissions`, `Webinars`, `Judging`, `Results`, `Community`), with pinned urgent notices (e.g., Zoom link releases, WhatsApp community notices, deadline reminders).
- **Acceptance Criteria:** Pinned announcements appear first; filter pills update visible announcements smoothly without full page reload; both Hero CTAs remain clearly differentiated in visual hierarchy.

### `FR-03`: Competition & SEDS Juniors Overview (`/overview#tracks`)
- **Description:** Comprehensive competition and SEDS Juniors overview page housing division rules, awards, timeline (`#timeline`), and webinars (`#webinars`).
- **Requirements:**
  - **About Lumina '26 & SEDS Juniors Sri Lanka:** Mission narrative explaining SEDS Juniors (school-level branch of SEDS Sri Lanka), practical STEM engagement, and the *Astrophotographer of the Year Sri Lanka 2026* awards.
  - **Tracks, Categories & Awards (`#tracks`):** Tab switcher toggling between **Track A: Young Competition (Age 18 & Below)** and **Track B: Open Competition (Open to All Ages)** with a prominent rule callout: *"1 competitor can participate in only 1 division."*
  - Track A displays the `5-entry` cap and 3 Young title/award tiers.
  - Track B displays the `3 entries per category (12 max)` cap, all 4 Category cards (*Deep Sky Imaging*, *Lunar, Solar & Planetary Imaging*, *Nightscapes*, *People and Space*) with Winner/Runner-up/2nd Runner-up tiers, plus the 3 Special Open Awards (*Most Popular Photograph*, *Best Mobile Photograph*, *Best Astroprocessor of the Year*).
  - Each card provides a **"Submit to this Track / Category"** pre-filled link to `/submit?track=...&category=...`.
- **Acceptance Criteria:** Deep-linking to `/submit` pre-selects the chosen track/category in the submission wizard (unless overridden by an already-locked competitor track); `#tracks`, `#timeline`, and `#webinars` anchors scroll cleanly below the sticky header.

### `FR-04`: Multi-Step Submission Portal (`/submit`)
- **Description:** Core 4-step validation wizard for collecting compliant astrophotography entries.
- **Requirements:**
  - **Authentication Gate:** Competitor signs in via passwordless **Email OTP / Magic Link** (Supabase Auth) so their profile, locked track, and entry quotas persist reliably across devices and sessions.
  - **Step 1 — Competitor Verification:**
    - Fields: Full Name, Date of Birth, School / Club / Affiliation, WhatsApp Phone (`+94...` format validation), Email (verified from auth), District/Province, Track Selection (`YOUNG` or `OPEN`).
    - Auto-checks DOB against `2007-12-29` cutoff: if age > 18 on Dec 28, 2026, `YOUNG` option is disabled with clear inline explanation.
    - If competitor already has a `locked_track`, track selector is locked with explanation and link to Track My Entries.
  - **Step 2 — Entry & Category Selection:**
    - Displays live quota progress bar (e.g., `1 of 5 used` for Young; or per-category bars `2 of 3 used in Deep Sky Imaging` for Open). Blocks categories at cap (`3/3`).
    - Fields: Image Title, Category (for Open) / Subject Tag (for Young), Capture Date (validated `2026-01-01` to `2026-12-28`), Capture Location in Sri Lanka, Special Award Opt-ins (`Best Mobile Photograph`, `Best Astroprocessor of the Year`), Brief Story / Target Description.
  - **Step 3 — Technical Telemetry & File Upload:**
    - Upload Slot A: **Final Processed Image** (`JPEG`/`PNG`, ≤25 MB) with instant client-side thumbnail preview.
    - Upload Slot B: **Mandatory Unedited RAW / Original Verification File** (`.CR2`, `.CR3`, `.NEF`, `.ARW`, `.DNG`, `.ORF`, `.RAF`, `.RW2`, `.TIFF`, or untouched smartphone `.JPG`, ≤150 MB) uploaded via TUS resumable chunked upload with real-time progress bar & retry capability.
    - Upload Slot C (Conditional/Optional): **Stacked Master Frame** (required/highlighted if `astroprocessor_opt_in` is checked).
    - Client-side `exifr` inspection auto-populates EXIF fields when readable, while allowing manual entry/correction for stacked images: Camera/Smartphone Model, Lens/Telescope Aperture & Focal Length, Mount/Tracker, ISO, Shutter Speed / Total Integration Time, Aperture (`f/`), Calibration & Processing Software (e.g., *Siril, PixInsight, DeepSkyStacker, Photoshop, Lightroom*).
  - **Step 4 — Ethics & Authenticity Declaration:**
    - 3 mandatory interactive checkboxes:
      1. 100% self-captured original data inside Sri Lanka or by entrant (no iTelescope/Chilescope, no stock data).
      2. Zero AI generation, generative fill, or pasted/composite celestial objects.
      3. Granting SEDS Juniors & SEDS Sri Lanka non-exclusive, royalty-free exhibition/promotional rights with full photographer attribution.
    - **Submission Confirmation:** Server Action validates all Zod rules + DB quotas, transitions status to `PENDING_VERIFICATION`, assigns human-readable ID (`LUM26-OPN-DSO-0042`), sends confirmation email, and displays downloadable/printable receipt.
- **Acceptance Criteria:** Cannot advance steps with invalid fields; network drop during a 100 MB RAW upload resumes from last chunk without restarting; duplicate submit clicks are idempotent; quota overflow is rejected server-side even if client state is stale.

### `FR-05`: Public Exhibition Gallery & Darkroom Lightbox (`/gallery` & `/gallery/[id]`)
- **Description:** High-resolution showcase for approved entries, finalists, and winners.
- **Requirements:**
  - **3 Gallery Modes** (tabs + phase-aware default):
    1. *All Approved Entries* (`APPROVED`, `SHORTLISTED`, `WINNER`)
    2. *Shortlisted Finalists & Public Voting* (Active Dec 28 – Jan 1; displays People's Choice voting controls/links + anti-bot policy notice)
    3. *Winners Hall of Fame* (Unlocked Jan 8, 2027; grouped by Overall Titles, Young Awards, Open Category Podiums, and Special Awards with Winner / Runner-up / 2nd Runner-up badges)
  - **Filtering & Search:** Filter by Track (`All`, `Young`, `Open`), Category (`Deep Sky`, `Solar System`, `Nightscapes`, `People & Space`), Hardware (`All`, `Mobile Only`, `DSLR/Mirrorless/Telescope`), and text search by Image Title, Target, or Photographer Name.
  - **Darkroom Lightbox (`/gallery/[id]` or modal route):**
    - Full-screen darkroom view (`#030816`) with pan/zoom inspection of the processed photograph.
    - Monospace Telemetry Sidebar displaying: Entry Code, Photographer Name, School/Affiliation, Capture Location, Capture Date, Camera/Smartphone, Optics/Focal Length, Mount/Tracker, Exposure/Integration/ISO/Aperture, Software, and Processing Notes.
    - Never exposes private RAW file URLs or competitor PII (DOB, phone, email).
    - Social share buttons + dynamic Open Graph image/metadata per `/gallery/[id]`.
- **Acceptance Criteria:** Gallery loads responsive thumbnails lazily; keyboard `Esc`, `Left`, `Right` navigate lightbox; opening `/gallery/[id]` directly renders full entry + OG tags for social sharing.

### `FR-06`: Track My Entries Drawer
- **Description:** Persistent competitor self-service status drawer accessible from any page header.
- **Requirements:**
  - Authenticated competitor views all their submitted entries with Entry ID, thumbnail, track/category, live quota summary, and current moderation status badge (`Pending Verification`, `Approved for Gallery`, `Shortlisted`, `Disqualified` with organizer reason if any).
  - Prior to Dec 28, 2026 (`23:59:59 +05:30`), competitor may **Withdraw Entry** (soft-archives entry and frees quota slot) or **Replace Verification RAW** if flagged by an organizer.
- **Acceptance Criteria:** Unauthenticated user clicking "Track My Entries" is prompted with inline Email OTP sign-in; withdrawal immediately updates remaining quota.

### `FR-07`: Interactive Competition Timeline (`/overview#timeline`)
- **Description:** Synchronized vertical/horizontal illuminated roadmap of all 8 milestones embedded inside the Overview page.
- **Requirements:**
  - Displays start/end dates in `JetBrains Mono`, primary deliverable, and auto-computed status badge (`Completed`, `Active Now`, `Upcoming`) using the Phase State Machine.
  - Scroll-linked Framer Motion luminous orbital progress indicator highlights completed and current stages.
- **Acceptance Criteria:** Milestone dates and deliverables match `overview.md` §3 exactly; active phase visibly glows in `#7DD3FC`.

### `FR-08`: Educational Webinar Series Hub (`/overview#webinars` & `/webinars` alias)
- **Description:** Virtual learning hub centralizing Zoom sessions and speaker profiles inside `/overview#webinars` (with `/webinars` deep-link redirect/alias for external flyers).
- **Requirements:**
  - Displays the official modules:
    - **Module 1 (Dec 1, 2026 — Intro Session):** *Foundations of Astrophotography* — Equipment selection (DSLR, Mirrorless, Smartphone, Telescopes), tripod setups, exposure dynamics, focusing techniques.
    - **Module 2A (Dec 6, 2026 — Mobile Focus) & Module 2B (Dec 13, 2026 — Deep-Sky & Telescopes):** *Mobile Astrophotography & Deep-Sky/Solar System Imaging* — Planetary capturing, tracking mounts, polar alignment, exposure calibration.
    - **Module 3 (Dec 20, 2026):** *Post-Processing & Data Reduction* — Stacking algorithms (light, dark, flat, bias frames), noise reduction, color calibration, stretch techniques, processing ethics.
  - Live status pill per module (`Upcoming`, `Live Now` in SEDS Crimson `#EF4444`, `Recording Available`).
  - One-click **Join via Zoom** (when available), **Add to Calendar (`.ics`)** file generator, and **Watch Recording** (YouTube embed/link when published).
  - **Featured Resource Personnel Grid:** Bio cards and topic tags for **Seti Astro**, **Thamara Dasantha**, **Gayana Gunasekara**, plus database-driven additional international/local speakers.
- **Acceptance Criteria:** `.ics` download imports cleanly with accurate `Asia/Colombo` (`UTC+05:30`) timestamps; Zoom links and recordings update dynamically from `/admin`.

### `FR-09`: Rules & Regulations (`/rules`) and Team & Contact (`/team`)
- **Description:** Dedicated pages separating competition governance (`/rules`) from Organizing Committee details and community outreach (`/team`).
- **Requirements:**
  - **Rules & Regulations (`/rules`):**
    - Permanently visible **Competition Overview**, **Special Awards**, **General Guidelines**, **Technical Specifications and Submission Requirements** (Full HD min `1920 × 1080`, max `4 MB`, `.jpg`/`.jpeg` in `sRGB`, required metadata, and Google Drive raw verification proof), and **Judging Criteria**.
    - Interactive two-pill switcher inside **Competition Tracks** (`Young Competition (Under 18)` and `Open Competition`) displaying each track's eligibility, entry limits, categories, and awards.
    - Official 2026 capture window (`Jan 1 – Dec 31, 2026`), portal window (`Dec 14 – Dec 31, 2026, 11:59 PM SLST`), copyright retention, and anti-AI/authenticity policies.
  - **Team & Contact (`/team`):**
    - **Organizing Committee (OC) Profile Cards:**
      - **Shalini Vihansa** — Event Manager / Project Chairman (`+94 75 610 8277`)
      - **Navida Jayaweera** — Secretary / Chapter Chairman (`+94 77 635 5059`)
      - Extensible OC coordinator cards (Technical / PR / Judging Liaison) configured cleanly in constants/CMS.
    - **Official Email & WhatsApp Community Hub:** `sedsjuniors@gmail.com` + prominent **"Join Official WhatsApp Community"** card.
    - **Official Channels:** SEDS Juniors / SEDS Sri Lanka YouTube, X (Twitter), LinkedIn, Instagram.
- **Acceptance Criteria:** Zero discrepancies against `overview.md` §4 and §6; `tel:`, `mailto:`, and WhatsApp links work cleanly on mobile and desktop.

### `FR-10`: Protected Admin & Judging Dashboard (`/admin`)
- **Description:** Role-based control center for SEDS Juniors organizers and expert panel judges.
- **Requirements:**
  - **RBAC:** Protected via Supabase Auth + `user_roles` (`admin`, `judge`). Non-authorized users receive `403`/`redirect`.
  - **Tab 1 — Submission Moderation & RAW Verification:**
    - Filter queue by status (`Pending Verification`, `Approved`, `Shortlisted`, `Disqualified`), track, and category.
    - Side-by-side inspector showing Processed Image, **15-minute signed-URL RAW / Stacked Master download & preview**, full EXIF telemetry, and competitor verification details.
    - One-click status transition with mandatory reason note when setting `DISQUALIFIED` or requesting RAW re-upload; writes immutable entry to `audit_logs`.
  - **Tab 2 — Judging Workbench (100-Point Rubric):**
    - Assigned judges score `APPROVED` / `SHORTLISTED` entries across the 4 criteria (`0–30`, `0–25`, `0–25`, `0–20`) with feedback notes.
    - Calculates weighted/summed average across judges and exports verified marksheets to CSV.
  - **Tab 3 — Winners Publisher:**
    - Assigns official award placements (*Winner*, *Runner-up*, *2nd Runner-up*, *Young/Open Astrophotographer of the Year*, *Best Mobile*, *Best Astroprocessor*, *Most Popular*) and toggles `results_published` for the Jan 8, 2027 reveal.
  - **Tab 4 — Mission Control Announcements CMS:**
    - Create, pin, edit, and archive homepage live updates.
  - **Tab 5 — Webinar & Speaker Manager:**
    - Update Zoom URLs, live status (`UPCOMING`, `LIVE`, `RECORDED`), YouTube replay URLs, and speaker bios in real time.
- **Acceptance Criteria:** Judges cannot modify announcements or publish winners; all moderation/scoring mutations are logged in `audit_logs` with actor ID and timestamp.

---

## 4. Technical Architecture & Data Model

### 4.1 System Architecture

```mermaid
flowchart TB
    User["Competitors, Public Visitors & Judges"] --> Next["Next.js 15 App Router (Vercel / Node SSR)"]
    Next --> Auth["Supabase Auth (Email OTP & RBAC Claims)"]
    Next --> ServerActions["Server Actions & Route Handlers (Zod Validation)"]
    ServerActions --> Postgres["Supabase PostgreSQL + RLS Policies"]
    User -- "Direct Resumable TUS Upload (Presigned)" --> StorageRaw["Supabase Storage: submissions-raw-private (Private)"]
    User -- "Presigned Upload" --> StoragePub["Supabase Storage: submissions-public (Public CDN)"]
    ServerActions -- "15-min Signed URLs (Admin/Judge only)" --> StorageRaw
    StoragePub -- "next/image Optimization" --> User
```

### 4.2 PostgreSQL Schema Specification

| Table | Key Columns & Constraints | Purpose |
| :--- | :--- | :--- |
| `user_roles` | `user_id` (PK, FK `auth.users`), `role` (`competitor`, `judge`, `admin`), `created_at` | Role-based access control for `/admin` and RLS policies |
| `competition_settings` | `id` (singleton `1`), `phase_override` (nullable enum), `submissions_open_at`, `submissions_close_at`, `voting_close_at`, `results_publish_at`, `whatsapp_community_url`, `updated_at` | Central phase clock & global configuration |
| `competitors` | `id` (PK, FK `auth.users`), `full_name`, `date_of_birth` (DATE), `affiliation`, `whatsapp_phone`, `email`, `district`, `locked_track` (`YOUNG` \| `OPEN`, nullable until first active entry), `created_at`, `updated_at` | Competitor profile & single-division track lock |
| `submissions` | `id` (UUID PK), `entry_code` (UNIQUE `LUM26-...`), `competitor_id` (FK `competitors`), `track` (`YOUNG` \| `OPEN`), `category` (`DEEP_SKY` \| `SOLAR_SYSTEM` \| `NIGHTSCAPES` \| `PEOPLE_AND_SPACE` \| `YOUNG_GENERAL`), `subject_tag`, `title`, `description`, `capture_date` (CHECK `2026-01-01`..`2026-12-28`), `capture_location`, `district`, `is_mobile_capture` (BOOL), `astroprocessor_opt_in` (BOOL), `camera_model`, `optics_model`, `focal_length_mm`, `mount_tracker`, `iso`, `shutter_exposure`, `aperture_f`, `total_integration_sec`, `processing_software`, `processing_notes`, `ethics_original_ack` (BOOL), `ethics_no_ai_ack` (BOOL), `ethics_license_ack` (BOOL), `status` (`PENDING_VERIFICATION` \| `APPROVED` \| `SHORTLISTED` \| `DISQUALIFIED` \| `WITHDRAWN`), `moderation_note`, `created_at`, `updated_at` | Core entry record + EXIF telemetry + ethics sign-off |
| `submission_files` | `id` (UUID PK), `submission_id` (FK `submissions`), `file_kind` (`PROCESSED` \| `RAW_VERIFICATION` \| `STACKED_MASTER`), `storage_bucket`, `storage_path`, `mime_type`, `file_size_bytes`, `sha256_hash`, `width_px`, `height_px`, `created_at` | Tracks public processed images and private RAW/master files |
| `judge_scores` | `id` (UUID PK), `submission_id` (FK), `judge_id` (FK `auth.users`), `technical_quality` (0–30), `processing_skill` (0–25), `composition_aesthetics` (0–25), `difficulty_execution` (0–20), `total_score` (GENERATED ALWAYS AS sum), `comments`, `updated_at`, UNIQUE(`submission_id`, `judge_id`) | Auditable 100-point rubric marksheets |
| `awards` | `id` (UUID PK), `track`, `category`, `award_title`, `placement` (`CHAMPION` \| `WINNER` \| `RUNNER_UP` \| `SECOND_RUNNER_UP` \| `SPECIAL`), `submission_id` (FK), `published` (BOOL), `display_order` | Official Jan 8, 2027 winners & Hall of Fame mapping |
| `public_votes` | `id` (UUID PK), `submission_id` (FK), `voter_fingerprint_or_user` (TEXT), `ip_hash`, `created_at`, UNIQUE(`submission_id`, `voter_fingerprint_or_user`) | People's Choice vote tracking (active Dec 28 – Jan 1) |
| `announcements` | `id` (UUID PK), `title`, `body`, `tag` (`SUBMISSIONS` \| `WEBINARS` \| `JUDGING` \| `RESULTS` \| `COMMUNITY`), `is_pinned` (BOOL), `cta_label`, `cta_href`, `published_at`, `created_by` | Mission Control live updates feed |
| `webinars` | `id` (UUID PK), `module_code`, `title`, `description`, `scheduled_start`, `scheduled_end`, `status` (`UPCOMING` \| `LIVE` \| `RECORDED`), `zoom_url`, `youtube_replay_url`, `speaker_ids` (UUID[]), `display_order` | Zoom webinar modules & schedules |
| `speakers` | `id` (UUID PK), `name`, `role_title`, `affiliation`, `country`, `bio`, `avatar_url`, `topic_tags` (TEXT[]), `social_url` | Resource personnel (Seti Astro, Thamara Dasantha, Gayana Gunasekara, etc.) |
| `audit_logs` | `id` (UUID PK), `actor_id` (FK), `action`, `entity_type`, `entity_id`, `metadata` (JSONB), `created_at` | Immutable log for moderation, scoring, and winner publishing |

### 4.3 Critical Database Constraints & Row-Level Security (RLS)
- **PostgreSQL Trigger (`enforce_submission_rules`):** Before `INSERT` on `submissions`:
  1. Verifies `now()` is within active submission window (unless admin override).
  2. Verifies `competitors.date_of_birth` qualifies for `YOUNG` (age ≤ 18 on `2026-12-28`).
  3. Verifies `competitors.locked_track IS NULL OR competitors.locked_track = NEW.track`; sets `locked_track` on first active submission.
  4. Enforces `COUNT(*) < 5` for `YOUNG` and `COUNT(*) < 3` per `category` for `OPEN` (excluding `WITHDRAWN`).
- **RLS Policies:**
  - `submissions`: Public `SELECT` only when `status IN ('APPROVED', 'SHORTLISTED')` or linked to a published award; Competitor `SELECT` own rows; `admin`/`judge` `SELECT` all rows.
  - `competitors`: Never publicly readable! Only owning user (`auth.uid() = id`) and `admin` can read PII (`date_of_birth`, `whatsapp_phone`, `email`). Public gallery queries join only safe display fields (`full_name`, `affiliation`, `district`) via a restricted PostgreSQL `VIEW` (`public_gallery_entries`).
  - `submissions-raw-private` Storage Bucket: Zero anonymous/public access; signed URLs generated exclusively inside server-verified `admin`/`judge` or owning-competitor actions.

---

## 5. Visual Design System & UI/UX Specification

The full visual design system, CSS custom properties, typography scale, component specifications, and canonical 5-page sitemap are defined in **[DESIGN_SYSTEM.md](file:///c:/Users/navid/Desktop/SEDS%20Juniors/Lumina/docs/DESIGN_SYSTEM.md)**. Key baseline tokens derived from the official **Lumina '26** flyer:

| Token / Element | Exact Specification | Usage |
| :--- | :--- | :--- |
| **Primary Canvas** | `#030816` to `#07132B` radial/linear gradient + subtle procedural starfield noise | Page background, Darkroom Lightbox |
| **Frosted Alpine Glass** | `rgba(12, 27, 56, 0.65)` + `backdrop-blur-md` + `1px solid rgba(148, 197, 255, 0.16)` + subtle `1px` top inner highlight | All cards, stat strips, modal drawers, admin panels |
| **Primary Accent** | `#7DD3FC` / `#38BDF8` (Celestial Moonlight Cyan) | Active tabs, glowing borders, primary CTAs, orbital progress |
| **Secondary Glow** | `#F0F9FF` with `0 0 24px rgba(125, 211, 252, 0.35)` | Hero **LUMINA '26** wordmark, active milestone badges |
| **Brand Alert Accent** | `#EF4444` / `#DC2626` (SEDS Juniors Crimson) | `"LIVE NOW"` webinar badges, Dec 24–28 closing countdowns, prohibited matrix column |
| **Text Hierarchy** | Primary `#F8FAFC`, Secondary `#94A3B8`, Muted/Technical `#64748B` | Body copy, descriptions, technical captions |
| **Display Typography** | *Cinzel* or *Cormorant Garamond* | `"LUMINA '26"` luminous wordmark |
| **UI & Headings** | *Plus Jakarta Sans* (tracking `-0.02em`) | Section headers, navigation, forms, cards |
| **Telemetry / Mono** | *JetBrains Mono* (`tabular-nums`) | EXIF strings (`ISO 1600 • f/2.8 • 180s`), `DD:HH:MM:SS` countdowns, Entry IDs, rubric scores |
| **Atmospheric Motifs** | Starfield backdrop, faint diagonal meteor streak, soft lunar halo behind hero card, crisp alpine horizon SVG dividers | Subtle depth layers (respecting `prefers-reduced-motion`) |

---

## 6. Non-Functional Requirements (NFRs)

1. **Performance & Mobile Bandwidth:**
   - Gallery uses responsive `next/image` sizing (`sizes="(max-width: 768px) 100vw, 33vw"`) and lazy loading; Lighthouse Performance ≥ 90 on `/` and `/gallery`.
   - Zero large client bundles for admin/charting libraries leaked onto public pages.
2. **Reliability & Resumable Uploads:**
   - RAW/verification uploads up to 150 MB use TUS resumable chunked transfers (`tus-js-client` against Supabase Storage TUS endpoint) with retry/resume on flaky Sri Lankan mobile 4G connections.
3. **Security & Anti-Abuse:**
   - Strict server-side Zod validation + PostgreSQL RLS + Turnstile/rate-limiting on public voting and OTP requests.
   - Zero PII (`email`, `whatsapp_phone`, `date_of_birth`) or private RAW paths serialized in Next.js RSC props for public routes.
4. **Accessibility:**
   - WCAG 2.1 AA color contrast on `#030816` / `rgba(12, 27, 56, 0.65)` surfaces, full keyboard navigation (`Tab`, `Esc`, arrow keys in Darkroom Lightbox), and `prefers-reduced-motion` support for Framer Motion animations.
5. **Timezone Determinism:**
   - All competition cutoffs, countdowns, and `.ics` calendar exports compute strictly against `Asia/Colombo` (`UTC+05:30`), independent of the user's browser timezone.

---

## 7. Open Decisions & Reconciliation Checklist (Confirm Prior to Phase 0)

Per `overview.md` §7 and architectural trade-offs, the following **7 items** require organizer confirmation before implementation begins (with our recommended baseline shown):

| # | Decision Item | Reference | Recommended Baseline for Implementation |
| :--- | :--- | :--- | :--- |
| **D1** | **Single-Division vs. Multi-Category Rule** | `overview.md` §7.1 | "1 competitor can participate in 1 division only" (`YOUNG` OR `OPEN`). Within `OPEN`, competitors may enter multiple categories (up to 3 per category / 12 max). Young competitors eligible for `YOUNG` must pick either `YOUNG` or `OPEN`, not both. |
| **D2** | **Entry Limit Consistency** | `overview.md` §7.2 | Standardize on **5 entries max** for `YOUNG` and **3 entries per category (12 max)** for `OPEN` (superseding the earlier draft's "2 per category"). |
| **D3** | **Mobile Astrophotography Placement** | `overview.md` §7.3 | Keep **People and Space** as the 4th Open judged category and treat **Best Mobile Photograph** as a Special Award across mobile-captured entries (`is_mobile_capture = true`), with a dedicated `Mobile Only` gallery filter. |
| **D4** | **Capture Window End Date** | `overview.md` L7 vs L70/102 | Enforce **January 1, 2026 – December 28, 2026** (matching the Submission Closing Date of Dec 28, 2026). |
| **D5** | **Competitor Authentication Mechanism** | Architecture | **Supabase Passwordless Email OTP / Magic Link** (zero passwords to forget, securely gates RAW re-uploads and Track My Entries). |
| **D6** | **People's Choice Voting Mechanism** | `overview.md` §4.5 & Prompt | **Hybrid:** In-app People's Choice voting button (Turnstile + authenticated/rate-limited vote count) paired with direct links to the official SEDS Juniors social media showcase posts if the committee aggregates social likes. |
| **D7** | **Backend Provider Selection** | Prompt | **Supabase** (PostgreSQL + Auth + RLS + TUS Resumable Storage) over Firebase, due to relational quota/track-lock constraints and SQL rubric aggregation. |
