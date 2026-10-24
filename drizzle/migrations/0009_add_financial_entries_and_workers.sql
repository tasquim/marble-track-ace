ALTER TABLE public.production_jobs
  ADD COLUMN IF NOT EXISTS cutting_workers text,
  ADD COLUMN IF NOT EXISTS finishing_workers text,
  ADD COLUMN IF NOT EXISTS installation_workers text;

DO $$ BEGIN
  CREATE TYPE public.financial_entry_type AS ENUM ('entrada','saida');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.financial_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_type public.financial_entry_type NOT NULL,
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 200),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  entry_date date NOT NULL DEFAULT current_date,
  category text CHECK (category IS NULL OR char_length(category) <= 80),
  production_job_id uuid REFERENCES public.production_jobs(id) ON DELETE SET NULL,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.financial_entries TO authenticated;
GRANT ALL ON public.financial_entries TO service_role;
ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers manage financial entries" ON public.financial_entries
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'manager'))
  WITH CHECK (public.has_role(auth.uid(), 'manager'));

CREATE INDEX IF NOT EXISTS financial_entries_date_idx ON public.financial_entries(entry_date DESC);