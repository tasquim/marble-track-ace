-- Catalog of named stone surfaces with real supplier/reference photos.
ALTER TABLE public.materials
  ADD COLUMN IF NOT EXISTS stone_type text NOT NULL DEFAULT 'granito',
  ADD COLUMN IF NOT EXISTS photo_url text,
  ADD COLUMN IF NOT EXISTS photo_source text;

ALTER TABLE public.materials
  DROP CONSTRAINT IF EXISTS materials_stone_type_check;
ALTER TABLE public.materials
  ADD CONSTRAINT materials_stone_type_check
  CHECK (stone_type IN ('granito', 'marmore', 'quartzo'));

-- Publicly readable image bucket; only managers can add, replace, or remove photos.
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

-- Initial catalogue. Prices stay at zero so no commercial value is invented;
-- the manager fills each value from the shop's approved price table.
INSERT INTO public.materials
  (name, price_per_m2, color, texture, stone_type, photo_url, photo_source)
VALUES
  ('Preto São Gabriel', 0, '#ffffff', 'granito', 'granito',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-preto-sao-gabriel-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Itaúnas', 0, '#ffffff', 'granito', 'granito',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-itaunas-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Dallas', 0, '#ffffff', 'granito', 'granito',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-dallas-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Verde Ubatuba', 0, '#ffffff', 'granito', 'granito',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-verde-ubatuba-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Siena', 0, '#ffffff', 'granito', 'granito',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-siena-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Cinza Corumbá', 0, '#ffffff', 'granito', 'granito',
   'https://static.wixstatic.com/media/aa3112_7519207b4fdd47c2bdd96da203312c7d~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_7519207b4fdd47c2bdd96da203312c7d~mv2.jpg',
   'https://www.marmorariasaojose.com.br/preferidos'),
  ('Cinza Andorinha', 0, '#ffffff', 'granito', 'granito',
   'https://static.wixstatic.com/media/aa3112_075fa25bb54648f3839d3a958bead75c~mv2.jpg/v1/fill/w_680%2Ch_462%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/aa3112_075fa25bb54648f3839d3a958bead75c~mv2.jpg',
   'https://www.marmorariasaojose.com.br/preferidos'),
  ('Amarelo Ornamental', 0, '#ffffff', 'granito', 'granito',
   'https://static.wixstatic.com/media/aa3112_2656a65b58bb49a596f0a06282d6890c~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_2656a65b58bb49a596f0a06282d6890c~mv2.jpg',
   'https://www.marmorariasaojose.com.br/preferidos'),
  ('Café Imperial', 0, '#ffffff', 'granito', 'granito',
   'https://static.wixstatic.com/media/aa3112_18fe280b8f804e18a17d8823acbca1f8~mv2.jpg/v1/fill/w_680%2Ch_461%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/aa3112_18fe280b8f804e18a17d8823acbca1f8~mv2.jpg',
   'https://www.marmorariasaojose.com.br/preferidos'),
  ('Preto Via Láctea', 0, '#ffffff', 'granito', 'granito',
   'https://static.wixstatic.com/media/aa3112_46cfb8829d954ea48af793b2def7d875~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_46cfb8829d954ea48af793b2def7d875~mv2.jpg',
   'https://www.marmorariasaojose.com.br/preferidos'),

  ('Branco Paraná', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-parana-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Verde Guatemala', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-verde-guatemala-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Travertino Romano', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-travertino-romano-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Mármore Branco', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-marmore-branco-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Marrom Imperador', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-marrom-imperador-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Calacatta (Mármore)', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-calacatta-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Carrara (Mármore)', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-carrara-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Nero Marquina', 0, '#ffffff', 'marmore', 'marmore',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-nero-marquina-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),

  ('Branco Stellar (Quartzo)', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-stellar-800.webp',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Cinza Grey (Quartzo)', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://ingamarmarmores.com.br/assets/img/pedras/ref-cinza-grey-800.webp?v=2',
   'https://ingamarmarmores.com.br/pedras/'),
  ('Branco Estelar Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/branco-estelar-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Calacatta Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/calacata-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Carrara Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/carrara-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Cinza Estelar Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/cinza-estelar-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Et Marquina Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/silestone-eternal-marquina-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Piguês Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/pigues-silestone-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Preto Estelar Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/preto-estelar-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Armani Calacata Venato (Quartzo)', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-armani-calacata-venato-1-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Cristal White (Quartzo)', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-cristal-white-1-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('Intense White (Quartzo)', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-intense-white-1-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo'),
  ('White Storm Silestone', 0, '#ffffff', 'quartzo', 'quartzo',
   'https://www.dprrevestimentos.com.br/materiais/white-storm-640.webp',
   'https://www.dprrevestimentos.com.br/materiais/quartzo')
ON CONFLICT DO NOTHING;

-- Existing names from the shop inherit a reference photo only when no photo exists.
UPDATE public.materials AS m
SET stone_type = seed.stone_type,
    photo_url = seed.photo_url,
    photo_source = seed.photo_source,
    texture = seed.stone_type,
    color = '#ffffff'
FROM (
  VALUES
    ('Preto São Gabriel', 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-preto-sao-gabriel-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Branco Itaúnas', 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-itaunas-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Branco Dallas', 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-dallas-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Verde Ubatuba', 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-verde-ubatuba-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Branco Siena', 'granito', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-siena-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Cinza Corumbá', 'granito', 'https://static.wixstatic.com/media/aa3112_7519207b4fdd47c2bdd96da203312c7d~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_7519207b4fdd47c2bdd96da203312c7d~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
    ('Cinza Andorinha', 'granito', 'https://static.wixstatic.com/media/aa3112_075fa25bb54648f3839d3a958bead75c~mv2.jpg/v1/fill/w_680%2Ch_462%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/aa3112_075fa25bb54648f3839d3a958bead75c~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
    ('Amarelo Ornamental', 'granito', 'https://static.wixstatic.com/media/aa3112_2656a65b58bb49a596f0a06282d6890c~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_2656a65b58bb49a596f0a06282d6890c~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
    ('Café Imperial', 'granito', 'https://static.wixstatic.com/media/aa3112_18fe280b8f804e18a17d8823acbca1f8~mv2.jpg/v1/fill/w_680%2Ch_461%2Cal_c%2Cq_80%2Cenc_avif%2Cquality_auto/aa3112_18fe280b8f804e18a17d8823acbca1f8~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
    ('Preto Via Láctea', 'granito', 'https://static.wixstatic.com/media/aa3112_46cfb8829d954ea48af793b2def7d875~mv2.jpg/v1/fill/w_900%2Ch_500%2Cal_c%2Cq_85%2Cenc_avif%2Cquality_auto/aa3112_46cfb8829d954ea48af793b2def7d875~mv2.jpg', 'https://www.marmorariasaojose.com.br/preferidos'),
    ('Branco Paraná', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-parana-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Verde Guatemala', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-verde-guatemala-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Travertino Romano', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-travertino-romano-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Mármore Branco', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-marmore-branco-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Marrom Imperador', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-marrom-imperador-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Calacatta (Mármore)', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-calacatta-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Carrara (Mármore)', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-carrara-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Nero Marquina', 'marmore', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-nero-marquina-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Branco Stellar (Quartzo)', 'quartzo', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-branco-stellar-800.webp', 'https://ingamarmarmores.com.br/pedras/'),
    ('Cinza Grey (Quartzo)', 'quartzo', 'https://ingamarmarmores.com.br/assets/img/pedras/ref-cinza-grey-800.webp?v=2', 'https://ingamarmarmores.com.br/pedras/'),
    ('Branco Estelar Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/branco-estelar-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Calacatta Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/calacata-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Carrara Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/carrara-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Cinza Estelar Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/cinza-estelar-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Et Marquina Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/silestone-eternal-marquina-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Piguês Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/pigues-silestone-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Preto Estelar Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/preto-estelar-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Armani Calacata Venato (Quartzo)', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-armani-calacata-venato-1-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Cristal White (Quartzo)', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-cristal-white-1-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('Intense White (Quartzo)', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/sob-encomenda-intense-white-1-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo'),
    ('White Storm Silestone', 'quartzo', 'https://www.dprrevestimentos.com.br/materiais/white-storm-640.webp', 'https://www.dprrevestimentos.com.br/materiais/quartzo')
) AS seed(name, stone_type, photo_url, photo_source)
WHERE lower(btrim(m.name)) = lower(btrim(seed.name))
  AND (m.photo_url IS NULL OR btrim(m.photo_url) = '');
