-- Lumina '26 Production Supabase Setup Script (Lean, Hardened & Idempotent)
-- Authoritative Timezone: Asia/Colombo (UTC+05:30)
-- Safe to run in Supabase SQL Editor on a fresh database.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUMS, SCHEMAS & SEQUENCES
-- ============================================================================

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, anon;

DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('competitor', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.competition_track AS ENUM ('YOUNG', 'OPEN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.submission_category AS ENUM (
    'DEEP_SKY',
    'SOLAR_SYSTEM',
    'NIGHTSCAPES',
    'PEOPLE_AND_SPACE',
    'YOUNG_GENERAL'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.submission_status AS ENUM (
    'PENDING_VERIFICATION',
    'APPROVED',
    'SHORTLISTED',
    'DISQUALIFIED',
    'WITHDRAWN'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.file_kind AS ENUM ('PROCESSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.award_placement AS ENUM (
    'CHAMPION',
    'WINNER',
    'RUNNER_UP',
    'SECOND_RUNNER_UP',
    'SPECIAL'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE SEQUENCE IF NOT EXISTS public.submission_code_seq START 1;

-- ============================================================================
-- 2. CORE TABLES
-- ============================================================================

-- Role mapping ('competitor' or 'admin')
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'competitor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Global competition schedule & site mode override
CREATE TABLE IF NOT EXISTS public.competition_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  phase_override TEXT CHECK (
    phase_override IS NULL
    OR phase_override IN ('PRE_SUBMISSION', 'SUBMISSIONS_OPEN', 'SUBMISSIONS_CLOSED', 'ARCHIVE')
  ),
  voting_open BOOLEAN NOT NULL DEFAULT false,
  submissions_open_at TIMESTAMPTZ NOT NULL DEFAULT '2026-12-14T00:00:00+05:30',
  submissions_close_at TIMESTAMPTZ NOT NULL DEFAULT '2026-12-31T23:59:59+05:30',
  voting_close_at TIMESTAMPTZ NOT NULL DEFAULT '2027-01-08T23:59:59+05:30',
  results_publish_at TIMESTAMPTZ NOT NULL DEFAULT '2027-01-18T18:00:00+05:30',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Competitor profiles (PII strictly protected by RLS)
CREATE TABLE IF NOT EXISTS public.competitors (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  affiliation TEXT NOT NULL DEFAULT '',
  whatsapp_phone TEXT NOT NULL,
  email TEXT NOT NULL,
  district TEXT NOT NULL,
  nic_number TEXT,
  locked_track public.competition_track,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Submissions (aligned strictly with finalized rules & form fields)
CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_code TEXT NOT NULL UNIQUE,
  competitor_id UUID NOT NULL REFERENCES public.competitors(id) ON DELETE CASCADE,
  track public.competition_track NOT NULL,
  category public.submission_category NOT NULL,
  subject_tag TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  capture_date DATE NOT NULL CHECK (capture_date >= '2026-01-01' AND capture_date <= '2026-12-31'),
  capture_dates_extra TEXT,
  capture_location TEXT NOT NULL,
  sky_conditions TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL,
  most_popular_opt_in BOOLEAN NOT NULL DEFAULT false,
  is_mobile_capture BOOLEAN NOT NULL DEFAULT false,
  astroprocessor_opt_in BOOLEAN NOT NULL DEFAULT false,
  camera_model TEXT NOT NULL,
  optics_model TEXT NOT NULL DEFAULT '',
  mount_tracker TEXT NOT NULL DEFAULT '',
  mobile_specs TEXT,
  shutter_exposure TEXT NOT NULL,
  processing_software TEXT NOT NULL DEFAULT '',
  processing_notes TEXT NOT NULL DEFAULT '',
  raw_drive_url TEXT CHECK (
    raw_drive_url IS NULL
    OR btrim(raw_drive_url) = ''
    OR raw_drive_url ~* '^https?://'
  ),
  ethics_original_ack BOOLEAN NOT NULL CHECK (ethics_original_ack = true),
  ethics_no_ai_ack BOOLEAN NOT NULL CHECK (ethics_no_ai_ack = true),
  ethics_license_ack BOOLEAN NOT NULL CHECK (ethics_license_ack = true),
  status public.submission_status NOT NULL DEFAULT 'PENDING_VERIFICATION',
  moderation_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Processed JPEG exhibition file metadata (1 processed image per submission)
CREATE TABLE IF NOT EXISTS public.submission_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  file_kind public.file_kind NOT NULL DEFAULT 'PROCESSED',
  storage_bucket TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  width_px INTEGER,
  height_px INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, file_kind)
);

-- Official Awards (displayed in Gallery "Winners" tab when published)
CREATE TABLE IF NOT EXISTS public.awards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track public.competition_track NOT NULL,
  category public.submission_category,
  award_title TEXT NOT NULL,
  placement public.award_placement NOT NULL,
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  published BOOLEAN NOT NULL DEFAULT false,
  display_order INTEGER NOT NULL DEFAULT 0
);

-- People's Choice Public Votes (authenticated accounts only)
CREATE TABLE IF NOT EXISTS public.public_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  voter_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, voter_key)
);

