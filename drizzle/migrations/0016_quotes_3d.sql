ALTER TABLE public.materials
  ADD COLUMN price_per_m2 numeric NOT NULL DEFAULT 0,
  ADD COLUMN color text NOT NULL DEFAULT '#8a8580',
  ADD COLUMN texture text NOT NULL DEFAULT 'granito';

CREATE TABLE public.quote_extras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  unit text NOT NULL DEFAULT 'un',
  price numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quote_extras TO authenticated;
GRANT ALL ON public.quote_extras TO service_role;
ALTER TABLE public.quote_extras ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers manage quote extras" ON public.quote_extras FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'manager')) WITH CHECK (public.has_role(auth.uid(), 'manager'));

INSERT INTO public.quote_extras (code, name, unit, price) VALUES
 ('cuba_esculpida','Cuba esculpida','un',0),
 ('recorte_cuba','Recorte de cuba','un',0),
 ('furo_torneira','Furo de torneira','un',0),
 ('acabamento_45','Acabamento 45°','ml',0);

CREATE TABLE public.quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL,
  phone text,
  model_id text NOT NULL,
  params jsonb NOT NULL DEFAULT '{}'::jsonb,
  material_id uuid REFERENCES public.materials(id),
  area_m2 numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  breakdown jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'rascunho',
  notes text,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quotes TO authenticated;
GRANT ALL ON public.quotes TO service_role;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers manage quotes" ON public.quotes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'manager')) WITH CHECK (public.has_role(auth.uid(), 'manager'));
CREATE TRIGGER quotes_set_updated_at BEFORE UPDATE ON public.quotes
  FOR EACH ROW EXECUTE FUNCTION public.set_production_job_updated_at();