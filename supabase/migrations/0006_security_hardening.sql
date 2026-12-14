-- Incremental Migration 0006: Production Security Hardening & Performance Indexes
-- Safe and idempotent to run on both fresh and existing Lumina '26 databases.

-- 1. Pin search_path on all SECURITY DEFINER functions (Supabase Security Advisor)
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

CREATE OR REPLACE FUNCTION public.enforce_submission_rules()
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

CREATE OR REPLACE FUNCTION public.enforce_submission_update()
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

  -- Prevent competitors from un-withdrawing or editing disqualified entries (closes quota bypass)
  IF OLD.status = 'WITHDRAWN' THEN
    RAISE EXCEPTION 'Withdrawn submissions cannot be edited or restored.';
  END IF;

  IF OLD.status = 'DISQUALIFIED' AND NEW.status <> 'WITHDRAWN' THEN
    RAISE EXCEPTION 'Disqualified submissions cannot be edited.';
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

  -- Competitor edit: force status back to PENDING_VERIFICATION for committee re-approval
  NEW.status := 'PENDING_VERIFICATION';
  NEW.moderation_note := NULL;

  IF NEW.track = 'YOUNG' AND NEW.category <> 'YOUNG_GENERAL' THEN
    RAISE EXCEPTION 'Young Competition entries must use the YOUNG_GENERAL category.';
  END IF;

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

CREATE OR REPLACE FUNCTION public.prevent_locked_track_change()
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

DROP FUNCTION IF EXISTS public.sync_competitor_track_lock();

-- 2. Enforce safe HTTP(S) protocol on raw_drive_url to prevent stored javascript: URIs
ALTER TABLE public.submissions DROP CONSTRAINT IF EXISTS submissions_raw_drive_url_protocol_check;
ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_raw_drive_url_protocol_check
  CHECK (
    raw_drive_url IS NULL
    OR btrim(raw_drive_url) = ''
    OR raw_drive_url ~* '^https?://'
  );

-- 3. Lock down direct SELECT on public.submissions so raw_drive_url & moderation_note are never exposed to anon/other users
--    (Public gallery reads continue via the safe public.public_gallery_entries view.)
DROP POLICY IF EXISTS "Public read approved submissions" ON public.submissions;
DROP POLICY IF EXISTS "Read own or staff submissions" ON public.submissions;
CREATE POLICY "Read own or staff submissions" ON public.submissions
  FOR SELECT USING (
    competitor_id = auth.uid()
    OR public.has_role('admin')
    OR public.has_role('judge')
  );

-- 4. Lock down public.submission_files SELECT & UPDATE policies
DROP POLICY IF EXISTS "Read public processed or own or staff" ON public.submission_files;
CREATE POLICY "Read public processed or own or staff" ON public.submission_files
  FOR SELECT USING (
    public.has_role('admin')
    OR public.has_role('judge')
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

-- 5. Lock down public.public_votes so voter UUIDs & ip_hash are private and votes only target approved/shortlisted entries
DROP POLICY IF EXISTS "Public read vote counts" ON public.public_votes;
DROP POLICY IF EXISTS "Read own or admin votes" ON public.public_votes;
CREATE POLICY "Read own or admin votes" ON public.public_votes
  FOR SELECT USING (
    voter_key = auth.uid()::text
    OR public.has_role('admin')
  );

DROP POLICY IF EXISTS "Insert public vote" ON public.public_votes;
CREATE POLICY "Insert public vote" ON public.public_votes
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND voter_key = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id
        AND s.status IN ('APPROVED', 'SHORTLISTED')
    )
  );

-- 6. Performance indexes for public_gallery_entries view joins & vote counts
CREATE INDEX IF NOT EXISTS idx_public_votes_submission
  ON public.public_votes(submission_id);

CREATE INDEX IF NOT EXISTS idx_awards_submission_published
  ON public.awards(submission_id, display_order)
  WHERE published = true;
