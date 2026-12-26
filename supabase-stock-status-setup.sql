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