-- Admin Moderation Audit Trail
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_submissions_competitor_active
  ON public.submissions(competitor_id, category)
  WHERE status <> 'WITHDRAWN';

CREATE INDEX IF NOT EXISTS idx_submissions_public_gallery
  ON public.submissions(created_at DESC)
  WHERE status IN ('APPROVED', 'SHORTLISTED');

CREATE INDEX IF NOT EXISTS idx_submissions_status_created
  ON public.submissions(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_public_votes_submission
  ON public.public_votes(submission_id);

CREATE INDEX IF NOT EXISTS idx_public_votes_voter
  ON public.public_votes(voter_key);

CREATE INDEX IF NOT EXISTS idx_awards_submission_published
  ON public.awards(submission_id, display_order)
  WHERE published = true;

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON public.audit_logs(entity_type, entity_id);

-- ============================================================================
-- 4. PRIVATE SECURITY DEFINER FUNCTIONS & TRIGGERS (Not Exposed to PostgREST)
-- ============================================================================

CREATE OR REPLACE FUNCTION private.has_role(target_role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = target_role
  );
$$;

REVOKE ALL ON FUNCTION private.has_role(public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(public.app_role) TO authenticated, anon;

-- Auto-create default competitor role & profile when a new user signs up
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_full_name TEXT;
  v_dob_text TEXT;
  v_dob DATE;
  v_phone TEXT;
  v_affiliation TEXT;
  v_district TEXT;
  v_track_text TEXT;
  v_track public.competition_track;
BEGIN
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'competitor')
  ON CONFLICT (user_id) DO NOTHING;

  v_full_name := NULLIF(btrim(COALESCE(v_meta->>'full_name', '')), '');
  v_dob_text := NULLIF(btrim(COALESCE(v_meta->>'date_of_birth', '')), '');
  v_phone := NULLIF(btrim(COALESCE(v_meta->>'whatsapp_phone', '')), '');
  v_affiliation := btrim(COALESCE(v_meta->>'affiliation', ''));
  v_district := NULLIF(btrim(COALESCE(v_meta->>'district', '')), '');
  v_track_text := UPPER(btrim(COALESCE(v_meta->>'selected_track', '')));

  IF v_full_name IS NOT NULL AND v_dob_text ~ '^\d{4}-\d{2}-\d{2}$' AND v_phone IS NOT NULL AND v_district IS NOT NULL THEN
    v_dob := v_dob_text::date;

    IF v_track_text = 'YOUNG' AND v_dob >= DATE '2008-01-01' THEN
      v_track := 'YOUNG';
    ELSIF v_track_text IN ('YOUNG', 'OPEN') THEN
      v_track := 'OPEN';
    ELSE
      v_track := NULL;
    END IF;

    INSERT INTO public.competitors (
      id,
      full_name,
      date_of_birth,
      affiliation,
      whatsapp_phone,
      email,
      district,
      locked_track,
      created_at,
      updated_at
    )
    VALUES (
      NEW.id,
      v_full_name,
      v_dob,
      v_affiliation,
      v_phone,
      COALESCE(NEW.email, ''),
      v_district,
      v_track,
      now(),
      now()
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.handle_new_auth_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_auth_user();

-- Prevent non-admins from changing locked_track once chosen
CREATE OR REPLACE FUNCTION private.prevent_locked_track_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ) INTO v_is_admin;

  IF v_is_admin THEN
    RETURN NEW;
  END IF;

  IF OLD.locked_track IS NOT NULL AND NEW.locked_track IS DISTINCT FROM OLD.locked_track THEN
    RAISE EXCEPTION 'Competition track cannot be changed once selected.';
  END IF;

  IF OLD.locked_track IS NULL AND NEW.locked_track = 'YOUNG' AND NEW.date_of_birth < DATE '2008-01-01' THEN
    RAISE EXCEPTION 'Young Competition is strictly for competitors aged 18 or below as of December 31, 2026.';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.prevent_locked_track_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_prevent_locked_track_change ON public.competitors;
CREATE TRIGGER trg_prevent_locked_track_change
  BEFORE UPDATE ON public.competitors
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_locked_track_change();

-- Enforce submission window, age cutoff, track lock, quotas & entry code generation
CREATE OR REPLACE FUNCTION private.enforce_submission_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_dob DATE;
  v_locked public.competition_track;
  v_count INTEGER;
  v_phase_override TEXT;
  v_open_at TIMESTAMPTZ;
  v_close_at TIMESTAMPTZ;
  v_seq BIGINT;
  v_track_tag TEXT;
  v_cat_tag TEXT;
  v_is_admin_bypass BOOLEAN := false;
BEGIN
  IF auth.uid() IS NULL THEN
    v_is_admin_bypass := true;
  ELSE
    SELECT EXISTS (
      SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
    ) INTO v_is_admin_bypass;
  END IF;

  SELECT phase_override, submissions_open_at, submissions_close_at
  INTO v_phase_override, v_open_at, v_close_at
  FROM public.competition_settings WHERE id = 1;

  IF NOT v_is_admin_bypass THEN
    IF v_phase_override IS NOT NULL THEN
      IF v_phase_override <> 'SUBMISSIONS_OPEN' THEN
        RAISE EXCEPTION 'Submissions are currently closed.';
      END IF;
    ELSIF now() < v_open_at OR now() > v_close_at THEN
      RAISE EXCEPTION 'Submissions are currently closed outside the official competition window.';
    END IF;
  END IF;

  SELECT date_of_birth, locked_track
  INTO v_dob, v_locked
  FROM public.competitors
  WHERE id = NEW.competitor_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Competitor profile must exist before creating a submission.';
  END IF;

  IF NOT v_is_admin_bypass THEN
    IF NEW.track = 'YOUNG' AND v_dob < DATE '2008-01-01' THEN
      RAISE EXCEPTION 'Competitor exceeds the Young Competition age limit (18 & below as of Dec 31, 2026).';
    END IF;

    IF v_locked IS NOT NULL AND v_locked <> NEW.track THEN
      RAISE EXCEPTION 'Competitor is already locked to the % track.', v_locked;
    END IF;

    IF NEW.track = 'YOUNG' THEN
      IF NEW.category <> 'YOUNG_GENERAL' THEN
        RAISE EXCEPTION 'Young Competition entries must use the YOUNG_GENERAL category.';
      END IF;

      SELECT COUNT(*) INTO v_count
      FROM public.submissions
      WHERE competitor_id = NEW.competitor_id AND status <> 'WITHDRAWN';

      IF v_count >= 5 THEN
        RAISE EXCEPTION 'Young Competition limit reached (maximum 5 entries per competitor).';
      END IF;
    ELSE
      IF NEW.category = 'YOUNG_GENERAL' THEN
        RAISE EXCEPTION 'Open Competition entries must select an official Open category.';
      END IF;

      SELECT COUNT(*) INTO v_count
      FROM public.submissions
      WHERE competitor_id = NEW.competitor_id
        AND category = NEW.category
        AND status <> 'WITHDRAWN';

      IF v_count >= 3 THEN
        RAISE EXCEPTION 'Open Competition category limit reached (maximum 3 entries per category).';
      END IF;
    END IF;
  END IF;

  NEW.status := 'PENDING_VERIFICATION';

  IF NEW.entry_code IS NULL OR btrim(NEW.entry_code) = '' THEN
    v_seq := nextval('public.submission_code_seq');
    v_track_tag := CASE WHEN NEW.track = 'YOUNG' THEN 'YNG' ELSE 'OPN' END;
    v_cat_tag := CASE NEW.category
      WHEN 'DEEP_SKY' THEN 'DSO'
      WHEN 'SOLAR_SYSTEM' THEN 'SOL'
      WHEN 'NIGHTSCAPES' THEN 'NGT'
      WHEN 'PEOPLE_AND_SPACE' THEN 'PAS'
      ELSE 'GEN'
    END;
    NEW.entry_code := 'LUM26-' || v_track_tag || '-' || v_cat_tag || '-' || lpad(v_seq::text, 3, '0');
  END IF;

  IF v_locked IS NULL THEN
    UPDATE public.competitors
    SET locked_track = NEW.track, updated_at = now()
    WHERE id = NEW.competitor_id;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.enforce_submission_rules() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_submission_rules ON public.submissions;
CREATE TRIGGER trg_enforce_submission_rules
  BEFORE INSERT ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_submission_rules();

-- Enforce competitor edit/withdrawal rules & anti-abuse re-verification
CREATE OR REPLACE FUNCTION private.enforce_submission_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin BOOLEAN;
  v_phase_override TEXT;
  v_open_at TIMESTAMPTZ;
  v_close_at TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ) INTO v_is_admin;

  IF v_is_admin THEN
    RETURN NEW;
  END IF;

  IF OLD.status = 'WITHDRAWN' THEN
    RAISE EXCEPTION 'Withdrawn submissions cannot be edited or restored.';
  END IF;

  IF OLD.status = 'DISQUALIFIED' AND NEW.status <> 'WITHDRAWN' THEN
    RAISE EXCEPTION 'Disqualified submissions cannot be edited.';
  END IF;

  SELECT phase_override, submissions_open_at, submissions_close_at
  INTO v_phase_override, v_open_at, v_close_at
  FROM public.competition_settings WHERE id = 1;

  IF v_phase_override IS NOT NULL THEN
    IF v_phase_override <> 'SUBMISSIONS_OPEN' THEN
      RAISE EXCEPTION 'Submissions are locked while the portal is closed.';
    END IF;
  ELSIF now() < v_open_at OR now() > v_close_at THEN
    RAISE EXCEPTION 'Submissions are locked after the portal closes.';
  END IF;

  NEW.competitor_id := OLD.competitor_id;
  NEW.entry_code := OLD.entry_code;
  NEW.track := OLD.track;
  NEW.moderation_note := OLD.moderation_note;

  IF NEW.status = 'WITHDRAWN' THEN
    RETURN NEW;
  END IF;

  NEW.status := 'PENDING_VERIFICATION';
  NEW.moderation_note := NULL;

  IF NEW.track = 'YOUNG' AND NEW.category <> 'YOUNG_GENERAL' THEN
    RAISE EXCEPTION 'Young Competition entries must use the YOUNG_GENERAL category.';
  END IF;

  IF NEW.track = 'OPEN' AND NEW.category IS DISTINCT FROM OLD.category THEN
    IF NEW.category = 'YOUNG_GENERAL' THEN
      RAISE EXCEPTION 'Open Competition entries must select an official Open category.';
    END IF;

    SELECT COUNT(*) INTO v_count
    FROM public.submissions
    WHERE competitor_id = NEW.competitor_id
      AND category = NEW.category
      AND status <> 'WITHDRAWN'
      AND id <> OLD.id;

    IF v_count >= 3 THEN
      RAISE EXCEPTION 'Open Competition category limit reached (maximum 3 entries per category).';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.enforce_submission_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_enforce_submission_update ON public.submissions;
