CREATE TABLE public.quote_shares (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 quote_id uuid NOT NULL UNIQUE REFERENCES public.quotes(id) ON DELETE CASCADE,
 token text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-',''),
 payload jsonb NOT NULL,
 quote_updated_at timestamptz NOT NULL,
 active boolean NOT NULL DEFAULT true,
 approved_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.quote_shares TO authenticated;
GRANT ALL ON public.quote_shares TO service_role;
ALTER TABLE public.quote_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Managers manage quote links" ON public.quote_shares FOR ALL TO authenticated USING (public.has_role(auth.uid(),'manager')) WITH CHECK (public.has_role(auth.uid(),'manager'));
CREATE FUNCTION public.publish_quote_link(_quote_id uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q public.quotes; m public.materials; p jsonb; t text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'manager') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT * INTO q FROM public.quotes WHERE id = _quote_id;
 IF q.id IS NULL THEN RAISE EXCEPTION 'Quote unavailable'; END IF;
 SELECT * INTO m FROM public.materials WHERE id=q.material_id;
 p := jsonb_build_object('clientName',q.client_name,'modelId',q.model_id,'params',(SELECT coalesce(jsonb_object_agg(key,value),'{}'::jsonb) FROM jsonb_each(q.params) WHERE key IN ('length','depth','thickness','returnLength','backsplash','skirt','sink','faucetHoles','miter45','height','steps','risers','shelf')),'area',q.area_m2,'total',q.total,'lines',(SELECT coalesce(jsonb_agg(jsonb_build_object('label',v->>'label','qty',v->'qty','unit',v->>'unit','unitPrice',v->'unitPrice','total',v->'total')),'[]'::jsonb) FROM jsonb_array_elements(q.breakdown) v),'materialName',m.name,'slabPhoto',m.slab_photo,'stoneReference',m.stone_reference,'width',m.slab_width_cm,'height',m.slab_height_cm,'finish',m.surface_finish);
 INSERT INTO public.quote_shares(quote_id,payload,quote_updated_at) VALUES(q.id,p,q.updated_at)
 ON CONFLICT (quote_id) DO UPDATE SET payload=EXCLUDED.payload, quote_updated_at=EXCLUDED.quote_updated_at, active=true,
 approved_at=CASE WHEN quote_shares.payload=EXCLUDED.payload THEN quote_shares.approved_at ELSE NULL END
 RETURNING token INTO t;
 RETURN t;
END $$;
REVOKE ALL ON FUNCTION public.publish_quote_link(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publish_quote_link(uuid) TO authenticated;
CREATE FUNCTION public.read_shared_quote(_token text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT jsonb_build_object('project',payload,'approvedAt',approved_at) FROM public.quote_shares WHERE token=_token AND active AND length(_token)=64;
$$;
REVOKE ALL ON FUNCTION public.read_shared_quote(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_shared_quote(text) TO anon,authenticated,service_role;
CREATE FUNCTION public.approve_shared_quote(_token text, _project jsonb) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.quote_shares;
BEGIN
 SELECT * INTO s FROM public.quote_shares WHERE token=_token AND active AND length(_token)=64 FOR UPDATE;
 IF s.id IS NULL OR s.payload IS DISTINCT FROM _project OR coalesce((s.payload->>'total')::numeric,0)<=0 OR EXISTS(SELECT 1 FROM jsonb_array_elements(s.payload->'lines') v WHERE coalesce((v->>'unitPrice')::numeric,0)<=0) THEN RETURN false; END IF;
 UPDATE public.quote_shares SET approved_at=coalesce(approved_at,now()) WHERE id=s.id;
 UPDATE public.quotes SET status='aprovado' WHERE id=s.quote_id AND updated_at=s.quote_updated_at AND status IN ('rascunho','enviado');
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.approve_shared_quote(text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_shared_quote(text,jsonb) TO anon,authenticated,service_role;