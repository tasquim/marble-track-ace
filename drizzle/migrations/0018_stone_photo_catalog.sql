-- Separate catalogue for the 3D quotation module.
-- Keep the existing production materials table unchanged.
CREATE TABLE public.quote_stone_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  price_per_m2 numeric NOT NULL DEFAULT 0 CHECK (price_per_m2 >= 0),
  stone_type text NOT NULL DEFAULT 'granito'
    CHECK (stone_type IN ('granito', 'marmore', 'quartzo')),
  photo_url text,
  photo_source text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX quote_stone_materials_unique_name
  ON public.quote_stone_materials (lower(btrim(name)));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.quote_stone_materials TO authenticated;
GRANT ALL ON public.quote_stone_materials TO service_role;
ALTER TABLE public.quote_stone_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Managers manage quote stone materials"
  ON public.quote_stone_materials FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'manager'))
  WITH CHECK (public.has_role(auth.uid(), 'manager'));

ALTER TABLE public.quotes
  ADD COLUMN IF NOT EXISTS stone_material_id uuid
  REFERENCES public.quote_stone_materials(id);

CREATE INDEX IF NOT EXISTS quotes_stone_material_id_idx
  ON public.quotes(stone_material_id);

-- Publicly readable photos; only managers may upload, replace, or remove them.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'stone-material-photos',
  'stone-material-photos',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

DROP POLICY IF EXISTS "Public read stone material photos" ON storage.objects;
CREATE POLICY "Public read stone material photos"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'stone-material-photos');

DROP POLICY IF EXISTS "Managers upload stone material photos" ON storage.objects;
CREATE POLICY "Managers upload stone material photos"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'stone-material-photos'
    AND public.has_role(auth.uid(), 'manager')
  );

DROP POLICY IF EXISTS "Managers update stone material photos" ON storage.objects;
CREATE POLICY "Managers update stone material photos"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'stone-material-photos'
    AND public.has_role(auth.uid(), 'manager')
  )
  WITH CHECK (
    bucket_id = 'stone-material-photos'
    AND public.has_role(auth.uid(), 'manager')
  );

DROP POLICY IF EXISTS "Managers delete stone material photos" ON storage.objects;
CREATE POLICY "Managers delete stone material photos"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'stone-material-photos'
    AND public.has_role(auth.uid(), 'manager')
  );

-- Common Brazilian market references. No sales prices are fabricated.
INSERT INTO public.quote_stone_materials
  (name, price_per_m2, stone_type, photo_url, photo_source)
VALUES
  ('Preto São Gabriel', 0, 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-preto-sao-gabriel-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Itaúnas', 0, 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-itaunas-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Dallas', 0, 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-dallas-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Verde Ubatuba', 0, 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-verde-ubatuba-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Siena', 0, 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-siena-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Cinza Corumbá', 0, 'granito', 'https://static.wixstatic.com/media/aa3112_7519207b4fdd47c2bdd96da203312c7d~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_7519207b4fdd47c2bdd96da203312c7d~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
  ('Cinza Andorinha', 0, 'granito', 'https://static.wixstatic.com/media/aa3112_075fa25bb54648f3839d3a958bead75c~mv2.jpg/v1/fill/w_680%2Ch_462%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/aa3112_075fa25bb54648f3839d3a958bead75c~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
  ('Amarelo Ornamental', 0, 'granito', 'https://static.wixstatic.com/media/aa3112_2656a65b58bb49a596f0a06282d6890c~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_2656a65b58bb49a596f0a06282d6890c~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
  ('Café Imperial', 0, 'granito', 'https://static.wixstatic.com/media/aa3112_18fe280b8f804e18a17d8823acbca1f8~mv2.jpg/v1/fill/w_680%2Ch_461%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/aa3112_18fe280b8f804e18a17d8823acbca1f8~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
  ('Preto Via Láctea', 0, 'granito', 'https://static.wixstatic.com/media/aa3112_46cfb8829d954ea48af793b2def7d875~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_46cfb8829d954ea48af793b2def7d875~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
  ('Branco Paraná', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-parana-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Verde Guatemala', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-verde-guatemala-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Travertino Romano', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-travertino-romano-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Mármore Branco', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-marmore-branco-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Marrom Imperador', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-marrom-imperador-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Calacatta (Mármore)', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-calacatta-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Carrara (Mármore)', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-carrara-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Nero Marquina', 0, 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-nero-marquina-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Stellar (Quartzo)', 0, 'quartzo', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-stellar-800.webp', 'https://ingamarmarmores.com.br/pedras/'),
  ('Cinza Grey (Quartzo)', 0, 'quartzo', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-cinza-grey-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Estelar Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/branco-estelar-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Calacatta Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/calacata-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Carrara Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/carrara-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Cinza Estelar Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/cinza-estelar-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Et Marquina Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/silestone-eternal-marquina-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Piguês Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/pigues-silestone-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Preto Estelar Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/preto-estelar-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Armani Calacata Venato (Quartzo)', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-armani-calacata-venato-1-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Cristal White (Quartzo)', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-cristal-white-1-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Intense White (Quartzo)', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-intense-white-1-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('White Storm Silestone', 0, 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/white-storm-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo')
ON CONFLICT DO NOTHING;
