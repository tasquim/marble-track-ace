CREATE OR REPLACE FUNCTION public.publish_quote_link(_quote_id uuid) RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE q public.quotes; m public.materials; p jsonb; t text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'manager') THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT * INTO q FROM public.quotes WHERE id = _quote_id;
 IF q.id IS NULL THEN RAISE EXCEPTION 'Quote unavailable'; END IF;
 SELECT * INTO m FROM public.materials WHERE id=q.material_id;
 p := jsonb_build_object('clientName',q.client_name,'modelId',q.model_id,'params',(SELECT coalesce(jsonb_object_agg(key,value),'{}'::jsonb) FROM jsonb_each(q.params) WHERE key IN ('length','depth','thickness','returnLength','leftReturnLength','rightReturnLength','backsplash','skirt','sideSkirt','sink','sinkCount','sinkShape','faucetHoles','miter45','height','steps','risers','shelf')),'area',q.area_m2,'total',q.total,'lines',(SELECT coalesce(jsonb_agg(jsonb_build_object('label',v->>'label','qty',v->'qty','unit',v->>'unit','unitPrice',v->'unitPrice','total',v->'total')),'[]'::jsonb) FROM jsonb_array_elements(q.breakdown) v),'materialName',m.name,'slabPhoto',m.slab_photo,'stoneReference',m.stone_reference,'width',m.slab_width_cm,'height',m.slab_height_cm,'finish',m.surface_finish);
 INSERT INTO public.quote_shares(quote_id,payload,quote_updated_at) VALUES(q.id,p,q.updated_at)
 ON CONFLICT (quote_id) DO UPDATE SET payload=EXCLUDED.payload, quote_updated_at=EXCLUDED.quote_updated_at, active=true,
 approved_at=CASE WHEN quote_shares.payload=EXCLUDED.payload THEN quote_shares.approved_at ELSE NULL END RETURNING token INTO t;
 RETURN t;
END $function$;