CREATE TRIGGER trg_enforce_submission_update
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_submission_update();

-- ============================================================================
-- 5. ROW-LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Roles
DROP POLICY IF EXISTS "Read own role" ON public.user_roles;
CREATE POLICY "Read own role" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR private.has_role('admin'));

-- Competition settings
DROP POLICY IF EXISTS "Public read settings" ON public.competition_settings;
CREATE POLICY "Public read settings" ON public.competition_settings
  FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin manage settings" ON public.competition_settings;
CREATE POLICY "Admin manage settings" ON public.competition_settings
  FOR ALL USING (private.has_role('admin')) WITH CHECK (private.has_role('admin'));

-- Competitors (PII strictly restricted to owner or admin)
DROP POLICY IF EXISTS "Own competitor read" ON public.competitors;
CREATE POLICY "Own competitor read" ON public.competitors
  FOR SELECT USING (auth.uid() = id OR private.has_role('admin'));
DROP POLICY IF EXISTS "Own competitor insert" ON public.competitors;
CREATE POLICY "Own competitor insert" ON public.competitors
  FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Own competitor update" ON public.competitors;
CREATE POLICY "Own competitor update" ON public.competitors
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Submissions (direct table access restricted to owner or admin; public gallery uses /api/gallery)
DROP POLICY IF EXISTS "Read own or admin submissions" ON public.submissions;
CREATE POLICY "Read own or admin submissions" ON public.submissions
  FOR SELECT USING (competitor_id = auth.uid() OR private.has_role('admin'));

