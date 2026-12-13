# Competitor User Guide

This guide walks participants through creating an account, preparing astrophotography files, submitting entries, managing quotas on `/submissions`, and participating in public voting.

---

## 1. Creating an Account & Signing In

1. Navigate to **`/login`** (or visit `/submit` or `/submissions` directly — you will see the **Competitor Account** sign-in panel).
2. Switch to **Create Account**, enter your email address and a password (minimum 6 characters), and submit.
3. **Email Verification**: Check your inbox (and spam folder) for the confirmation email and click the verification link (handled by `/auth/callback`).
4. Return to **Sign In** and log in with your verified email and password.

---

## 2. Competition Tracks, Eligibility & Quotas

Each participant may compete in **only one track**:

| Track | Eligibility | Categories | Entry Quota |
| :--- | :--- | :--- | :--- |
| **Young Competition** | Age **18 or below** as of December 31, 2026 (`DOB >= 2008-01-01`) | Single judging pool (tagged with a subject tag: *Deep Sky*, *Solar System*, *Nightscapes*, *People & Space*, or *Mobile Astrophotography*) | Max **5** active entries total |
| **Open Competition** | All Sri Lankan citizens regardless of age | 4 categories: **Deep Sky Imaging**, **Lunar, Solar & Planetary**, **Nightscapes**, **People & Space** | Max **3** per category (**12** active entries total) |

### Track Locking & Unlocking
- Submitting your **first** photograph automatically locks your `competitors.locked_track` in the database to `YOUNG` or `OPEN`.
- If you need to switch tracks before submissions close, **withdraw all** of your active entries on `/submissions`. When active entries drop to `0`, a database trigger (`sync_competitor_track_lock`) automatically resets `locked_track` to `NULL`.

---

## 3. Preparing Your Files Before Submitting

### A. Final Processed Exhibition Photograph
- **Format**: `.jpg` or `.jpeg` (sRGB color profile).
- **Maximum File Size**: **4 MB** (`4,194,304` bytes), enforced both in the browser and by the `submissions-public` Supabase Storage bucket.
- **Minimum Resolution**: **Full HD (`1920 × 1080` pixels)** — checked client-side as `longEdge >= 1920` and `shortEdge >= 1080` (supports both landscape and portrait orientations).
- **No Overlays**: Zero watermarks, borders, signatures, or text overlays.

### B. Google Drive Verification Folder (Required)
Instead of uploading large RAW files to the portal, provide a **Google Drive URL** (`drive.google.com` or `docs.google.com`) set to **"Anyone with the link can view"** containing:
- Original unedited single-exposure RAW file(s) **or** stacked subframes / unstretched master stack.
- Setup photograph(s) or processing workflow screenshots for authenticity verification.

> **Privacy Note**: Your `raw_drive_url` is stored privately and is **never** exposed in the public gallery (`public_gallery_entries`). Only Organizing Committee admins and judges can open it.

---

## 4. Submitting an Entry (`/submit`)

The submission portal is a **4-step validated wizard**:

### Step 1 — Competitor Details
- Full name, Date of Birth, School / Astronomy Society / Affiliation, Sri Lankan WhatsApp mobile number (`+947XXXXXXXX` or `07XXXXXXXX`), District, and Competition Track.
- If your DOB is before `2008-01-01`, the Young track is automatically disabled.

### Step 2 — Entry & Special Awards
- Photograph title (3–120 chars), Category (or Young Subject Tag), Primary Capture Date (**Jan 1 – Dec 31, 2026**), optional Additional Capture Dates, Capture Location, Sky Conditions (e.g., Bortle class, transparency, moon phase), and Subject Description (min 15 chars).
- **Special Award Opt-Ins** (optional):
  - **Most Popular Photograph**: Opts your entry into the Jan 4–8, 2027 public voting period.
  - **Best Mobile Photograph**: Requires complete mobile device specifications in Step 3 (model, sensor/lens, camera app/pro mode — min 8 chars).
  - **Best Astroprocessor of the Year**: Requires a comprehensive pre- and post-processing workflow breakdown in Step 3 (min 60 chars).

