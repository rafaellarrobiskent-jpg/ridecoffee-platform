-- Non-destructive update to support both Drinks and Food default & custom categories
ALTER TABLE public.product_categories
  ADD COLUMN IF NOT EXISTS menu_group text NOT NULL DEFAULT 'drinks'
  CHECK (menu_group IN ('drinks', 'food'));

UPDATE public.product_categories
SET menu_group = 'drinks'
WHERE is_system = true
  AND slug IN ('hot-coffee', 'iced-coffee', 'matcha', 'non-coffee', 'frappe');

INSERT INTO public.product_categories (business_id, name, slug, sort_order, is_system, menu_group)
VALUES
  (NULL, 'Pastries & Bakery', 'pastries-and-bakery', 6, true, 'food'),
  (NULL, 'Sandwiches', 'sandwiches', 7, true, 'food'),
  (NULL, 'Snacks', 'snacks', 8, true, 'food'),
  (NULL, 'Cakes & Desserts', 'cakes-and-desserts', 9, true, 'food')
ON CONFLICT (slug) WHERE (business_id IS NULL)
DO UPDATE SET
  name = EXCLUDED.name,
  sort_order = EXCLUDED.sort_order,
  menu_group = EXCLUDED.menu_group;