DROP POLICY IF EXISTS "Competitor insert own submission" ON public.submissions;
CREATE POLICY "Competitor insert own submission" ON public.submissions
  FOR INSERT WITH CHECK (competitor_id = auth.uid());

DROP POLICY IF EXISTS "Competitor edit or withdraw own before close" ON public.submissions;
CREATE POLICY "Competitor edit or withdraw own before close" ON public.submissions
  FOR UPDATE
  USING (competitor_id = auth.uid() OR private.has_role('admin'))
  WITH CHECK (
    private.has_role('admin')
    OR (competitor_id = auth.uid() AND status IN ('PENDING_VERIFICATION', 'WITHDRAWN'))
  );

-- Submission files
DROP POLICY IF EXISTS "Read public processed or own or admin" ON public.submission_files;
CREATE POLICY "Read public processed or own or admin" ON public.submission_files
  FOR SELECT USING (
    private.has_role('admin')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id
        AND (
          s.competitor_id = auth.uid()
          OR (file_kind = 'PROCESSED' AND s.status IN ('APPROVED', 'SHORTLISTED'))
        )
    )
  );

DROP POLICY IF EXISTS "Insert own submission files" ON public.submission_files;
CREATE POLICY "Insert own submission files" ON public.submission_files
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Update own submission files" ON public.submission_files;
CREATE POLICY "Update own submission files" ON public.submission_files
  FOR UPDATE
  USING (
    private.has_role('admin')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  )
  WITH CHECK (
    private.has_role('admin')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );

