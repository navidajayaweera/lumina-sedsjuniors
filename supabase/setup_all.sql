-- Lumina '26 Complete Idempotent Supabase Setup Script
-- Safe to run on both fresh databases and existing Lumina '26 databases

-- === supabase\migrations\0001_core_schema.sql ===
-- Lumina '26 Core Schema (Aligned with Official Rules & Regulations)
-- Authoritative Timezone: Asia/Colombo (UTC+05:30)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('competitor', 'judge', 'admin');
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
  CREATE TYPE public.file_kind AS ENUM ('PROCESSED', 'RAW_VERIFICATION', 'STACKED_MASTER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.announcement_tag AS ENUM ('SUBMISSIONS', 'WEBINARS', 'JUDGING', 'RESULTS', 'COMMUNITY');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.webinar_status AS ENUM ('UPCOMING', 'LIVE', 'RECORDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.award_placement AS ENUM ('CHAMPION', 'WINNER', 'RUNNER_UP', 'SECOND_RUNNER_UP', 'SPECIAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Sequential entry code generator
CREATE SEQUENCE IF NOT EXISTS public.submission_code_seq START 1;

-- Role mapping
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'competitor',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Global phase & competition settings
CREATE TABLE IF NOT EXISTS public.competition_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  phase_override TEXT,
  submissions_open_at TIMESTAMPTZ NOT NULL DEFAULT '2026-12-14T00:00:00+05:30',
  submissions_close_at TIMESTAMPTZ NOT NULL DEFAULT '2026-12-31T23:59:59+05:30',
  voting_close_at TIMESTAMPTZ NOT NULL DEFAULT '2027-01-08T23:59:59+05:30',
  results_publish_at TIMESTAMPTZ NOT NULL DEFAULT '2027-01-18T18:00:00+05:30',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Competitor profiles (PII protected by RLS)
CREATE TABLE IF NOT EXISTS public.competitors (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  affiliation TEXT NOT NULL,
  whatsapp_phone TEXT NOT NULL,
  email TEXT NOT NULL,
  district TEXT NOT NULL,
  locked_track public.competition_track,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Submissions
CREATE TABLE IF NOT EXISTS public.submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_code TEXT NOT NULL UNIQUE,
  competitor_id UUID NOT NULL REFERENCES public.competitors(id) ON DELETE CASCADE,
  track public.competition_track NOT NULL,
  category public.submission_category NOT NULL,
  subject_tag TEXT,
  title TEXT NOT NULL,
  description TEXT,
  capture_date DATE NOT NULL CHECK (capture_date >= '2026-01-01' AND capture_date <= '2026-12-31'),
  capture_dates_extra TEXT,
  capture_location TEXT NOT NULL,
  sky_conditions TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL,
  most_popular_opt_in BOOLEAN NOT NULL DEFAULT false,
  is_mobile_capture BOOLEAN NOT NULL DEFAULT false,
  astroprocessor_opt_in BOOLEAN NOT NULL DEFAULT false,
  camera_model TEXT NOT NULL,
  optics_model TEXT NOT NULL,
  focal_length_mm TEXT,
  mount_tracker TEXT,
  guide_scope TEXT,
  guide_camera TEXT,
  mobile_specs TEXT,
  iso TEXT,
  shutter_exposure TEXT NOT NULL,
  total_integration_time TEXT,
  aperture_f TEXT,
  total_integration_sec INTEGER,
  is_stacked BOOLEAN NOT NULL DEFAULT false,
  lights_count TEXT,
  darks_count TEXT,
  biases_count TEXT,
  flats_count TEXT,
  dark_flats_count TEXT,
  processing_software TEXT NOT NULL,
  processing_notes TEXT,
  raw_drive_url TEXT,
  ethics_original_ack BOOLEAN NOT NULL CHECK (ethics_original_ack = true),
  ethics_no_ai_ack BOOLEAN NOT NULL CHECK (ethics_no_ai_ack = true),
  ethics_license_ack BOOLEAN NOT NULL CHECK (ethics_license_ack = true),
  status public.submission_status NOT NULL DEFAULT 'PENDING_VERIFICATION',
  moderation_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_submissions_competitor ON public.submissions(competitor_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON public.submissions(status);
CREATE INDEX IF NOT EXISTS idx_submissions_track_cat ON public.submissions(track, category);

-- Submission files (processed JPEG exhibition image; optional legacy private RAW/master)
CREATE TABLE IF NOT EXISTS public.submission_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  file_kind public.file_kind NOT NULL,
  storage_bucket TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0),
  sha256_hash TEXT,
  width_px INTEGER,
  height_px INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, file_kind)
);

-- 100-Point Rubric Marks (5 Official Evaluation Areas)
CREATE TABLE IF NOT EXISTS public.judge_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  judge_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  technical_quality INTEGER NOT NULL CHECK (technical_quality BETWEEN 0 AND 25),
  processing_skill INTEGER NOT NULL CHECK (processing_skill BETWEEN 0 AND 25),
  composition_aesthetics INTEGER NOT NULL CHECK (composition_aesthetics BETWEEN 0 AND 20),
  scientific_value INTEGER NOT NULL DEFAULT 0 CHECK (scientific_value BETWEEN 0 AND 15),
  workflow_authenticity INTEGER NOT NULL DEFAULT 0 CHECK (workflow_authenticity BETWEEN 0 AND 15),
  total_score INTEGER GENERATED ALWAYS AS (
    technical_quality + processing_skill + composition_aesthetics + scientific_value + workflow_authenticity
  ) STORED,
  comments TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, judge_id)
);

