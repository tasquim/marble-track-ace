-- Add accessory price items used by the 3D quote configurator.
INSERT INTO public.quote_extras (code, name, unit, price) VALUES
  ('cuba_apoio', 'Cuba de apoio', 'un', 0),
  ('recorte_cooktop', 'Recorte para cooktop', 'un', 0)
ON CONFLICT (code) DO UPDATE
SET name = EXCLUDED.name,
    unit = EXCLUDED.unit;
