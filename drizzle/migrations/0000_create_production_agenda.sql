CREATE TYPE public.production_stage AS ENUM ('aguardando', 'medicao', 'corte', 'acabamento', 'instalacao', 'concluido');

CREATE TYPE public.app_role AS ENUM ('manager');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

CREATE POLICY "Managers can read own role"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE TABLE public.production_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name text NOT NULL CHECK (char_length(client_name) BETWEEN 1 AND 120),
  work_order text NOT NULL CHECK (char_length(work_order) BETWEEN 1 AND 30),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 300),
  seller text NOT NULL CHECK (char_length(seller) BETWEEN 1 AND 100),
  start_date date NOT NULL,
  due_date date NOT NULL,
  stage public.production_stage NOT NULL DEFAULT 'aguardando',
  address text CHECK (address IS NULL OR char_length(address) <= 300),
  payment_details text CHECK (payment_details IS NULL OR char_length(payment_details) <= 500),
  total_amount numeric(12,2) CHECK (total_amount IS NULL OR total_amount >= 0),
  phone text CHECK (phone IS NULL OR char_length(phone) <= 30),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT production_jobs_dates_valid CHECK (due_date >= start_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.production_jobs TO authenticated;
GRANT ALL ON public.production_jobs TO service_role;
ALTER TABLE public.production_jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers can read jobs"
ON public.production_jobs
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Managers can create jobs"
ON public.production_jobs
FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'manager') AND created_by = auth.uid());

CREATE POLICY "Managers can update jobs"
ON public.production_jobs
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'manager'))
WITH CHECK (public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Managers can delete jobs"
ON public.production_jobs
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'manager'));

CREATE OR REPLACE FUNCTION public.set_production_job_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER production_jobs_set_updated_at
BEFORE UPDATE ON public.production_jobs
FOR EACH ROW EXECUTE FUNCTION public.set_production_job_updated_at();

CREATE INDEX production_jobs_due_date_idx ON public.production_jobs (due_date);
CREATE INDEX production_jobs_stage_idx ON public.production_jobs (stage);
CREATE UNIQUE INDEX production_jobs_work_order_idx ON public.production_jobs (work_order);

CREATE OR REPLACE FUNCTION public.list_public_production_jobs()
RETURNS TABLE (
  id uuid,
  client_name text,
  work_order text,
  description text,
  seller text,
  start_date date,
  due_date date,
  stage public.production_stage,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    j.id, j.client_name, j.work_order, j.description, j.seller,
    j.start_date, j.due_date, j.stage, j.updated_at
  FROM public.production_jobs j
  ORDER BY j.due_date, j.client_name
$$;
REVOKE ALL ON FUNCTION public.list_public_production_jobs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_production_jobs() TO anon, authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.production_jobs;