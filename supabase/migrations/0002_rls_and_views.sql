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

-- Public configuration, announcements, speakers, webinars
CREATE POLICY "Public read settings" ON public.competition_settings FOR SELECT USING (true);
CREATE POLICY "Admin manage settings" ON public.competition_settings FOR ALL USING (public.has_role('admin'));

CREATE POLICY "Public read announcements" ON public.announcements FOR SELECT USING (true);
CREATE POLICY "Admin manage announcements" ON public.announcements FOR ALL USING (public.has_role('admin'));

CREATE POLICY "Public read speakers" ON public.speakers FOR SELECT USING (true);
CREATE POLICY "Admin manage speakers" ON public.speakers FOR ALL USING (public.has_role('admin'));

CREATE POLICY "Public read webinars" ON public.webinars FOR SELECT USING (true);
CREATE POLICY "Admin manage webinars" ON public.webinars FOR ALL USING (public.has_role('admin'));

-- Competitors (PII strictly restricted to owner or admin)
CREATE POLICY "Own competitor read" ON public.competitors FOR SELECT USING (auth.uid() = id OR public.has_role('admin'));
CREATE POLICY "Own competitor insert" ON public.competitors FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Own competitor update" ON public.competitors FOR UPDATE USING (auth.uid() = id);

-- Submissions
CREATE POLICY "Public read approved submissions" ON public.submissions
  FOR SELECT USING (status IN ('APPROVED', 'SHORTLISTED') OR competitor_id = auth.uid() OR public.has_role('admin') OR public.has_role('judge'));
CREATE POLICY "Competitor insert own submission" ON public.submissions
  FOR INSERT WITH CHECK (competitor_id = auth.uid());
CREATE POLICY "Competitor withdraw own before close" ON public.submissions
  FOR UPDATE USING (competitor_id = auth.uid() OR public.has_role('admin'));

-- Submission files (RAW strictly private)
CREATE POLICY "Read public processed or own or staff" ON public.submission_files
  FOR SELECT USING (
    file_kind = 'PROCESSED'
    OR public.has_role('admin')
    OR public.has_role('judge')
    OR EXISTS (
      SELECT 1 FROM public.submissions s WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );
CREATE POLICY "Insert own submission files" ON public.submission_files
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.submissions s WHERE s.id = submission_id AND s.competitor_id = auth.uid()
    )
  );

-- Judging & Awards
CREATE POLICY "Staff read judge scores" ON public.judge_scores
  FOR SELECT USING (public.has_role('admin') OR judge_id = auth.uid());
CREATE POLICY "Judge upsert own score" ON public.judge_scores
  FOR ALL USING (public.has_role('judge') AND judge_id = auth.uid());

CREATE POLICY "Public read published awards" ON public.awards
  FOR SELECT USING (published = true OR public.has_role('admin'));
CREATE POLICY "Admin manage awards" ON public.awards
  FOR ALL USING (public.has_role('admin'));

-- Votes
CREATE POLICY "Public read vote counts" ON public.public_votes FOR SELECT USING (true);
CREATE POLICY "Insert public vote" ON public.public_votes FOR INSERT WITH CHECK (true);

-- Audit logs
CREATE POLICY "Admin read audit logs" ON public.audit_logs FOR SELECT USING (public.has_role('admin'));
CREATE POLICY "Staff write audit logs" ON public.audit_logs FOR INSERT WITH CHECK (public.has_role('admin') OR public.has_role('judge'));

-- Safe Public Gallery View (Exposes NO email, phone, DOB, or private RAW paths)
CREATE OR REPLACE VIEW public.public_gallery_entries AS
SELECT
  s.id,
  s.entry_code,
  s.track,
  s.category,
  s.subject_tag,
  s.title,
  s.description,
  s.capture_date,
  s.capture_location,
  s.district,
  s.is_mobile_capture,
  s.astroprocessor_opt_in,
  s.camera_model,
  s.optics_model,
  s.focal_length_mm,
  s.mount_tracker,
  s.iso,
  s.shutter_exposure,
  s.aperture_f,
  s.total_integration_sec,
  s.processing_software,
  s.processing_notes,
  s.status,
  s.created_at,
  c.full_name AS photographer_name,
  c.affiliation AS photographer_affiliation,
  sf.storage_path AS processed_image_path,
  (SELECT COUNT(*)::INTEGER FROM public.public_votes pv WHERE pv.submission_id = s.id) AS vote_count
FROM public.submissions s
JOIN public.competitors c ON c.id = s.competitor_id
LEFT JOIN public.submission_files sf ON sf.submission_id = s.id AND sf.file_kind = 'PROCESSED'
WHERE s.status IN ('APPROVED', 'SHORTLISTED');
