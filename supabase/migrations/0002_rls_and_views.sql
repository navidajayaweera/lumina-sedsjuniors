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
