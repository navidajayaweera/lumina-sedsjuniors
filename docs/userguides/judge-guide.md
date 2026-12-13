# Judging Panel Guide

This guide explains how members of the **Judging Panel** authenticate, inspect verified entries and raw proof, and submit scores using the Official 5-Area Judging Rubric.

---

## 1. Signing In as a Judge

1. Navigate directly to **`/admin`** (there are no public links to this page).
2. Sign in with your Supabase account credentials.
   - Your account must have `role = 'judge'` (or `'admin'`) in `public.user_roles`.
   - If an account still has the default `'competitor'` role, `/api/admin/auth` will return a `403` error displaying the user's UUID so an administrator can run:
     ```sql
     INSERT INTO public.user_roles (user_id, role)
     VALUES ('<USER_UUID>', 'judge'::public.app_role)
     ON CONFLICT (user_id) DO UPDATE SET role = 'judge';
     ```
3. Once authenticated, judges have access to:
   - **Verification (`MODERATION`)** tab — read-only inspection of all submissions, EXIF/gear telemetry, and Google Drive raw proof (moderation buttons and Portal Controls are restricted to `admin` role).
   - **Judging Rubric (`JUDGING`)** tab — interactive 100-point scorecard.

---

## 2. Inspecting Entries & Raw Proof

Before scoring an entry, judges can inspect:
- **Processed Photograph**: High-resolution preview in the Judging tab (or full details in the Verification tab).
- **Google Drive Raw Proof**: Click **Inspect Raw Data on Drive** to verify raw subframes, unedited single exposures, and setup/workflow screenshots.
- **Metadata & Workflow**: Review camera, optics, mount, guiding, integration time, stacking counts, and complete pre-/post-processing workflow notes in the Verification tab.

Use the **Select Entry to Evaluate** dropdown at the top of the `JUDGING` tab to switch between any non-withdrawn submission (`[STATUS] ENTRY_CODE — Title (Photographer)`).

---

## 3. Official 5-Area Judging Rubric (100 Points Total)

Defined in [`src/lib/competition/constants.ts`](../../src/lib/competition/constants.ts) (`JUDGING_RUBRIC`) and enforced by `public.judge_scores`:

| # | Evaluation Area | Max Points | Judging Focus |
| :--- | :--- | :---: | :--- |
| **1** | **Technical Execution** | **25** | Focus accuracy, tracking precision, exposure balance, noise control, calibration quality, and effective utilization of equipment. |
| **2** | **Image Processing Quality** | **25** | Natural color calibration, dynamic range management, detail preservation without over-sharpening or artifacts, and authentic processing standards. |
| **3** | **Composition & Visual Impact** | **20** | Framing, balance between celestial and terrestrial elements, aesthetic appeal, and overall visual storytelling. |
| **4** | **Scientific & Astronomical Value** | **15** | Rarity, timing, or astronomical significance of the captured target or phenomenon, and accuracy of the accompanying description. |
| **5** | **Workflow Transparency & Authenticity** | **15** | Completeness of submitted acquisition metadata, clarity of processing documentation, and verification against raw capture files. |
| | **Total** | **100** | Automatically computed in PostgreSQL as a `GENERATED ALWAYS AS` column (`total_score`). |

---

## 4. Saving & Updating Marks

1. Adjust the 5 sliders (`0` up to each criterion's maximum). The live total updates in real time (`X / 100`).
2. Add optional **Judge Feedback** in the comments box.
3. Click **Save Judge Marksheet**.
   - Sends `PATCH /api/admin/submissions` with `action: "score"`.
   - Upserts into `public.judge_scores` keyed by `(submission_id, judge_id)`, meaning each judge maintains their own independent marksheet per submission and can revise it anytime before results are finalized.
   - Server-side validation clamps each criterion to its official maximum (`25 / 25 / 20 / 15 / 15`).

---

## 5. Special Awards Evaluation

In addition to track/category placements, judges and organizers evaluate Special Open Awards flagged on entries:
- **Best Mobile Photograph** (`is_mobile_capture = true`): Verify `mobile_specs` and raw mobile capture files on Drive.
- **Best Astroprocessor of the Year** (`astroprocessor_opt_in = true`): Evaluate both pre-processing and post-processing depth in `processing_notes` and Drive workflow proof.
- **Most Popular Photograph** (`most_popular_opt_in = true`): Determined by public votes (`public_votes`) during **January 4 – 8, 2027**.
