-- Seed baseline Lumina '26 configuration and official webinar modules (from overview.md)

INSERT INTO public.competition_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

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
  'Submission Window Open Until December 28, 2026',
  'Upload original celestial imagery captured between January 1, 2026 and December 28, 2026 alongside required EXIF metadata and original unedited RAW files for verification.',
  'SUBMISSIONS',
  true,
  'Submit Photograph',
  '/submit'
WHERE NOT EXISTS (
  SELECT 1 FROM public.announcements
  WHERE title = 'Submission Window Open Until December 28, 2026'
);
