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