-- Official Awards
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

-- People's Choice Public Votes
CREATE TABLE IF NOT EXISTS public.public_votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
  voter_key TEXT NOT NULL,
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (submission_id, voter_key)
);

-- Live Announcements
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  tag public.announcement_tag NOT NULL DEFAULT 'SUBMISSIONS',
  is_pinned BOOLEAN NOT NULL DEFAULT false,
  cta_label TEXT,
  cta_href TEXT,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Speakers & Educational Webinars
CREATE TABLE IF NOT EXISTS public.speakers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role_title TEXT NOT NULL,
  affiliation TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'Sri Lanka',
  bio TEXT NOT NULL,
  avatar_url TEXT,
  topic_tags TEXT[] NOT NULL DEFAULT '{}',
  social_url TEXT
);

CREATE TABLE IF NOT EXISTS public.webinars (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  scheduled_start TIMESTAMPTZ,
  scheduled_end TIMESTAMPTZ,
  status public.webinar_status NOT NULL DEFAULT 'UPCOMING',
  zoom_url TEXT,
  youtube_replay_url TEXT,
  speaker_ids UUID[] NOT NULL DEFAULT '{}',
  display_order INTEGER NOT NULL DEFAULT 0
);

-- Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Trigger: Auto-generate entry_code, enforce single-division lock, Young <=18 (as of Dec 31, 2026), and entry quotas
CREATE OR REPLACE FUNCTION public.enforce_submission_rules()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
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
      IF v_phase_override NOT IN ('SUBMISSIONS_OPEN', 'CLOSING_SOON') THEN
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

  -- All new submissions start as PENDING_VERIFICATION so nothing enters the gallery without admin approval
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

DROP TRIGGER IF EXISTS trg_enforce_submission_rules ON public.submissions;
CREATE TRIGGER trg_enforce_submission_rules
  BEFORE INSERT ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_submission_rules();

-- Trigger: Enforce competitor edit/withdrawal rules & anti-abuse re-verification
CREATE OR REPLACE FUNCTION public.enforce_submission_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_is_admin BOOLEAN;
  v_phase_override TEXT;
  v_open_at TIMESTAMPTZ;
  v_close_at TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  -- Service role (auth.uid() IS NULL) or admins can moderate/update freely
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin'
  ) INTO v_is_admin;

  IF v_is_admin THEN
    RETURN NEW;
  END IF;

  -- Competitors can only edit/withdraw while the submission window is open
  SELECT phase_override, submissions_open_at, submissions_close_at
  INTO v_phase_override, v_open_at, v_close_at
  FROM public.competition_settings WHERE id = 1;

  IF v_phase_override IS NOT NULL THEN
    IF v_phase_override NOT IN ('SUBMISSIONS_OPEN', 'CLOSING_SOON') THEN
      RAISE EXCEPTION 'Submissions are locked while the portal is closed.';
    END IF;
  ELSIF now() < v_open_at OR now() > v_close_at THEN
    RAISE EXCEPTION 'Submissions are locked after the portal closes.';
  END IF;

  -- Prevent tampering with immutable identity fields
  NEW.competitor_id := OLD.competitor_id;
  NEW.entry_code := OLD.entry_code;
  NEW.track := OLD.track;
  NEW.moderation_note := OLD.moderation_note;

  -- Competitor withdrawal
  IF NEW.status = 'WITHDRAWN' THEN
    RETURN NEW;
  END IF;

  -- Competitor edit: force status back to PENDING_VERIFICATION so edited entries must be re-approved before gallery display
  NEW.status := 'PENDING_VERIFICATION';
  NEW.moderation_note := NULL;

  -- Re-check Open category cap if category changed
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

