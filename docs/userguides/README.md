# Lumina '26 — User Guides & System Documentation

Welcome to the **Lumina '26 (Astrophotographer of the Year Sri Lanka 2026)** documentation suite, built for competitors, organizing committee admins, judging panel members, and maintainers.

---

## Documentation Index

| Guide | Audience | What It Covers |
| :--- | :--- | :--- |
| **[Competitor User Guide](./competitor-guide.md)** | Participants & Public | Account signup, track eligibility & locking, quotas, image & Google Drive proof requirements, 4-step `/submit` wizard, `/submissions` dashboard, editing/withdrawing, and public voting. |
| **[Admin Operations Guide](./admin-guide.md)** | Organizing Committee (`admin`) | Accessing `/admin`, dual authentication, Verification & Gallery Approval Queue, moderation statuses, Phase Override testing controls, announcements, webinars, and audit logs. |
| **[Judging Panel Guide](./judge-guide.md)** | Judging Panel (`judge` / `admin`) | Signing in, reviewing shortlisted & eligible entries, inspecting Drive raw proof, scoring the 5-area 100-point rubric, and evaluating special awards. |
| **[System Architecture & Data Updates](./architecture-and-updates.md)** | Developers & Maintainers | Client state (`LuminaProvider`), API routes, Supabase RLS, database triggers, `public_gallery_entries` view, storage buckets, and how every mutation updates the system. |

---

## System Overview

Lumina '26 is a full-stack **Next.js 15 (App Router)** + **Supabase** web application (`lumina-26`) tailored for SEDS Juniors Sri Lanka.

### Core Technology Stack
- **Frontend**: Next.js 15 (`src/app`), React 19, Tailwind CSS, Framer Motion, React Hook Form + Zod, `exifr` (client-side EXIF extraction).
- **Backend & Auth**: Supabase Auth, PostgreSQL (with Row-Level Security, views, and PL/pgSQL triggers), Supabase Storage (`submissions-public` and legacy `submissions-raw-private`), and Next.js Route Handlers (`/api/admin/auth`, `/api/admin/submissions`).
- **Admin Session Security**: HMAC-SHA256 signed `HttpOnly` cookie (`lumina_admin_session`, 12-hour TTL) backed by `ADMIN_EMAIL`/`ADMIN_PASSWORD` or Supabase `public.user_roles`.

---

## Role Matrix

| Role | How Assigned | Key Capabilities |
| :--- | :--- | :--- |
| **Public Visitor** | Unauthenticated | View `/`, `/overview`, `/rules`, `/team`, `/gallery`, `/gallery/[id]`, and `APPROVED`/`SHORTLISTED` entries via `public_gallery_entries`. |
| **Competitor** (`competitor`) | Default on Supabase signup | Submit up to track/category quotas, edit/replace or withdraw own entries on `/submissions`, and cast/toggle public votes on `/gallery`. |
| **Judge** (`judge`) | `public.user_roles` (`role = 'judge'`) | Access `/admin` (Verification read-only + Judging Rubric tab), inspect private Drive raw proof & competitor metadata, and save/update 100-point `judge_scores`. |
| **Admin** (`admin`) | `public.user_roles` (`role = 'admin'`) or `ADMIN_EMAIL`/`ADMIN_PASSWORD` | Full `/admin` access: moderate entries (`APPROVED`, `SHORTLISTED`, `DISQUALIFIED`, `PENDING_VERIFICATION`), score entries, override competition phase, publish announcements, and update webinars. |

---

## Official Competition Schedule (SLST / `UTC+05:30`)

Defined in [`src/lib/competition/constants.ts`](../../src/lib/competition/constants.ts) and [`src/lib/competition/phase.ts`](../../src/lib/competition/phase.ts):

| Phase / Milestone | Window (SLST) | System Behavior |
| :--- | :--- | :--- |
| **Capture Window** | Jan 1 – Dec 31, 2026 | Enforced by Zod (`step2EntrySchema`) and DB `CHECK` constraint on `submissions.capture_date`. |
| `PRE_LAUNCH` | Before Dec 14, 2026 | Submission inserts/updates blocked by DB triggers unless overridden in `/admin`. |
| `SUBMISSIONS_OPEN` | Dec 14 – Dec 26, 2026 | Competitors can submit, edit/replace, and withdraw entries. |
| `CLOSING_SOON` | Dec 27 – Dec 31, 2026 (11:59 PM) | Urgent countdown banner; submissions/edits still accepted until `2026-12-31T23:59:59+05:30`. |
| `VOTING_AND_JUDGING` | Jan 1 – Jan 8, 2027 (Public voting Jan 4 – 8) | Submissions locked; authenticated users can vote on `/gallery`; judges score entries. |
| `RESULTS_AWAITING` | Jan 9 – Jan 18, 2027 (6:00 PM) | Judging finalization before awards are published. |
| `RESULTS_PUBLISHED` | Jan 18 – Jan 21, 2027 | Published awards (`public.awards`) display on `/gallery?mode=winners`. |
| `ARCHIVED` | After Jan 21, 2027 | Permanent exhibition archive mode. |
