CREATE TABLE public.materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.materials TO authenticated;
GRANT ALL ON public.materials TO service_role;
ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers read materials" ON public.materials FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers add materials" ON public.materials FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers edit materials" ON public.materials FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'manager')) WITH CHECK (public.has_role(auth.uid(), 'manager'));
CREATE UNIQUE INDEX materials_unique_name ON public.materials (lower(btrim(name)));
ALTER TABLE public.production_jobs ADD COLUMN material_id uuid REFERENCES public.materials(id);
CREATE INDEX production_jobs_material_id_idx ON public.production_jobs(material_id);
CREATE FUNCTION public.list_public_production_jobs_with_material()
RETURNS TABLE(id uuid, client_name text, work_order text, description text, seller text, start_date date, due_date date, stage public.production_stage, updated_at timestamptz, material_name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT j.id, j.client_name, j.work_order, j.description, j.seller, j.start_date, j.due_date, j.stage, j.updated_at, m.name
  FROM public.production_jobs j LEFT JOIN public.materials m ON m.id = j.material_id
  ORDER BY j.due_date, j.work_order;
$$;
REVOKE ALL ON FUNCTION public.list_public_production_jobs_with_material() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_production_jobs_with_material() TO anon, authenticated, service_role;