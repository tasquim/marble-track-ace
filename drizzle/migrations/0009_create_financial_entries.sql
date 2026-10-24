CREATE TYPE public.financial_entry_type AS ENUM ('entrada', 'saida');

CREATE TABLE public.financial_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_type public.financial_entry_type NOT NULL,
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 200),
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  category text CHECK (category IS NULL OR char_length(category) <= 80),
  production_job_id uuid REFERENCES public.production_jobs(id) ON DELETE SET NULL,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.financial_entries TO authenticated;
GRANT ALL ON public.financial_entries TO service_role;
ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers can read financial entries"
ON public.financial_entries
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Managers can create financial entries"
ON public.financial_entries
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'manager') AND created_by = auth.uid());

CREATE POLICY "Managers can update financial entries"
ON public.financial_entries
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'manager'))
WITH CHECK (public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Managers can delete financial entries"
ON public.financial_entries
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'manager'));

CREATE TRIGGER financial_entries_set_updated_at
BEFORE UPDATE ON public.financial_entries
FOR EACH ROW EXECUTE FUNCTION public.set_production_job_updated_at();

CREATE INDEX financial_entries_date_idx ON public.financial_entries (entry_date DESC);
CREATE INDEX financial_entries_type_idx ON public.financial_entries (entry_type);
CREATE INDEX financial_entries_job_idx ON public.financial_entries (production_job_id);
ALTER PUBLICATION supabase_realtime ADD TABLE public.financial_entries;
