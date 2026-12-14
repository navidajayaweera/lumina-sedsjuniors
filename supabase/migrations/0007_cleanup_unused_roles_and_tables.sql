-- Incremental Migration 0007: Remove Judge Role, Unused Tables/Columns, and Legacy Storage Bucket
-- Safe and idempotent to run on existing databases upgraded from migrations 0001-0006.

-- 1. Drop view before altering underlying columns
DROP VIEW IF EXISTS public.public_gallery_entries;

-- 2. Drop unused tables & enums (judging, announcements, webinars, speakers removed from app)
DROP TABLE IF EXISTS public.judge_scores CASCADE;
DROP TABLE IF EXISTS public.announcements CASCADE;
DROP TABLE IF EXISTS public.webinars CASCADE;
DROP TABLE IF EXISTS public.speakers CASCADE;

DROP TYPE IF EXISTS public.announcement_tag;
DROP TYPE IF EXISTS public.webinar_status;

-- 3. Remove legacy unused columns from active tables
ALTER TABLE public.submissions
  DROP COLUMN IF EXISTS focal_length_mm,
  DROP COLUMN IF EXISTS guide_scope,
  DROP COLUMN IF EXISTS guide_camera,
  DROP COLUMN IF EXISTS iso,
  DROP COLUMN IF EXISTS total_integration_time,
  DROP COLUMN IF EXISTS aperture_f,
  DROP COLUMN IF EXISTS total_integration_sec,
  DROP COLUMN IF EXISTS is_stacked,
  DROP COLUMN IF EXISTS lights_count,
  DROP COLUMN IF EXISTS darks_count,
  DROP COLUMN IF EXISTS biases_count,
  DROP COLUMN IF EXISTS flats_count,
  DROP COLUMN IF EXISTS dark_flats_count;

ALTER TABLE public.submission_files DROP COLUMN IF EXISTS sha256_hash;
ALTER TABLE public.public_votes DROP COLUMN IF EXISTS ip_hash;

-- 4. Remove legacy private RAW storage policies & empty bucket
DROP POLICY IF EXISTS "Authenticated upload own folder private raw" ON storage.objects;
DROP POLICY IF EXISTS "Private raw read owner or staff only" ON storage.objects;

DROP POLICY IF EXISTS "Authenticated delete own uploaded files" ON storage.objects;
CREATE POLICY "Authenticated delete own uploaded files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'submissions-public'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DELETE FROM storage.buckets
WHERE id = 'submissions-raw-private'
  AND NOT EXISTS (
    SELECT 1 FROM storage.objects WHERE bucket_id = 'submissions-raw-private'
  );

-- 5. Remove 'judge' from public.app_role enum safely (demoting any legacy 'judge' rows to 'competitor')
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'app_role'
      AND e.enumlabel = 'judge'
  ) THEN
    UPDATE public.user_roles SET role = 'competitor' WHERE role::text = 'judge';

    -- Drop dependent policies & helper before swapping enum type
    DROP POLICY IF EXISTS "Read own role" ON public.user_roles;
    DROP POLICY IF EXISTS "Admin manage settings" ON public.competition_settings;
    DROP POLICY IF EXISTS "Own competitor read" ON public.competitors;
    DROP POLICY IF EXISTS "Read own or staff submissions" ON public.submissions;
    DROP POLICY IF EXISTS "Read own or admin submissions" ON public.submissions;
    DROP POLICY IF EXISTS "Competitor edit or withdraw own before close" ON public.submissions;
    DROP POLICY IF EXISTS "Read public processed or own or staff" ON public.submission_files;
    DROP POLICY IF EXISTS "Read public processed or own or admin" ON public.submission_files;
    DROP POLICY IF EXISTS "Update own submission files" ON public.submission_files;
    DROP POLICY IF EXISTS "Public read published awards" ON public.awards;
    DROP POLICY IF EXISTS "Admin manage awards" ON public.awards;
    DROP POLICY IF EXISTS "Read own or admin votes" ON public.public_votes;
    DROP POLICY IF EXISTS "Admin read audit logs" ON public.audit_logs;
    DROP POLICY IF EXISTS "Staff write audit logs" ON public.audit_logs;
    DROP POLICY IF EXISTS "Admin write audit logs" ON public.audit_logs;

    DROP FUNCTION IF EXISTS public.has_role(public.app_role);

    ALTER TYPE public.app_role RENAME TO app_role_legacy;
    CREATE TYPE public.app_role AS ENUM ('competitor', 'admin');

    ALTER TABLE public.user_roles ALTER COLUMN role DROP DEFAULT;
    ALTER TABLE public.user_roles
      ALTER COLUMN role TYPE public.app_role
      USING role::text::public.app_role;
    ALTER TABLE public.user_roles ALTER COLUMN role SET DEFAULT 'competitor'::public.app_role;

    DROP TYPE public.app_role_legacy;
  END IF;
