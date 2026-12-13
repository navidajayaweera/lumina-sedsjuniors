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
