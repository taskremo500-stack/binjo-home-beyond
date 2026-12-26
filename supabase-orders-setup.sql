-- BINJO Home & Beyond: secure website order management
-- Run this once in the BINJO Supabase project's SQL Editor.
create table if not exists public.orders (
  id uuid primary key,
  customer_name text not null check (char_length(trim(customer_name)) between 2 and 120),
  customer_phone text not null check (char_length(trim(customer_phone)) between 5 and 30),
  delivery_location text not null check (char_length(trim(delivery_location)) between 2 and 300),
  notes text check (notes is null or char_length(notes) <= 1000),
  items jsonb not null check (case when jsonb_typeof(items) = 'array' then jsonb_array_length(items) between 1 and 50 else false end),
  item_count integer not null check (item_count between 1 and 200),
  status text not null default 'new' check (status in ('new','confirmed','preparing','dispatched','completed','cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
drop trigger if exists set_orders_updated_at on public.orders;
create trigger set_orders_updated_at before update on public.orders for each row execute function public.set_updated_at();
alter table public.orders enable row level security;
drop policy if exists "Anyone can submit an order" on public.orders;
create policy "Anyone can submit an order" on public.orders for insert to anon, authenticated with check (true);
drop policy if exists "Admins can view orders" on public.orders;
create policy "Admins can view orders" on public.orders for select to authenticated using (public.is_binjo_admin());
drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders" on public.orders for update to authenticated using (public.is_binjo_admin()) with check (public.is_binjo_admin());
drop policy if exists "Admins can delete orders" on public.orders;
create policy "Admins can delete orders" on public.orders for delete to authenticated using (public.is_binjo_admin());
grant usage on schema public to anon, authenticated;
grant insert on public.orders to anon, authenticated;
grant select, update, delete on public.orders to authenticated;
