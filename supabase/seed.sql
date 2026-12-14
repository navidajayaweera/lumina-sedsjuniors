-- Seed baseline Lumina '26 competition schedule configuration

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