-- Awards
DROP POLICY IF EXISTS "Public read published awards" ON public.awards;
CREATE POLICY "Public read published awards" ON public.awards
  FOR SELECT USING (published = true OR private.has_role('admin'));
DROP POLICY IF EXISTS "Admin manage awards" ON public.awards;
CREATE POLICY "Admin manage awards" ON public.awards
  FOR ALL USING (private.has_role('admin')) WITH CHECK (private.has_role('admin'));

-- Public votes (voter UUIDs private; votes only allowed on approved/shortlisted entries)
DROP POLICY IF EXISTS "Read own or admin votes" ON public.public_votes;
CREATE POLICY "Read own or admin votes" ON public.public_votes
  FOR SELECT USING (voter_key = auth.uid()::text OR private.has_role('admin'));

DROP POLICY IF EXISTS "Insert public vote" ON public.public_votes;
CREATE POLICY "Insert public vote" ON public.public_votes
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND voter_key = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.competition_settings cs
      WHERE cs.id = 1 AND cs.voting_open = true
    )
    AND EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id
        AND s.status IN ('APPROVED', 'SHORTLISTED')
    )
  );

DROP POLICY IF EXISTS "Delete own public vote" ON public.public_votes;
CREATE POLICY "Delete own public vote" ON public.public_votes
  FOR DELETE USING (
    auth.uid() IS NOT NULL
    AND voter_key = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.competition_settings cs
      WHERE cs.id = 1 AND cs.voting_open = true
    )
  );

-- Audit logs (admin-only)
DROP POLICY IF EXISTS "Admin read audit logs" ON public.audit_logs;
CREATE POLICY "Admin read audit logs" ON public.audit_logs
  FOR SELECT USING (private.has_role('admin'));
DROP POLICY IF EXISTS "Admin write audit logs" ON public.audit_logs;
CREATE POLICY "Admin write audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (private.has_role('admin'));

-- ============================================================================
-- 6. STORAGE BUCKET & POLICIES (Processed Exhibition JPEGs, max 4 MB)
--    Note: Public bucket serves direct object URLs without a broad listing policy.
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'submissions-public',
  'submissions-public',
  true,
  4194304, -- 4 MB max per Official Rules
  ARRAY['image/jpeg']
) ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read exhibition images" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated upload own folder public" ON storage.objects;
CREATE POLICY "Authenticated upload own folder public"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'submissions-public'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated update own folder public" ON storage.objects;
CREATE POLICY "Authenticated update own folder public"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'submissions-public'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated delete own uploaded files" ON storage.objects;
CREATE POLICY "Authenticated delete own uploaded files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'submissions-public'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================================
-- 7. BASELINE SEED DATA
-- ============================================================================

INSERT INTO public.competition_settings (
  id,
  submissions_open_at,
  submissions_close_at,
  voting_close_at,
  results_publish_at
)
VALUES (
  1,
  '2026-12-14T00:00:00+05:30',
  '2026-12-31T23:59:59+05:30',
  '2027-01-08T23:59:59+05:30',
  '2027-01-18T18:00:00+05:30'
)
ON CONFLICT (id) DO UPDATE SET
  submissions_open_at = EXCLUDED.submissions_open_at,
  submissions_close_at = EXCLUDED.submissions_close_at,
  voting_close_at = EXCLUDED.voting_close_at,
  results_publish_at = EXCLUDED.results_publish_at;

-- To promote a registered Supabase Auth user to Admin, run:
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT id, 'admin'::public.app_role FROM auth.users WHERE email = 'organizer@example.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
