# Lumina '26 — Astrophotography Competition Portal

Official web platform for **Lumina '26**, the nationwide virtual astrophotography competition organized by **SEDS Juniors Sri Lanka**.

## Tech Stack

- **Framework:** Next.js 15 (App Router, React 19, TypeScript)
- **Styling & Motion:** Tailwind CSS, Framer Motion, Lucide React
- **Forms & Validation:** React Hook Form, Zod, EXIF metadata extraction (`exifr`, lazy-loaded)
- **Backend & Storage:** Supabase (PostgreSQL with Row Level Security, Auth, Storage)
- **Hosting:** Vercel
- **Testing:** Vitest

## Architecture Overview

- **Public Pages:** `/` (landing & countdown), `/overview` (tracks, categories, special awards, timeline), `/rules` (official regulations & PDF download), `/gallery` & `/gallery/[id]` (verified public exhibition & voting), `/team` (organizing committee & contact).
- **Competitor Portal:** `/login`, `/reset-password`, `/auth/callback` (PKCE & OTP email verification), `/submit` (4-step submission/edit wizard with Full HD & 4 MB JPEG checks), `/submissions` (personal quota tracker, status view, edit & withdraw).
- **Admin Panel:** `/admin` + `/api/admin/*` — authenticated exclusively via Supabase Auth accounts assigned `role = 'admin'` in `public.user_roles`. Supports submission moderation (`PENDING_VERIFICATION`, `APPROVED`, `SHORTLISTED`, `DISQUALIFIED`), audit logging, site mode overrides (`PRE_SUBMISSION`, `SUBMISSIONS_OPEN`, `SUBMISSIONS_CLOSED`, `ARCHIVE`), and admin test-submission overrides.
- **Database Security:**
  - Only two roles exist in `public.app_role`: `competitor` and `admin`. All tables enforce Row Level Security (RLS).
  - Direct reads on `public.submissions` and `public.public_votes` are restricted to owners and admins; public exhibition data is served via `/api/gallery` and `/gallery/[id]` using an explicit server-side column allowlist.
  - Database `SECURITY DEFINER` helpers and triggers live in the non-exposed `private` schema and enforce competition windows, age eligibility (Young ≤ 18 as of Dec 31, 2026), permanent track locking, category quotas (5 Young / 3 per Open category), and re-verification on edits.

## Environment Variables

Copy `.env.example` to `.env.local` for local development, and configure the same keys in Vercel Project Settings for production:

| Variable | Scope | Required | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Yes | Your Supabase project URL (`https://<ref>.supabase.co`). |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Yes | Supabase `anon` public API key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server Only | Yes | Supabase `service_role` key used strictly by `/api/admin/*` routes. Never expose to the browser. |
| `NEXT_PUBLIC_SITE_URL` | Client & Server | Yes (Prod) | Canonical HTTPS origin (e.g., `https://lumina.sedsjuniors.sedssl.org`) used for SEO metadata, sitemap, OpenGraph, and auth callbacks. |

> **Admin Access:** Admin sign-in on `/admin` uses standard Supabase Auth email/password accounts granted `'admin'` in `public.user_roles`. No hardcoded or env-var admin passwords are used.

## Local Development Setup

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   ```bash
   cp .env.example .env.local
   ```

   Fill in your Supabase URL, anon key, service role key, and set `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.

3. **Initialize the Supabase database**

   - **Fresh project:** Run [`supabase/setup_all.sql`](supabase/setup_all.sql) in the Supabase SQL Editor.
   - **Existing project:** Run migrations in [`supabase/migrations/`](supabase/migrations/) sequentially (`0001` through `0008`) and [`supabase/seed.sql`](supabase/seed.sql).

4. **Grant admin access to your organizer account**

   After creating your account via `/login` or Supabase Auth Dashboard, run in the Supabase SQL Editor:

   ```sql
   INSERT INTO public.user_roles (user_id, role)
   SELECT id, 'admin'::public.app_role
   FROM auth.users
   WHERE email = 'organizer@example.com'
   ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
   ```

5. **Run locally**

   ```bash
   npm run dev
   ```

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start local Next.js dev server with Turbopack |
| `npm run build` | Build production bundle |
| `npm run start` | Run production server locally |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Run ESLint |
| `npm test` | Run Vitest unit tests |

## Production Deployment (Supabase + Vercel)

1. Provision a Supabase project and run [`supabase/setup_all.sql`](supabase/setup_all.sql).
2. In **Supabase → Authentication → URL Configuration**, set **Site URL** to your production domain and add `https://<your-domain>/auth/callback` to **Redirect URLs**. Enable **Leaked Password Protection** under **Authentication → Password Security** (if available on your plan).
3. Optionally paste [`supabase/templates/confirm_signup.html`](supabase/templates/confirm_signup.html) into **Supabase → Authentication → Email Templates → Confirm signup**.
4. Import the repository in **Vercel** (Framework Preset: `Next.js`), add the four environment variables above, and deploy.
5. Assign `'admin'` in `public.user_roles` to organizer account(s) and verify `/`, `/gallery`, `/login`, `/submit`, and `/admin`.
