ALTER TABLE public.production_jobs ADD COLUMN photo_summary_draft text, ADD COLUMN photo_summary text, ADD COLUMN photo_summary_approved_at timestamptz;
DROP FUNCTION IF EXISTS public.list_public_production_jobs_with_material();
CREATE FUNCTION public.list_public_production_jobs_with_material()
RETURNS TABLE(id uuid, client_name text, work_order text, description text, seller text, start_date date, due_date date, stage production_stage, updated_at timestamptz, material_name text, photo_url text, photo_back_url text, photo_summary text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT j.id, j.client_name, j.work_order, j.description, j.seller, j.start_date, j.due_date, j.stage, j.updated_at, m.name, j.photo_url, j.photo_back_url, j.photo_summary
  FROM public.production_jobs j LEFT JOIN public.materials m ON m.id = j.material_id
  ORDER BY j.due_date, j.work_order;
$$;
REVOKE EXECUTE ON FUNCTION public.list_public_production_jobs_with_material() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_production_jobs_with_material() TO anon, authenticated, service_role;