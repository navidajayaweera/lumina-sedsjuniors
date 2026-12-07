-- Storage buckets for processed exhibition images (public CDN) and private RAW verification files

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'submissions-public',
  'submissions-public',
  true,
  26214400, -- 25 MB
  ARRAY['image/jpeg', 'image/png']
) ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
  'submissions-raw-private',
  'submissions-raw-private',
  false,
  209715200 -- 200 MB
) ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read exhibition images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'submissions-public');

CREATE POLICY "Authenticated upload own folder public"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'submissions-public'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Authenticated upload own folder private raw"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'submissions-raw-private'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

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
