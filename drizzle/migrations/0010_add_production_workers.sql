ALTER TABLE public.production_jobs
  ADD COLUMN IF NOT EXISTS cutting_workers text,
  ADD COLUMN IF NOT EXISTS finishing_workers text,
  ADD COLUMN IF NOT EXISTS installation_workers text;

ALTER TABLE public.production_jobs
  DROP CONSTRAINT IF EXISTS production_jobs_cutting_workers_length,
  DROP CONSTRAINT IF EXISTS production_jobs_finishing_workers_length,
  DROP CONSTRAINT IF EXISTS production_jobs_installation_workers_length;

ALTER TABLE public.production_jobs
  ADD CONSTRAINT production_jobs_cutting_workers_length
    CHECK (cutting_workers IS NULL OR char_length(cutting_workers) <= 300),
  ADD CONSTRAINT production_jobs_finishing_workers_length
    CHECK (finishing_workers IS NULL OR char_length(finishing_workers) <= 300),
  ADD CONSTRAINT production_jobs_installation_workers_length
    CHECK (installation_workers IS NULL OR char_length(installation_workers) <= 300);