DROP TRIGGER IF EXISTS trg_enforce_submission_update ON public.submissions;
CREATE TRIGGER trg_enforce_submission_update
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_submission_update();

-- Trigger: Unlock competitor track if all submissions are withdrawn (0 active entries remaining)
CREATE OR REPLACE FUNCTION public.sync_competitor_track_lock()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_active_count INTEGER;
BEGIN
  IF NEW.status = 'WITHDRAWN' AND OLD.status <> 'WITHDRAWN' THEN
    SELECT COUNT(*) INTO v_active_count
    FROM public.submissions
    WHERE competitor_id = NEW.competitor_id AND status <> 'WITHDRAWN';

    IF v_active_count = 0 THEN
      UPDATE public.competitors
      SET locked_track = NULL, updated_at = now()
      WHERE id = NEW.competitor_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_competitor_track_lock ON public.submissions;
CREATE TRIGGER trg_sync_competitor_track_lock
  AFTER UPDATE ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_competitor_track_lock();


-- === supabase\migrations\0004_rules_alignment.sql ===
-- Incremental Migration 0004: Align existing Lumina '26 databases with finalized Official Rules & Regulations
-- Safe to run on databases already created from earlier 0001-0003 migrations.

-- 1. Update competition schedule defaults
UPDATE public.competition_settings
SET
  submissions_open_at = '2026-12-14T00:00:00+05:30',
  submissions_close_at = '2026-12-31T23:59:59+05:30',
  voting_close_at = '2027-01-08T23:59:59+05:30',
  results_publish_at = '2027-01-18T18:00:00+05:30',
  updated_at = now()
WHERE id = 1;

-- 2. Extend capture_date window to Dec 31, 2026 & add finalized rules metadata columns
ALTER TABLE public.submissions DROP CONSTRAINT IF EXISTS submissions_capture_date_check;
ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_capture_date_check
  CHECK (capture_date >= '2026-01-01' AND capture_date <= '2026-12-31');

ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS capture_dates_extra TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS sky_conditions TEXT NOT NULL DEFAULT '';
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS most_popular_opt_in BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS guide_scope TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS guide_camera TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS mobile_specs TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS total_integration_time TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS is_stacked BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS lights_count TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS darks_count TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS biases_count TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS flats_count TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS dark_flats_count TEXT;
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS raw_drive_url TEXT;

-- 3. Align judge_scores with the 5 official judging evaluation areas (25+25+20+15+15 = 100)
ALTER TABLE public.judge_scores DROP CONSTRAINT IF EXISTS judge_scores_technical_quality_check;
ALTER TABLE public.judge_scores DROP CONSTRAINT IF EXISTS judge_scores_composition_aesthetics_check;
ALTER TABLE public.judge_scores DROP COLUMN IF EXISTS total_score;
ALTER TABLE public.judge_scores DROP COLUMN IF EXISTS difficulty_execution;
ALTER TABLE public.judge_scores ADD COLUMN IF NOT EXISTS scientific_value INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.judge_scores ADD COLUMN IF NOT EXISTS workflow_authenticity INTEGER NOT NULL DEFAULT 0;

UPDATE public.judge_scores SET technical_quality = LEAST(technical_quality, 25);
UPDATE public.judge_scores SET composition_aesthetics = LEAST(composition_aesthetics, 20);