### Step 3 — Photo, Drive Proof & Gear Telemetry
- Upload your `.jpg` / `.jpeg` file. The browser automatically validates resolution and file size, and uses `exifr` to auto-fill Camera, ISO, Aperture, Focal Length, and Exposure Time when EXIF metadata is present.
- Paste your **Google Drive Verification URL**.
- Fill in Optics/Lens, Mount/Tracker, optional Guide Scope & Guide Camera, Focal Length, ISO/Gain, Aperture, Single-Frame Exposure, and Total Integration Time.
- If **Stacked Image** is toggled on, specify the **Lights** frame count (and optional Darks, Biases, Flats, Dark Flats).
- List all **Processing Software** and describe your **Complete Image Processing Workflow** (min 15 chars, or min 60 chars if opted into Best Astroprocessor).

### Step 4 — Ethics & Review
- Confirm all 4 mandatory declarations:
  1. 100% self-captured original data operated directly by you (no remote commercial observatories or stock data).
  2. Zero AI scene generation/upscaling, zero artificial sky replacement, and no watermarks/borders/text overlays.
  3. Google Drive link is set to *"Anyone with the link can view"* with original raw data + setup/workflow proof.
  4. Non-exclusive SEDS Juniors exhibition and (if opted in) social media voting license.
- Click **Submit Official Entry**. You will receive a sequential Entry Code (e.g., `LUM26-OPN-DSO-001` or `LUM26-YNG-GEN-002`).

---

## 5. Managing Your Submissions (`/submissions`)

> Note: Visiting `/track` automatically redirects to `/submissions`.

On `/submissions`, you can:
- **Monitor Quotas**:
  - *No entries yet*: Compare Young vs. Open tracks and start directly.
  - *Young track*: View overall `X / 5` progress bar and status counts.
  - *Open track*: View `X / 12` overall progress **plus** a 4-card category grid showing `used / 3` per category, with **Filter** and **Submit** buttons.
- **Check Verification Status**:
  - `PENDING_VERIFICATION`: Newly submitted or edited; awaiting committee review (hidden from `/gallery`).
  - `APPROVED`: Verified and live in `/gallery`.
  - `SHORTLISTED`: Selected as a finalist and live in `/gallery`.
  - `DISQUALIFIED`: Rejected by committee (check the **Committee Note** banner for details).
  - `WITHDRAWN`: Withdrawn by you; slot freed.
- **Edit / Replace (`/submit?edit=<id>`)**: Update metadata, swap the Google Drive link, or upload a replacement JPEG anytime before **December 31, 2026 (11:59 PM SLST)**.
  - **Important**: Any edit to an entry automatically resets its status to `PENDING_VERIFICATION` until re-approved by an admin.
- **Withdraw**: Click **Withdraw** and confirm to permanently withdraw the entry and free up your track/category slot.

---

## 6. Public Gallery, Darkroom Inspection & Voting (`/gallery`)

- Only `APPROVED` and `SHORTLISTED` entries appear in `/gallery` and `/gallery/[id]`.
- Click any photograph to open the **Darkroom Lightbox** for full-resolution inspection and complete acquisition/workflow telemetry.
- **Public Voting**: Click the heart icon on any gallery card to cast or remove your vote. Voting requires being signed in to a verified account (`public_votes` enforces one vote per `(submission_id, voter_key)`).

---

## 7. Webinars & Educational Resources (`/overview#webinars`)

> Note: `/webinars` redirects to `/overview#webinars`.

- View all 3 official webinar modules (*Foundations of Astrophotography*, *Deep-Sky & Solar System Imaging*, *Post-Processing & Data Reduction*), speaker profiles, and live Zoom / YouTube replay links.
- Download calendar invites (`.ics`) via `/api/webinars/[id]/ics`.
