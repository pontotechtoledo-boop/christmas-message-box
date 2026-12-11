-- Correct the known reversed price fields for the Pacotão Educativo.
-- The exact price predicates make this safe to re-run and avoid touching other products.
UPDATE public.products
SET
  price = 39.90,
  promo_price = 8.90,
  name = 'Pacotão Educativo – 7 Materiais Digitais com 233 Páginas',
  updated_at = now()
WHERE slug ILIKE '%pacot%educativo%'
  AND price = 8.90
  AND promo_price = 39.90;