ALTER TABLE public.judge_scores
  ADD CONSTRAINT judge_scores_technical_quality_check CHECK (technical_quality BETWEEN 0 AND 25);
ALTER TABLE public.judge_scores
  ADD CONSTRAINT judge_scores_composition_aesthetics_check CHECK (composition_aesthetics BETWEEN 0 AND 20);
ALTER TABLE public.judge_scores DROP CONSTRAINT IF EXISTS judge_scores_scientific_value_check;
ALTER TABLE public.judge_scores
  ADD CONSTRAINT judge_scores_scientific_value_check CHECK (scientific_value BETWEEN 0 AND 15);
ALTER TABLE public.judge_scores DROP CONSTRAINT IF EXISTS judge_scores_workflow_authenticity_check;
ALTER TABLE public.judge_scores
  ADD CONSTRAINT judge_scores_workflow_authenticity_check CHECK (workflow_authenticity BETWEEN 0 AND 15);

ALTER TABLE public.judge_scores
  ADD COLUMN total_score INTEGER GENERATED ALWAYS AS (
    technical_quality + processing_skill + composition_aesthetics + scientific_value + workflow_authenticity
  ) STORED;

-- 4. Tighten public image bucket to 4 MB JPEG per Official Rules
UPDATE storage.buckets
SET
  file_size_limit = 4194304,
  allowed_mime_types = ARRAY['image/jpeg']
WHERE id = 'submissions-public';

-- Note: To grant Admin Mode access to a registered Supabase user, run:
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT id, 'admin'::public.app_role FROM auth.users WHERE email = 'your-admin@example.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'admin';


-- === supabase\migrations\0002_rls_and_views.sql ===
-- Row-Level Security & Safe Public Exhibition View

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submission_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.awards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.speakers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webinars ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(target_role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = target_role
  );
$$;

-- Roles
DROP POLICY IF EXISTS "Read own role" ON public.user_roles;
CREATE POLICY "Read own role" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.has_role('admin'));

-- Public configuration, announcements, speakers, webinars
DROP POLICY IF EXISTS "Public read settings" ON public.competition_settings;
CREATE POLICY "Public read settings" ON public.competition_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin manage settings" ON public.competition_settings;
CREATE POLICY "Admin manage settings" ON public.competition_settings FOR ALL USING (public.has_role('admin'));

DROP POLICY IF EXISTS "Public read announcements" ON public.announcements;
CREATE POLICY "Public read announcements" ON public.announcements FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin manage announcements" ON public.announcements;
CREATE POLICY "Admin manage announcements" ON public.announcements FOR ALL USING (public.has_role('admin'));

DROP POLICY IF EXISTS "Public read speakers" ON public.speakers;
CREATE POLICY "Public read speakers" ON public.speakers FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin manage speakers" ON public.speakers;
CREATE POLICY "Admin manage speakers" ON public.speakers FOR ALL USING (public.has_role('admin'));

DROP POLICY IF EXISTS "Public read webinars" ON public.webinars;
CREATE POLICY "Public read webinars" ON public.webinars FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin manage webinars" ON public.webinars;
CREATE POLICY "Admin manage webinars" ON public.webinars FOR ALL USING (public.has_role('admin'));

-- Competitors (PII strictly restricted to owner or admin/judge)
DROP POLICY IF EXISTS "Own competitor read" ON public.competitors;
CREATE POLICY "Own competitor read" ON public.competitors
  FOR SELECT USING (auth.uid() = id OR public.has_role('admin') OR public.has_role('judge'));
DROP POLICY IF EXISTS "Own competitor insert" ON public.competitors;
CREATE POLICY "Own competitor insert" ON public.competitors
  FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Own competitor update" ON public.competitors;
CREATE POLICY "Own competitor update" ON public.competitors
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Submissions
DROP POLICY IF EXISTS "Public read approved submissions" ON public.submissions;
CREATE POLICY "Public read approved submissions" ON public.submissions
  FOR SELECT USING (
    status IN ('APPROVED', 'SHORTLISTED')
    OR competitor_id = auth.uid()
    OR public.has_role('admin')
    OR public.has_role('judge')
  );

