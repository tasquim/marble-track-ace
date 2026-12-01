-- Harden account provisioning and measurement data access.
-- New OAuth users must not become managers automatically. A manager is assigned
-- deliberately after the owner's account has been created.
DROP TRIGGER IF EXISTS assign_manager_role_after_signup ON auth.users;
DROP FUNCTION IF EXISTS public.assign_manager_role_on_signup();

-- Measurement records include customer address and phone, so they are manager-only.
CREATE OR REPLACE FUNCTION public.list_public_measurement_jobs()
 RETURNS TABLE(
   id uuid,
   client_name text,
   work_order text,
   description text,
   start_date date,
   due_date date,
   stage public.production_stage,
   address text,
   phone text,
   photo_url text,
   photo_back_url text,
   photo_summary text
 )
 LANGUAGE sql
 STABLE
 SECURITY DEFINER
 SET search_path = public
AS $function$
  SELECT
    j.id,
    j.client_name,
    j.work_order,
    j.description,
    j.start_date,
    j.due_date,
    j.stage,
    j.address,
    j.phone,
    j.photo_url,
    j.photo_back_url,
    j.photo_summary
  FROM public.production_jobs j
  WHERE j.job_kind = 'medicao'
    AND public.has_role(auth.uid(), 'manager')
  ORDER BY j.due_date, j.work_order;
$function$;

REVOKE ALL ON FUNCTION public.list_public_measurement_jobs() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.list_public_measurement_jobs() FROM anon;
GRANT EXECUTE ON FUNCTION public.list_public_measurement_jobs() TO authenticated, service_role;
COMMENT ON FUNCTION public.list_public_measurement_jobs() IS
  'Manager-only measurement job list; includes customer contact/address data and is not available to anonymous visitors.';

-- Work-order photos are private; the app returns short-lived signed URLs from
-- its server-side function rather than exposing the bucket publicly.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'work-orders',
  'work-orders',
  false,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];
