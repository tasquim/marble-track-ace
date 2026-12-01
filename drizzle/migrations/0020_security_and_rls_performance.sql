-- Least-privilege role helper: caller can only see their own user_roles row via RLS.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Measurement RPC contains customer address and phone; execute as caller so RLS applies.
CREATE OR REPLACE FUNCTION public.list_public_measurement_jobs()
 RETURNS TABLE(
   id uuid, client_name text, work_order text, description text,
   start_date date, due_date date, stage public.production_stage,
   address text, phone text, photo_url text, photo_back_url text, photo_summary text
 )
 LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $function$
  SELECT j.id, j.client_name, j.work_order, j.description, j.start_date,
         j.due_date, j.stage, j.address, j.phone, j.photo_url,
         j.photo_back_url, j.photo_summary
  FROM public.production_jobs j
  WHERE j.job_kind = 'medicao'
    AND public.has_role((select auth.uid()), 'manager')
  ORDER BY j.due_date, j.work_order;
$function$;
REVOKE ALL ON FUNCTION public.list_public_measurement_jobs() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_public_measurement_jobs() TO authenticated, service_role;

-- Superseded RPC: the application uses list_public_production_jobs_with_material.
REVOKE ALL ON FUNCTION public.list_public_production_jobs() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_production_jobs() TO service_role;

-- Cache auth.uid()/role checks as initplans instead of evaluating per row.
DROP POLICY IF EXISTS "Managers can read own role" ON public.user_roles;
CREATE POLICY "Managers can read own role" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "Managers can read jobs" ON public.production_jobs;
CREATE POLICY "Managers can read jobs" ON public.production_jobs
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers can create jobs" ON public.production_jobs;
CREATE POLICY "Managers can create jobs" ON public.production_jobs
  FOR INSERT TO authenticated
  WITH CHECK (
    (select public.has_role((select auth.uid()), 'manager'))
    AND created_by = (select auth.uid())
  );

DROP POLICY IF EXISTS "Managers can update jobs" ON public.production_jobs;
CREATE POLICY "Managers can update jobs" ON public.production_jobs
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers can delete jobs" ON public.production_jobs;
CREATE POLICY "Managers can delete jobs" ON public.production_jobs
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers read materials" ON public.materials;
CREATE POLICY "Managers read materials" ON public.materials
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers add materials" ON public.materials;
CREATE POLICY "Managers add materials" ON public.materials
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers edit materials" ON public.materials;
CREATE POLICY "Managers edit materials" ON public.materials
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers manage financial entries" ON public.financial_entries;
CREATE POLICY "Managers manage financial entries" ON public.financial_entries
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers manage quote extras" ON public.quote_extras;
CREATE POLICY "Managers manage quote extras" ON public.quote_extras
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers manage quotes" ON public.quotes;
CREATE POLICY "Managers manage quotes" ON public.quotes
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers manage quote stone materials" ON public.quote_stone_materials;
CREATE POLICY "Managers manage quote stone materials" ON public.quote_stone_materials
  FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'manager')));

-- Apply the same initplan pattern to Storage object policies.
DROP POLICY IF EXISTS "Managers upload work order photos" ON storage.objects;
CREATE POLICY "Managers upload work order photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'work-orders' AND (select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers update work order photos" ON storage.objects;
CREATE POLICY "Managers update work order photos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'work-orders' AND (select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK (bucket_id = 'work-orders' AND (select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers delete work order photos" ON storage.objects;
CREATE POLICY "Managers delete work order photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'work-orders' AND (select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers view work order photos" ON storage.objects;
CREATE POLICY "Managers view work order photos" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'work-orders' AND (select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers upload stone material photos" ON storage.objects;
CREATE POLICY "Managers upload stone material photos" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'stone-material-photos' AND (select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers update stone material photos" ON storage.objects;
CREATE POLICY "Managers update stone material photos" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'stone-material-photos' AND (select public.has_role((select auth.uid()), 'manager')))
  WITH CHECK (bucket_id = 'stone-material-photos' AND (select public.has_role((select auth.uid()), 'manager')));

DROP POLICY IF EXISTS "Managers delete stone material photos" ON storage.objects;
CREATE POLICY "Managers delete stone material photos" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'stone-material-photos' AND (select public.has_role((select auth.uid()), 'manager')));

-- Index both currently unindexed foreign keys reported by Supabase Advisors.
CREATE INDEX IF NOT EXISTS financial_entries_production_job_id_idx
  ON public.financial_entries(production_job_id);
CREATE INDEX IF NOT EXISTS quotes_material_id_idx
  ON public.quotes(material_id);
