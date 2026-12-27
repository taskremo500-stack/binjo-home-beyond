-- BINJO product availability status
-- Run once in the Supabase SQL Editor for the BINJO project.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS stock_status text NOT NULL DEFAULT 'in_stock';

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_stock_status_check;

ALTER TABLE public.products
  ADD CONSTRAINT products_stock_status_check
  CHECK (stock_status IN ('in_stock', 'sold_out'));

COMMENT ON COLUMN public.products.stock_status IS 'Public availability label managed by the BINJO administrator.';


-- BINJO product colour options
-- Run once in the BINJO Supabase SQL Editor.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS available_colours text NOT NULL DEFAULT '';

COMMENT ON COLUMN public.products.available_colours IS 'Comma-separated available product colours managed by the BINJO administrator.';


-- BINJO product print design photos
-- Run once in the BINJO Supabase SQL Editor.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS print_designs jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.products.print_designs IS 'Array of customer-selectable print designs with name and image_url.';


-- BINJO product colour photos
-- Run once in the BINJO Supabase SQL Editor.
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS colour_variants jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.products.colour_variants IS 'Array of named product colour photos: [{name, image_url}].';
