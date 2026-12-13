# Admin Operations & Moderation Guide

This guide explains how Organizing Committee administrators access **Admin Mode**, verify submissions, protect the public gallery, and manage competition phases, announcements, and webinars.

---

## 1. Accessing Admin Mode (`/admin`)

- **No Public Links**: `/admin` is intentionally omitted from the Navbar, Footer, Login page, and `robots.ts` (`index: false, follow: false`).
- Navigate directly to **`/admin`** in your browser.

### Two Supported Sign-In Methods
Handled by [`src/app/api/admin/auth/route.ts`](../../src/app/api/admin/auth/route.ts) and [`src/lib/auth/adminSession.ts`](../../src/lib/auth/adminSession.ts):

1. **Environment Credentials (`ADMIN_EMAIL` & `ADMIN_PASSWORD`)**:
   - Configured in `.env.local` (server-side only).
   - Uses constant-time comparison (`timingSafeEqualStr`) and issues an HMAC-SHA256 signed `HttpOnly` cookie (`lumina_admin_session`, valid for 12 hours).
   - If a matching Supabase Auth user exists with the same email, their `userId` is automatically linked for `audit_logs` and `judge_scores`.
2. **Supabase Auth Account with `admin` Role**:
   - Any registered Supabase user whose `user_id` has `role = 'admin'` in `public.user_roles` can sign in on `/admin`.
   - To promote a registered user in the Supabase SQL Editor:
     ```sql
     INSERT INTO public.user_roles (user_id, role)
     SELECT id, 'admin'::public.app_role
     FROM auth.users
     WHERE email = 'your-admin@example.com'
     ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
     ```

---

## 2. Admin Workbench Overview

Once signed in, the top bar displays:
- Your active role (`admin` or `judge`) and email.
- The current **Phase Override** status (e.g., `Auto (Live Schedule)` or `SUBMISSIONS_OPEN`).
- A **KPI Summary Strip** showing live counts for:
  - `Pending Review`
  - `Approved (Gallery)`
  - `Shortlisted`
  - `Disqualified`
  - `Young Active`
  - `Open Active`
- Three tabs (Judges see `Verification` in read-only mode + `Judging Rubric`; Admins see all three):
  1. **Verification (`MODERATION`)**
  2. **Judging Rubric (`JUDGING`)**
  3. **Portal Controls (`CONTROLS`)**

---

## 3. Verification & Gallery Approval Queue

### How Gallery Abuse Protection Works
- Every new submission and every competitor-edited submission is forced to `PENDING_VERIFICATION` by PostgreSQL triggers (`enforce_submission_rules` and `enforce_submission_update`).
- The public gallery view (`public.public_gallery_entries`) **only** returns rows where `status IN ('APPROVED', 'SHORTLISTED')`.
- Therefore, **no unverified or swapped image can ever appear on `/gallery` without explicit Admin approval**.

### Verification Checklist
1. By default, the queue filters to **Pending (`PENDING_VERIFICATION`)**. You can also filter by `All`, `Approved`, `Shortlisted`, `Disqualified`, `Withdrawn`, Track (`YOUNG` / `OPEN`), or search by entry code, title, photographer name/email, location, or camera.
2. Select an entry from the left queue to inspect:
   - **Image & Spec Check**: Preview image, pixel dimensions (`width × height`), file size, and full-image link. Verify Full HD (`≥ 1920 × 1080`), `≤ 4 MB` JPEG, and absence of watermarks/borders/text overlays.
   - **Raw Data & Verification Proof**: Click **Open Google Drive Proof** to inspect the competitor's unedited RAW/subframes and setup photo or workflow screenshots. *(Legacy entries uploaded before the Drive workflow show an **Open Legacy Private RAW (5m Link)** button backed by a 300-second signed URL from `submissions-raw-private`.)*
   - **Competitor & Capture Info**: Name, email, WhatsApp phone, affiliation, district, capture date(s), location, and sky conditions.
   - **Equipment & Workflow**: Camera/phone, OTA/lens, mount, guiding, focal length, aperture, ISO, single exposure, total integration time, stacking frame counts, and full processing workflow.
   - **Special Award Opt-Ins**: Badges for `Most Popular`, `Best Mobile` (verify `mobileSpecs`), and `Best Astroprocessor` (verify detailed workflow).

### Moderation Actions
Enter an optional **Moderation Note** (visible to the competitor on `/submissions`) and click one of the 4 actions:

| Action | Resulting Status | Effect on Public Gallery & Competitor |
| :--- | :--- | :--- |
| **Approve for Gallery** | `APPROVED` | Immediately visible on `/gallery` and `/gallery/[id]`. |
| **Shortlist** | `SHORTLISTED` | Visible on `/gallery` (including the **Shortlisted** tab) and prioritized for final judging. |
| **Reject / Disqualify** | `DISQUALIFIED` | Hidden from `/gallery`; competitor sees `Disqualified` + your Moderation Note on `/submissions`. |
| **Unpublish** | `PENDING_VERIFICATION` | Removes a previously approved/shortlisted entry from `/gallery` and returns it to the pending queue. |

Every moderation action sends `PATCH /api/admin/submissions` (`action: "moderate"`), updates `public.submissions`, and writes an entry to `public.audit_logs` (`MODERATE_<STATUS>`).

---

## 4. Portal Controls (`CONTROLS` Tab — Admin Only)

### A. Competition Phase Override (Testing & Operations)
Allows you to override the automatic SLST schedule stored in `public.competition_settings` (`id = 1`):
- **`Auto (Live Schedule)` (`null`)**: Follows official dates (`Dec 14 – Dec 31, 2026` submissions, `Jan 4 – 8, 2027` voting, etc.).
- **`SUBMISSIONS_OPEN` (Test Mode)**: Opens submission creation and editing immediately — use this before Dec 14, 2026 to test the portal end-to-end, then switch back to **Auto (Live Schedule)** before launch.
- **`CLOSING_SOON`**: Shows urgent closing banner while still accepting entries.
- **`VOTING_AND_JUDGING`**: Locks submissions and activates public voting.
- **`RESULTS_AWAITING`**: Locks submissions and voting while judging finalizes.
- **`RESULTS_PUBLISHED`**: Enables winner badges and `/gallery?mode=winners`.
- **`ARCHIVED`**: Post-event exhibition archive.

> **Important**: Both the UI (`getCompetitionPhase`) and the PostgreSQL submission triggers (`enforce_submission_rules` / `enforce_submission_update`) read `competition_settings.phase_override`, so overriding to `SUBMISSIONS_OPEN` unlocks database inserts/updates as well.

### B. Publish Announcements
- Create announcements with a Title, Body, and Tag (`SUBMISSIONS`, `WEBINARS`, `JUDGING`, `RESULTS`).
- Immediately appears on the home/overview announcement feeds.

### C. Webinar Status & Zoom Links
- Switch each module (`Module 1`–`Module 3`) between `UPCOMING`, `LIVE`, and `RECORDED`.
- Paste the official Zoom Join URL (auto-saves on blur via `PATCH /api/admin/submissions` with `action: "webinar"`).
