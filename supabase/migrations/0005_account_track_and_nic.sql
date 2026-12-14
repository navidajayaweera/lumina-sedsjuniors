-- Incremental Migration 0005: Account-Level Track Lock & Open Track NIC Number
-- Safe to run on both fresh and existing Lumina '26 databases.

-- 1. Add NIC number (collected on Open Competition submissions) and allow empty optional affiliation
ALTER TABLE public.competitors ADD COLUMN IF NOT EXISTS nic_number TEXT;
ALTER TABLE public.competitors ALTER COLUMN affiliation SET DEFAULT '';

-- 2. Auto-create competitor profile & default role when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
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
  -- Always ensure default competitor role row exists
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();

-- 3. Competition track selected at account creation is permanent; do not unlock on withdrawal
DROP TRIGGER IF EXISTS trg_sync_competitor_track_lock ON public.submissions;

-- 4. Prevent non-admins from changing locked_track once set
CREATE OR REPLACE FUNCTION public.prevent_locked_track_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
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

  -- Enforce Young age limit if setting locked_track for the first time
  IF OLD.locked_track IS NULL AND NEW.locked_track = 'YOUNG' AND NEW.date_of_birth < DATE '2008-01-01' THEN
    RAISE EXCEPTION 'Young Competition is strictly for competitors aged 18 or below as of December 31, 2026.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_locked_track_change ON public.competitors;
CREATE TRIGGER trg_prevent_locked_track_change
  BEFORE UPDATE ON public.competitors
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_locked_track_change();
