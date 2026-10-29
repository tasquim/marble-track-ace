-- Expose who is working on each stage to the public RPC (team names are not private data).
DROP FUNCTION public.list_public_production_jobs_with_material();

CREATE OR REPLACE FUNCTION public.list_public_production_jobs_with_material()
 RETURNS TABLE(id uuid, client_name text, work_order text, description text, seller text, start_date date, due_date date, stage production_stage, updated_at timestamp with time zone, material_name text, photo_url text, photo_back_url text, photo_summary text, corte_started_at timestamp with time zone, corte_finished_at timestamp with time zone, acabamento_started_at timestamp with time zone, acabamento_finished_at timestamp with time zone, instalacao_started_at timestamp with time zone, instalacao_finished_at timestamp with time zone, cutting_workers text, finishing_workers text, installation_workers text)
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT j.id, j.client_name, j.work_order, j.description, j.seller, j.start_date, j.due_date, j.stage, j.updated_at, m.name, j.photo_url, j.photo_back_url, j.photo_summary, j.corte_started_at, j.corte_finished_at, j.acabamento_started_at, j.acabamento_finished_at, j.instalacao_started_at, j.instalacao_finished_at, j.cutting_workers, j.finishing_workers, j.installation_workers
  FROM public.production_jobs j LEFT JOIN public.materials m ON m.id = j.material_id
  ORDER BY j.due_date, j.work_order;
$function$;

GRANT EXECUTE ON FUNCTION public.list_public_production_jobs_with_material() TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.list_public_production_jobs_with_material() IS 'Public production read: limited fields incl. stage team names; no address, phone, payment or amounts.';