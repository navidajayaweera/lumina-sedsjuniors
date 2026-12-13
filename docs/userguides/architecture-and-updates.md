# System Architecture & How Everything Is Updated

This document explains how state, authentication, submissions, moderation, judging, and competition phases are synchronized across the Next.js frontend, API routes, and Supabase PostgreSQL database.

---

## 1. High-Level Data Flow

```text
Browser (React / LuminaProvider)
  ├── Public & Competitor Actions ──▶ Supabase JS Client (RLS-enforced)
  │     ├── Read: public_gallery_entries, competition_settings, announcements, webinars, speakers
  │     ├── Auth: supabase.auth (signIn / signUp / signOut)
  │     ├── Storage: upload JPEG to submissions-public bucket
  │     └── Write: competitors, submissions, submission_files, public_votes
  │
  └── Admin & Judge Actions (/admin) ──▶ Next.js API Routes (Service Role + HMAC Cookie)
        ├── POST/GET/DELETE /api/admin/auth
        └── GET/PATCH /api/admin/submissions ──▶ Supabase Admin Client (bypasses RLS after session check)
```

---

## 2. Client State Management (`src/lib/data/store.tsx`)

`LuminaProvider` wraps the application and exposes `useLumina()`:
- **On Mount & Auth Change**: Calls `supabase.auth.getUser()` and subscribes to `onAuthStateChange`. Whenever auth changes, `loadData(currentUser)` runs:
  1. Fetches public data in parallel: `competition_settings` (`id = 1`), `public_gallery_entries`, `announcements`, `webinars`, and `speakers`.
  2. If `currentUser` exists, fetches `user_roles`, `competitors`, own `submissions` (with `submission_files`), and own `public_votes`.
  3. If the user's Supabase role is `admin` or `judge`, also loads `allSubmissions` and own `judge_scores`.
- **Mutations**: Every mutation (`submitEntry`, `updateEntry`, `withdrawSubmission`, `toggleVote`, etc.) writes to Supabase and immediately calls `loadData(user)` to re-sync UI state.
- **Admin Page Sync**: After any `PATCH /api/admin/submissions` succeeds in `/admin`, the UI calls both `loadAdminData()` (refreshes the admin workbench) and `refreshPublicStore()` (refreshes `LuminaProvider` so `/gallery` and live phase banners update immediately).

---

## 3. How Submissions & Edits Are Processed and Protected

### Creating a Submission (`submitEntry`)
1. Upserts the competitor's profile in `public.competitors`.
2. Uploads the processed JPEG (`.jpg` / `.jpeg`, ≤ 4 MB, ≥ 1920×1080) to `submissions-public/<user_id>/<submission_id>/processed.jpg`.
3. Inserts into `public.submissions`. **Before insert**, PostgreSQL trigger `trg_enforce_submission_rules` (`enforce_submission_rules()`) runs:
   - Checks `competition_settings` (`phase_override` is `SUBMISSIONS_OPEN` / `CLOSING_SOON`, or `now()` is between `submissions_open_at` and `submissions_close_at`).
   - Checks Young track age (`date_of_birth >= '2008-01-01'`).
   - Checks `competitors.locked_track` (must be `NULL` or match `NEW.track`).
   - Checks active entry quotas (`5` for Young, `3` per Open category).
   - **Forces `NEW.status := 'PENDING_VERIFICATION'`** (cannot be bypassed by client payloads).
   - Generates sequential `entry_code` (`LUM26-<YNG|OPN>-<CAT>-<NNN>`).
   - Sets `competitors.locked_track = NEW.track` if it was `NULL`.
4. Inserts the `PROCESSED` file metadata row into `public.submission_files`. If `submissions` insert fails, the uploaded JPEG is automatically cleaned up from storage.

### Editing / Replacing an Entry (`updateEntry`)
1. Optionally uploads a new JPEG to `submissions-public/<user_id>/<submission_id>/processed-<timestamp>.jpg`.
2. Updates `public.submissions` and upserts `public.submission_files` (`onConflict: "submission_id,file_kind"`).
3. **Before update**, PostgreSQL trigger `trg_enforce_submission_update` (`enforce_submission_update()`) runs:
   - If the caller is `admin` (via `user_roles` or service-role `auth.uid() IS NULL`), allows the update freely.
   - If the caller is a competitor:
     - Verifies the submission window is still open.
     - Locks immutable fields (`competitor_id`, `entry_code`, `track`, `moderation_note`).
     - If not withdrawing, **forces `NEW.status := 'PENDING_VERIFICATION'` and clears `moderation_note`**. This guarantees that replacing an image or editing metadata removes the entry from `/gallery` until an Admin re-verifies it.
     - Re-checks the 3-per-category cap if `category` changed.