DROP POLICY IF EXISTS "Competitor insert own submission" ON public.submissions;
CREATE POLICY "Competitor insert own submission" ON public.submissions
  FOR INSERT WITH CHECK (competitor_id = auth.uid());

DROP POLICY IF EXISTS "Competitor withdraw own before close" ON public.submissions;
DROP POLICY IF EXISTS "Competitor edit or withdraw own before close" ON public.submissions;
CREATE POLICY "Competitor edit or withdraw own before close" ON public.submissions
  FOR UPDATE
  USING (competitor_id = auth.uid() OR public.has_role('admin'))
  WITH CHECK (
    public.has_role('admin')
    OR (competitor_id = auth.uid() AND status IN ('PENDING_VERIFICATION', 'WITHDRAWN'))
  );

-- Submission files (RAW strictly private; competitors can insert/update their own processed image)
DROP POLICY IF EXISTS "Read public processed or own or staff" ON public.submission_files;
CREATE POLICY "Read public processed or own or staff" ON public.submission_files
  FOR SELECT USING (
    file_kind = 'PROCESSED'
    OR public.has_role('admin')
    OR public.has_role('judge')
    OR EXISTS (
      SELECT 1 FROM public.submissions s WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Insert own submission files" ON public.submission_files;
CREATE POLICY "Insert own submission files" ON public.submission_files
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.submissions s WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Update own submission files" ON public.submission_files;
CREATE POLICY "Update own submission files" ON public.submission_files
  FOR UPDATE USING (
    public.has_role('admin')
    OR EXISTS (
      SELECT 1 FROM public.submissions s WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );

-- Judging & Awards
DROP POLICY IF EXISTS "Staff read judge scores" ON public.judge_scores;
CREATE POLICY "Staff read judge scores" ON public.judge_scores
  FOR SELECT USING (public.has_role('admin') OR judge_id = auth.uid());

DROP POLICY IF EXISTS "Judge upsert own score" ON public.judge_scores;
CREATE POLICY "Judge upsert own score" ON public.judge_scores
  FOR ALL USING (
    (public.has_role('judge') OR public.has_role('admin'))
    AND judge_id = auth.uid()
  );

DROP POLICY IF EXISTS "Public read published awards" ON public.awards;
CREATE POLICY "Public read published awards" ON public.awards
  FOR SELECT USING (published = true OR public.has_role('admin'));
DROP POLICY IF EXISTS "Admin manage awards" ON public.awards;
CREATE POLICY "Admin manage awards" ON public.awards
  FOR ALL USING (public.has_role('admin'));

-- Votes (Authenticated users only to prevent automated bot votes)
DROP POLICY IF EXISTS "Public read vote counts" ON public.public_votes;
CREATE POLICY "Public read vote counts" ON public.public_votes FOR SELECT USING (true);
DROP POLICY IF EXISTS "Insert public vote" ON public.public_votes;
CREATE POLICY "Insert public vote" ON public.public_votes
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL AND voter_key = auth.uid()::text);
DROP POLICY IF EXISTS "Delete own public vote" ON public.public_votes;
CREATE POLICY "Delete own public vote" ON public.public_votes
  FOR DELETE USING (auth.uid() IS NOT NULL AND voter_key = auth.uid()::text);

-- Audit logs
DROP POLICY IF EXISTS "Admin read audit logs" ON public.audit_logs;
CREATE POLICY "Admin read audit logs" ON public.audit_logs FOR SELECT USING (public.has_role('admin'));
DROP POLICY IF EXISTS "Staff write audit logs" ON public.audit_logs;
CREATE POLICY "Staff write audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (public.has_role('admin') OR public.has_role('judge'));

-- Safe Public Gallery View (Exposes NO email, phone, DOB, raw_drive_url, or private RAW paths)
DROP VIEW IF EXISTS public.public_gallery_entries;
CREATE VIEW public.public_gallery_entries AS
SELECT
  s.id,
  s.entry_code,
  s.track,
  s.category,
  s.subject_tag,
  s.title,
  s.description,
  s.capture_date,
  s.capture_dates_extra,
  s.capture_location,
  s.sky_conditions,
  s.district,
  s.most_popular_opt_in,
  s.is_mobile_capture,
  s.astroprocessor_opt_in,
  s.camera_model,
  s.optics_model,
  s.focal_length_mm,
  s.mount_tracker,
  s.guide_scope,
  s.guide_camera,
  s.mobile_specs,
  s.iso,
  s.shutter_exposure,
  s.total_integration_time,
  s.aperture_f,
  s.total_integration_sec,
  s.is_stacked,
  s.lights_count,
  s.darks_count,
  s.biases_count,
  s.flats_count,
  s.dark_flats_count,
  s.processing_software,
  s.processing_notes,
  s.status,
  s.created_at,
  c.full_name AS photographer_name,
  c.affiliation AS photographer_affiliation,
  sf.storage_path AS processed_image_path,
  sf.width_px AS image_width,
  sf.height_px AS image_height,
  sf.file_size_bytes AS image_file_size,
  aw.award_title AS award_label,
  aw.placement AS award_placement,
  (SELECT COUNT(*)::INTEGER FROM public.public_votes pv WHERE pv.submission_id = s.id) AS vote_count
FROM public.submissions s
JOIN public.competitors c ON c.id = s.competitor_id
LEFT JOIN public.submission_files sf ON sf.submission_id = s.id AND sf.file_kind = 'PROCESSED'
LEFT JOIN LATERAL (
  SELECT a.award_title, a.placement
  FROM public.awards a
  WHERE a.submission_id = s.id AND a.published = true
  ORDER BY a.display_order ASC
  LIMIT 1
) aw ON true
WHERE s.status IN ('APPROVED', 'SHORTLISTED');

GRANT SELECT ON public.public_gallery_entries TO anon, authenticated;


-- === supabase\migrations\0003_storage_buckets.sql ===
-- Storage buckets for processed exhibition JPEG images (public CDN, max 4 MB) and optional legacy private RAW files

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

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
  'submissions-raw-private',
  'submissions-raw-private',
  false,
  52428800 -- 50 MB (legacy bucket retained for backwards compatibility)
) ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit;

DROP POLICY IF EXISTS "Public read exhibition images" ON storage.objects;
CREATE POLICY "Public read exhibition images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'submissions-public');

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

DROP POLICY IF EXISTS "Authenticated upload own folder private raw" ON storage.objects;
CREATE POLICY "Authenticated upload own folder private raw"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'submissions-raw-private'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Private raw read owner or staff only" ON storage.objects;
CREATE POLICY "Private raw read owner or staff only"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'submissions-raw-private'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role('admin')
      OR public.has_role('judge')
    )
  );

