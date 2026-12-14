-- Incremental Migration 0008: Resolve Supabase Security Advisor Findings
-- Fixes:
--   - 0010_security_definer_view (drops public.public_gallery_entries; public reads now use /api/gallery)
--   - 0025_public_bucket_allows_listing (drops broad SELECT policy on storage.objects for submissions-public)
--   - 0028 & 0029 anon/authenticated SECURITY DEFINER function execution (moves helper/trigger functions to non-exposed `private` schema)
-- Safe and idempotent to run on existing Lumina '26 databases.

-- 1. Remove public SECURITY DEFINER view (public gallery now served via Next.js server API)
DROP VIEW IF EXISTS public.public_gallery_entries;

-- 2. Remove broad storage.objects SELECT listing policy on public bucket
--    (Public object URLs work directly without listing all bucket objects)
DROP POLICY IF EXISTS "Public read exhibition images" ON storage.objects;

-- 3. Create non-API-exposed private schema for SECURITY DEFINER helpers & triggers
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, anon;

-- 4. Define SECURITY DEFINER functions in `private` schema with pinned search_path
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

-- 5. Rebind triggers to `private.*` functions
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_auth_user();

DROP TRIGGER IF EXISTS trg_prevent_locked_track_change ON public.competitors;
CREATE TRIGGER trg_prevent_locked_track_change
  BEFORE UPDATE ON public.competitors
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_locked_track_change();

DROP TRIGGER IF EXISTS trg_enforce_submission_rules ON public.submissions;
CREATE TRIGGER trg_enforce_submission_rules
  BEFORE INSERT ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_submission_rules();

DROP TRIGGER IF EXISTS trg_enforce_submission_update ON public.submissions;
CREATE TRIGGER trg_enforce_submission_update
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW
  EXECUTE FUNCTION private.enforce_submission_update();

-- 6. Recreate RLS policies to call `private.has_role('admin')`
DROP POLICY IF EXISTS "Read own role" ON public.user_roles;
CREATE POLICY "Read own role" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id OR private.has_role('admin'));

DROP POLICY IF EXISTS "Admin manage settings" ON public.competition_settings;
CREATE POLICY "Admin manage settings" ON public.competition_settings
  FOR ALL USING (private.has_role('admin')) WITH CHECK (private.has_role('admin'));

DROP POLICY IF EXISTS "Own competitor read" ON public.competitors;
CREATE POLICY "Own competitor read" ON public.competitors
  FOR SELECT USING (auth.uid() = id OR private.has_role('admin'));

DROP POLICY IF EXISTS "Read own or admin submissions" ON public.submissions;
CREATE POLICY "Read own or admin submissions" ON public.submissions
  FOR SELECT USING (competitor_id = auth.uid() OR private.has_role('admin'));

DROP POLICY IF EXISTS "Competitor edit or withdraw own before close" ON public.submissions;
CREATE POLICY "Competitor edit or withdraw own before close" ON public.submissions
  FOR UPDATE
  USING (competitor_id = auth.uid() OR private.has_role('admin'))
  WITH CHECK (
    private.has_role('admin')
    OR (competitor_id = auth.uid() AND status IN ('PENDING_VERIFICATION', 'WITHDRAWN'))
  );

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

DROP POLICY IF EXISTS "Public read published awards" ON public.awards;
CREATE POLICY "Public read published awards" ON public.awards
  FOR SELECT USING (published = true OR private.has_role('admin'));

DROP POLICY IF EXISTS "Admin manage awards" ON public.awards;
CREATE POLICY "Admin manage awards" ON public.awards
  FOR ALL USING (private.has_role('admin')) WITH CHECK (private.has_role('admin'));

DROP POLICY IF EXISTS "Read own or admin votes" ON public.public_votes;
CREATE POLICY "Read own or admin votes" ON public.public_votes
  FOR SELECT USING (voter_key = auth.uid()::text OR private.has_role('admin'));

DROP POLICY IF EXISTS "Admin read audit logs" ON public.audit_logs;
CREATE POLICY "Admin read audit logs" ON public.audit_logs
  FOR SELECT USING (private.has_role('admin'));

DROP POLICY IF EXISTS "Admin write audit logs" ON public.audit_logs;
CREATE POLICY "Admin write audit logs" ON public.audit_logs
  FOR INSERT WITH CHECK (private.has_role('admin'));

-- 7. Drop exposed `public.*` SECURITY DEFINER functions now that triggers & policies use `private.*`
DROP FUNCTION IF EXISTS public.has_role(public.app_role);
DROP FUNCTION IF EXISTS public.handle_new_auth_user();
DROP FUNCTION IF EXISTS public.prevent_locked_track_change();
DROP FUNCTION IF EXISTS public.enforce_submission_rules();
DROP FUNCTION IF EXISTS public.enforce_submission_update();
