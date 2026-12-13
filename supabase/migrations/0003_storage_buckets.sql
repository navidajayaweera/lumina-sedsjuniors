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
