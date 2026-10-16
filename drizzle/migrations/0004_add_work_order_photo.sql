ALTER TABLE public.production_jobs ADD COLUMN photo_url text;
CREATE POLICY "Managers upload work order photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'work-orders' AND public.has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers update work order photos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'work-orders' AND public.has_role(auth.uid(), 'manager'));
CREATE POLICY "Managers delete work order photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'work-orders' AND public.has_role(auth.uid(), 'manager'));
DROP FUNCTION public.list_public_production_jobs_with_material();
CREATE FUNCTION public.list_public_production_jobs_with_material()
 RETURNS TABLE(id uuid, client_name text, work_order text, description text, seller text, start_date date, due_date date, stage production_stage, updated_at timestamptz, material_name text, photo_url text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  SELECT j.id, j.client_name, j.work_order, j.description, j.seller, j.start_date, j.due_date, j.stage, j.updated_at, m.name, j.photo_url
  FROM public.production_jobs j LEFT JOIN public.materials m ON m.id = j.material_id
  ORDER BY j.due_date, j.work_order;
$$;
REVOKE EXECUTE ON FUNCTION public.list_public_production_jobs_with_material() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_production_jobs_with_material() TO anon, authenticated, service_role;