END $$;

-- 6. Recreate has_role & clean admin/competitor-only RLS policies
CREATE OR REPLACE FUNCTION public.has_role(target_role public.app_role)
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

DROP POLICY IF EXISTS "Read own role" ON public.user_roles;
CREATE POLICY "Read own role" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR public.has_role('admin'));

DROP POLICY IF EXISTS "Admin manage settings" ON public.competition_settings;
CREATE POLICY "Admin manage settings" ON public.competition_settings
  FOR ALL USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));

DROP POLICY IF EXISTS "Own competitor read" ON public.competitors;
CREATE POLICY "Own competitor read" ON public.competitors
  FOR SELECT USING (auth.uid() = id OR public.has_role('admin'));

DROP POLICY IF EXISTS "Read own or staff submissions" ON public.submissions;
DROP POLICY IF EXISTS "Read own or admin submissions" ON public.submissions;
CREATE POLICY "Read own or admin submissions" ON public.submissions
  FOR SELECT USING (competitor_id = auth.uid() OR public.has_role('admin'));

DROP POLICY IF EXISTS "Competitor edit or withdraw own before close" ON public.submissions;
CREATE POLICY "Competitor edit or withdraw own before close" ON public.submissions
  FOR UPDATE
  USING (competitor_id = auth.uid() OR public.has_role('admin'))
  WITH CHECK (
    public.has_role('admin')
    OR (competitor_id = auth.uid() AND status IN ('PENDING_VERIFICATION', 'WITHDRAWN'))
  );

DROP POLICY IF EXISTS "Read public processed or own or staff" ON public.submission_files;
DROP POLICY IF EXISTS "Read public processed or own or admin" ON public.submission_files;
CREATE POLICY "Read public processed or own or admin" ON public.submission_files
  FOR SELECT USING (
    public.has_role('admin')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id
        AND (
          s.competitor_id = auth.uid()
          OR (file_kind = 'PROCESSED' AND s.status IN ('APPROVED', 'SHORTLISTED'))
        )
    )
  );

DROP POLICY IF EXISTS "Update own submission files" ON public.submission_files;
CREATE POLICY "Update own submission files" ON public.submission_files
  FOR UPDATE
  USING (
    public.has_role('admin')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  )
  WITH CHECK (
    public.has_role('admin')
    OR EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Public read published awards" ON public.awards;
CREATE POLICY "Public read published awards" ON public.awards
  FOR SELECT USING (published = true OR public.has_role('admin'));

DROP POLICY IF EXISTS "Admin manage awards" ON public.awards;
CREATE POLICY "Admin manage awards" ON public.awards
  FOR ALL USING (public.has_role('admin')) WITH CHECK (public.has_role('admin'));

DROP POLICY IF EXISTS "Read own or admin votes" ON public.public_votes;
CREATE POLICY "Read own or admin votes" ON public.public_votes
  FOR SELECT USING (voter_key = auth.uid()::text OR public.has_role('admin'));

DROP POLICY IF EXISTS "Admin read audit logs" ON public.audit_logs;
CREATE POLICY "Admin read audit logs" ON public.audit_logs
  FOR SELECT USING (public.has_role('admin'));

DROP POLICY IF EXISTS "Staff write audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Admin write audit logs" ON public.audit_logs;
CREATE POLICY "Admin write audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (public.has_role('admin'));

-- 7. Rebuild lean public gallery view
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
  s.mount_tracker,
  s.mobile_specs,
  s.shutter_exposure,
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

-- 8. Optimized partial indexes for public gallery, quota checks, and admin queue
DROP INDEX IF EXISTS idx_submissions_competitor;
DROP INDEX IF EXISTS idx_submissions_status;
DROP INDEX IF EXISTS idx_submissions_track_cat;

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
