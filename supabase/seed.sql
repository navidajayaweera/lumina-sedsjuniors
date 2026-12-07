-- Seed baseline Lumina '26 configuration, speakers, webinars, and launch notice

INSERT INTO public.competition_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.speakers (id, name, role_title, affiliation, country, bio, topic_tags)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Seti Astro',
    'Astrophotography Software Developer & Deep-Sky Imager',
    'Seti Astro Suite',
    'International',
    'Creator of astrophotography calibration and stretching workflows focused on data-faithful deep-sky processing.',
    ARRAY['Post-Processing', 'Calibration', 'Color Calibration']
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Thamara Dasantha',
    'Astrophotographer & Observational Mentor',
    'SEDS Sri Lanka Resource Panel',
    'Sri Lanka',
    'Specializes in deep-sky and solar system acquisition techniques across Sri Lankan night skies.',
    ARRAY['Deep-Sky', 'Polar Alignment', 'Planetary']
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Gayana Gunasekara',
    'Nightscape & Mobile Astrophotographer',
    'SEDS Sri Lanka Resource Panel',
    'Sri Lanka',
    'Guides emerging school and amateur photographers on framing, exposure dynamics, and smartphone night-sky capture.',
    ARRAY['Foundations', 'Mobile Astro', 'Nightscapes']
  )
ON CONFLICT DO NOTHING;

INSERT INTO public.webinars (module_code, title, description, scheduled_start, scheduled_end, status, speaker_ids, display_order)
VALUES
  (
    'Module 1',
    'Foundations of Astrophotography',
    'Equipment selection across DSLR, Mirrorless, Smartphone, and Telescopes, tripod stability, exposure triangle dynamics, and manual star focusing.',
    '2026-12-01T19:00:00+05:30',
    '2026-12-01T20:30:00+05:30',
    'RECORDED',
    ARRAY['11111111-1111-4111-8111-111111111103']::UUID[],
    1
  ),
  (
    'Module 2A',
    'Mobile Astrophotography Focus',
    'Capturing Milky Way cores, constellations, and lunar alignments exclusively on smartphone sensors using RAW/Pro modes.',
    '2026-12-06T19:00:00+05:30',
    '2026-12-06T20:30:00+05:30',
    'RECORDED',
    ARRAY['11111111-1111-4111-8111-111111111103']::UUID[],
    2
  ),
  (
    'Module 2B',
    'Deep-Sky & Solar System Imaging',
    'Tracking mounts, polar alignment, planetary lucky imaging, and exposure calibration for nebulae, galaxies, Moon, and Sun.',
    '2026-12-13T19:00:00+05:30',
    '2026-12-13T20:30:00+05:30',
    'UPCOMING',
    ARRAY['11111111-1111-4111-8111-111111111102']::UUID[],
    3
  ),
  (
    'Module 3',
    'Post-Processing & Data Reduction',
    'Stacking light, dark, flat, and bias frames, noise reduction, background extraction, color calibration, and ethical processing boundaries.',
    '2026-12-20T19:00:00+05:30',
    '2026-12-20T20:30:00+05:30',
    'UPCOMING',
    ARRAY['11111111-1111-4111-8111-111111111101']::UUID[],
    4
  );

INSERT INTO public.announcements (title, body, tag, is_pinned, cta_label, cta_href)
VALUES
  (
    'Submission Portal Open Until December 28, 2026',
    'Competitors across Sri Lanka may now submit original astrophotographs captured between January 1 and December 28, 2026. Ensure both your final image and unedited RAW/original verification file are ready.',
    'SUBMISSIONS',
    true,
    'Submit Photograph',
    '/submit'
  ),
  (
    'Join the Lumina ''26 WhatsApp Community',
    'Connect with fellow Sri Lankan astrophotographers, receive Zoom webinar links directly, and get timely reminders before the December 28 closing date.',
    'COMMUNITY',
    false,
    'Join Community',
    'https://chat.whatsapp.com/placeholder-lumina26'
  );