### Withdrawing an Entry (`withdrawSubmission`)
1. Updates `status = 'WITHDRAWN'` on `public.submissions`.
2. **After update**, trigger `trg_sync_competitor_track_lock` (`sync_competitor_track_lock()`) counts remaining non-withdrawn entries for that competitor. If `0`, it sets `competitors.locked_track = NULL`, allowing the competitor to choose a different track.

---

## 4. How Admin & Judge Endpoints Work

### `/api/admin/auth`
- **GET**: Checks `getVerifiedAdminSession()` (first validates the `lumina_admin_session` HMAC cookie, then falls back to Supabase `auth.getUser()` + `public.user_roles`).
- **POST**:
  - *Path 1*: Compares `email` and `password` against `process.env.ADMIN_EMAIL` / `process.env.ADMIN_PASSWORD` using constant-time `timingSafeEqualStr`. Issues a 12-hour `HttpOnly` cookie signed with `ADMIN_SESSION_SECRET` (or `SUPABASE_SERVICE_ROLE_KEY`).
  - *Path 2*: Authenticates via `supabase.auth.signInWithPassword` and checks `public.user_roles` for `'admin'` or `'judge'`.
- **DELETE**: Clears the `lumina_admin_session` cookie.

### `/api/admin/submissions`
Every `GET` and `PATCH` call verifies `getVerifiedAdminSession()` first (returning `401` if unauthenticated) and uses `createAdminSupabaseClient()` (`SUPABASE_SERVICE_ROLE_KEY`):
- **GET**: Returns all `submissions` (joined with `competitors` PII and `submission_files`), `judgeMarks`, `phaseOverride`, `announcements`, and `webinars`.
- **PATCH** supports 6 actions:
  - `moderate` *(admin only)*: Updates `submissions.status` & `moderation_note`, and logs `MODERATE_<STATUS>` to `audit_logs`.
  - `score` *(admin or judge)*: Clamps rubric values (`25/25/20/15/15`) and upserts `public.judge_scores`.
  - `phase` *(admin only)*: Updates `competition_settings.phase_override`.
  - `announcement` *(admin only)*: Inserts into `public.announcements`.
  - `webinar` *(admin only)*: Updates `public.webinars` (`status`, `zoom_url`, `youtube_replay_url`).
  - `raw_url` *(admin or judge)*: Generates a 300-second signed URL for legacy files in `submissions-raw-private`.

---

## 5. Security, RLS & Privacy Boundaries

- **PII & Private Proof Isolation**:
  - `competitors` (email, WhatsApp phone, DOB) is readable only by the owner, `admin`, or `judge`.
  - `public.public_gallery_entries` is a database `VIEW` exposing **only** `APPROVED` and `SHORTLISTED` entries, and explicitly **omits** `raw_drive_url`, `email`, `whatsapp_phone`, and `date_of_birth`.
- **Public Voting Integrity**:
  - `public_votes` requires `auth.uid() IS NOT NULL AND voter_key = auth.uid()::text` and enforces `UNIQUE (submission_id, voter_key)` to prevent anonymous or duplicate bot votes.
- **Storage Buckets**:
  - `submissions-public`: Public CDN read, authenticated write to own `<user_id>/...` folder, `4,194,304` byte limit, `image/jpeg` only.
  - `submissions-raw-private`: Private bucket (legacy), readable only by owner, `admin`, or `judge`.

---

## 6. Database Setup & Maintenance

- **Fresh or Existing Database**: Run [`supabase/setup_all.sql`](../../supabase/setup_all.sql) in the Supabase SQL Editor. It is idempotent and combines migrations `0001`–`0004` plus `seed.sql`.
- **Incremental Upgrade**: If upgrading an older `0001`–`0003` database, [`supabase/migrations/0004_rules_alignment.sql`](../../supabase/migrations/0004_rules_alignment.sql) aligns constraints, columns, the 5-area judging rubric, and the 4 MB JPEG bucket limit.
- **Verification Commands**:
  - `npm run typecheck` — TypeScript check
  - `npm run lint` — ESLint check
  - `npm test` — Vitest unit tests (`tests/unit/competition.test.ts`)
  - `npm run build` — Production Next.js build
