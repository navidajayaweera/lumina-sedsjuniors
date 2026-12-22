-- Incremental Migration 0009: Admin Public Voting Toggle (Off by Default)
-- Safe and idempotent to run on existing Lumina '26 databases.

ALTER TABLE public.competition_settings
  ADD COLUMN IF NOT EXISTS voting_open BOOLEAN NOT NULL DEFAULT false;

UPDATE public.competition_settings
SET voting_open = false
WHERE id = 1 AND voting_open IS NULL;

-- Enforce voting_open at the database layer for authenticated voting mutations
DROP POLICY IF EXISTS "Insert public vote" ON public.public_votes;
CREATE POLICY "Insert public vote" ON public.public_votes
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND voter_key = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.competition_settings cs
      WHERE cs.id = 1 AND cs.voting_open = true
    )
    AND EXISTS (
      SELECT 1 FROM public.submissions s
      WHERE s.id = submission_id
        AND s.status IN ('APPROVED', 'SHORTLISTED')
    )
  );

DROP POLICY IF EXISTS "Delete own public vote" ON public.public_votes;
CREATE POLICY "Delete own public vote" ON public.public_votes
  FOR DELETE USING (
    auth.uid() IS NOT NULL
    AND voter_key = auth.uid()::text
    AND EXISTS (
      SELECT 1 FROM public.competition_settings cs
      WHERE cs.id = 1 AND cs.voting_open = true
    )
  );