DROP POLICY IF EXISTS "Authenticated delete own uploaded files" ON storage.objects;
CREATE POLICY "Authenticated delete own uploaded files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('submissions-public', 'submissions-raw-private')
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );


-- === supabase\seed.sql ===
-- Seed baseline Lumina '26 configuration and official webinar modules (aligned with finalized rules)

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

INSERT INTO public.webinars (module_code, title, description, status, display_order)
VALUES
  (
    'Module 1',
    'Foundations of Astrophotography',
    'Equipment selection (DSLR, Mirrorless, Smartphone, Telescopes), tripod setups, exposure dynamics, and focusing techniques.',
    'UPCOMING',
    1
  ),
  (
    'Module 2',
    'Deep-Sky & Solar System Imaging',
    'Planetary capturing, tracking mounts, polar alignment, and exposure calibration.',
    'UPCOMING',
    2
  ),
  (
    'Module 3',
    'Post-Processing & Data Reduction',
    'Stacking algorithms, noise reduction, color calibration, stretch techniques, and ethics in processing.',
    'UPCOMING',
    3
  )
ON CONFLICT (module_code) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order;

INSERT INTO public.announcements (title, body, tag, is_pinned, cta_label, cta_href)
SELECT
  'Submission Portal Open December 14 â€“ December 31, 2026',
  'Upload original celestial imagery captured between January 1, 2026 and December 31, 2026 (.jpg/.jpeg, Full HD min, max 4 MB) alongside required metadata, processing workflow, and a Google Drive verification link.',
  'SUBMISSIONS',
  true,
  'Submit Photograph',
  '/submit'
WHERE NOT EXISTS (
  SELECT 1 FROM public.announcements
  WHERE title = 'Submission Portal Open December 14 â€“ December 31, 2026'
);


