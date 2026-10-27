ALTER TABLE public.production_jobs
  ADD COLUMN corte_started_at timestamptz, ADD COLUMN corte_finished_at timestamptz,
  ADD COLUMN acabamento_started_at timestamptz, ADD COLUMN acabamento_finished_at timestamptz,
  ADD COLUMN instalacao_started_at timestamptz, ADD COLUMN instalacao_finished_at timestamptz;

CREATE OR REPLACE FUNCTION public.stamp_production_stage()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.stage IS NOT DISTINCT FROM OLD.stage THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.stage = 'corte' THEN NEW.corte_finished_at := now();
    ELSIF OLD.stage = 'acabamento' THEN NEW.acabamento_finished_at := now();
    ELSIF OLD.stage = 'instalacao' THEN NEW.instalacao_finished_at := now(); END IF;
  END IF;
  IF NEW.stage = 'corte' THEN NEW.corte_started_at := now(); NEW.corte_finished_at := NULL;
  ELSIF NEW.stage = 'acabamento' THEN NEW.acabamento_started_at := now(); NEW.acabamento_finished_at := NULL;
  ELSIF NEW.stage = 'instalacao' THEN NEW.instalacao_started_at := now(); NEW.instalacao_finished_at := NULL; END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER production_jobs_stamp_stage
BEFORE INSERT OR UPDATE OF stage ON public.production_jobs
FOR EACH ROW EXECUTE FUNCTION public.stamp_production_stage();