DROP FUNCTION IF EXISTS public.list_public_measurement_jobs();
CREATE FUNCTION public.list_public_measurement_jobs()
 RETURNS TABLE(id uuid, client_name text, work_order text, description text, start_date date, due_date date, stage production_stage, address text, phone text, photo_url text, photo_back_url text, photo_summary text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT j.id, j.client_name, j.work_order, j.description, j.start_date, j.due_date, j.stage, j.address, j.phone, j.photo_url, j.photo_back_url, j.photo_summary
  FROM public.production_jobs j
  WHERE j.job_kind = 'medicao'
  ORDER BY j.due_date, j.work_order;
$function$;
REVOKE EXECUTE ON FUNCTION public.list_public_measurement_jobs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_measurement_jobs() TO anon, authenticated, service_role;