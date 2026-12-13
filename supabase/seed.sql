-- Seed baseline Lumina '26 configuration and official webinar modules (aligned with finalized rules)

INSERT INTO public.competition_settings (
  id,
  submissions_open_at,
  submissions_close_at,
  voting_close_at,
  results_publish_at
)
VALUES (
  1,
  '2026-12-14T00:00:00+05:30',
  '2026-12-31T23:59:59+05:30',
  '2027-01-08T23:59:59+05:30',
  '2027-01-18T18:00:00+05:30'
)
ON CONFLICT (id) DO UPDATE SET
  submissions_open_at = EXCLUDED.submissions_open_at,
  submissions_close_at = EXCLUDED.submissions_close_at,
  voting_close_at = EXCLUDED.voting_close_at,
  results_publish_at = EXCLUDED.results_publish_at;

INSERT INTO public.webinars (module_code, title, description, status, display_order)
VALUES
  (
    'Module 1',
    'Foundations of Astrophotography',
    'Equipment selection (DSLR, Mirrorless, Smartphone, Telescopes), tripod setups, exposure dynamics, and focusing techniques.',
    'UPCOMING',
    1
  ),
  (
    'Module 2',
    'Deep-Sky & Solar System Imaging',
    'Planetary capturing, tracking mounts, polar alignment, and exposure calibration.',
    'UPCOMING',
    2
  ),
  (
    'Module 3',
    'Post-Processing & Data Reduction',
    'Stacking algorithms, noise reduction, color calibration, stretch techniques, and ethics in processing.',
    'UPCOMING',
    3
  )
ON CONFLICT (module_code) DO UPDATE SET
  title = EXCLUDED.title,
  description = EXCLUDED.description,
  display_order = EXCLUDED.display_order;

INSERT INTO public.announcements (title, body, tag, is_pinned, cta_label, cta_href)
SELECT
  'Submission Portal Open December 14 – December 31, 2026',
  'Upload original celestial imagery captured between January 1, 2026 and December 31, 2026 (.jpg/.jpeg, Full HD min, max 4 MB) alongside required metadata, processing workflow, and a Google Drive verification link.',
  'SUBMISSIONS',
  true,
  'Submit Photograph',
  '/submit'
WHERE NOT EXISTS (
  SELECT 1 FROM public.announcements
  WHERE title = 'Submission Portal Open December 14 – December 31, 2026'
);
