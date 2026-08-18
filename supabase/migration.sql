-- ============================================================
-- POLLOS JOEL — migración inicial (Supabase / PostgreSQL)
-- Ejecutar en el SQL Editor de Supabase.
-- ============================================================

create extension if not exists "pgcrypto";

-- ---------- enums ----------
do $$ begin
  create type service_type_enum     as enum ('mesa', 'pickup', 'delivery');
exception when duplicate_object then null; end $$;
do $$ begin
  create type payment_timing_enum   as enum ('prepaid', 'postpaid');
exception when duplicate_object then null; end $$;
do $$ begin
  create type payment_method_enum   as enum ('qr', 'cash', 'card');
exception when duplicate_object then null; end $$;
do $$ begin
  create type payment_status_enum   as enum ('unpaid', 'verifying', 'paid');
exception when duplicate_object then null; end $$;
do $$ begin
  create type kitchen_status_enum   as enum ('pending', 'preparing', 'ready', 'delivered', 'cancelled');
exception when duplicate_object then null; end $$;

-- ---------- categories ----------
create table if not exists public.categories (
  id            text primary key,
  name          text not null,
  description   text,
  display_order int  not null default 0,
  icon          text
);

-- ---------- products ----------
create table if not exists public.products (
  id                        text primary key,
  category_id               text not null references public.categories(id),
  name                      text not null,
  description               text,
  price                     numeric(10,2) not null default 0 check (price >= 0),
  is_available              boolean not null default true,
  image_url                 text,
  available_monday          boolean not null default true,
  available_tuesday         boolean not null default true,
  available_wednesday       boolean not null default true,
  available_thursday        boolean not null default true,
  available_friday          boolean not null default true,
  available_saturday        boolean not null default true,
  available_sunday          boolean not null default true,
  requires_chicken_purchase boolean not null default false,
  is_special                boolean not null default false,
  includes                  text
);

create index if not exists idx_products_category on public.products(category_id);

-- ---------- orders ----------
create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    serial unique not null,
  service_type    service_type_enum not null,
  table_number    int,
  customer_name   text,
  turn_number     int,
  customer_phone  text,
  customer_address text,
  payment_timing  payment_timing_enum not null default 'prepaid',
  payment_method  payment_method_enum not null default 'qr',
  payment_status  payment_status_enum not null default 'unpaid',
  kitchen_status  kitchen_status_enum not null default 'pending',
  total_amount    numeric(10,2) not null default 0,
  notes           text,
  created_at      timestamptz not null default now()
);

create index if not exists idx_orders_status on public.orders(payment_status);
create index if not exists idx_orders_kitchen on public.orders(kitchen_status);

-- ---------- order_items ----------
create table if not exists public.order_items (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id),
  quantity   int  not null check (quantity > 0),
  unit_price numeric(10,2) not null default 0
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- ============================================================
-- Row Level Security
-- Cliente anónimo: lee catálogo, crea pedidos y sus items.
-- Gestión (precios, fotos, estados) vía service_role / admin.
-- ============================================================
alter table public.categories   enable row level security;
alter table public.products     enable row level security;
alter table public.orders       enable row level security;
alter table public.order_items  enable row level security;

drop policy if exists "categories_read_all"  on public.categories;
create policy "categories_read_all" on public.categories
  for select using (true);

drop policy if exists "products_read_all" on public.products;
create policy "products_read_all" on public.products
  for select using (true);

drop policy if exists "orders_insert_anon" on public.orders;
create policy "orders_insert_anon" on public.orders
  for insert with check (true);

drop policy if exists "orders_read_anon" on public.orders;
create policy "orders_read_anon" on public.orders
  for select using (true);

drop policy if exists "order_items_insert_anon" on public.order_items;
create policy "order_items_insert_anon" on public.order_items
  for insert with check (true);

drop policy if exists "order_items_read_anon" on public.order_items;
create policy "order_items_read_anon" on public.order_items
  for select using (true);

-- ============================================================
-- Storage: bucket para fotos de productos
-- ============================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read" on storage.objects
  for select using (bucket_id = 'product-images');

-- Subida: permitir a usuarios autenticados (admin logueado).
drop policy if exists "product_images_admin_upload" on storage.objects;
create policy "product_images_admin_upload" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images');

-- ============================================================
-- Seed del catálogo inicial
-- ============================================================
insert into public.categories (id, name, description, display_order, icon) values
  ('c-broaster',  'Pollos a la Broaster',   'Crocantes, jugosos y fritos al momento en nuestra broastera de fierro.', 1, 'flame'),
  ('c-spiedo',    'Pollos al Spiedo',       'Giran lento frente al fuego hasta quedar dorados y llenos de sabor.',    2, 'drumstick'),
  ('c-especiales','Especiales de la Casa',  'Solo algunos días de la semana. Cuando los ves, no los dejes pasar.',    3, 'crown'),
  ('c-extras',    'Porciones Extras',       'Más arroz, más papa, más plátano. Acompañan a tu pollo.',                4, 'serving'),
  ('c-bebidas',   'Bebidas',                'Bien frías, para bajar el crocante.',                                    5, 'cup')
on conflict (id) do nothing;

insert into public.products
  (id, category_id, name, description, price, image_url,
   available_monday, available_tuesday, available_wednesday, available_thursday,
   available_friday, available_saturday, available_sunday,
   requires_chicken_purchase, is_special, includes)
values
  ('p-bro-14', 'c-broaster', '1/4 Pollo Broaster', 'Pieza crocante recién salida de la broastera.', 35, null, true,true,true,true,true,true,true, false, false, 'Incluye arroz, papa y plátano.'),
  ('p-bro-12', 'c-broaster', '1/2 Pollo Broaster', 'La mitad exacta para un hambre seria.', 65, null, true,true,true,true,true,true,true, false, false, 'Incluye arroz, papa y plátano.'),
  ('p-bro-ent','c-broaster', 'Pollo Entero Broaster', 'El pollo completo para compartir en familia.', 120, null, true,true,true,true,true,true,true, false, false, 'Incluye arroz, papa, plátano y ensalada fresca.'),
  ('p-bro-alitas','c-broaster', 'Alitas Broaster x6', 'Seis alitas doradas con nuestras salsas.', 42, null, true,true,true,true,true,true,true, false, false, 'Incluye papas fritas y dos salsas.'),
  ('p-spi-14', 'c-spiedo', '1/4 Pollo al Spiedo', 'Dorado frente al fuego, con ese ahumado del spiedo.', 30, null, true,true,true,true,true,true,true, false, false, 'Incluye arroz, papa y plátano.'),
  ('p-spi-12', 'c-spiedo', '1/2 Pollo al Spiedo', 'Media vuelta al fuego: piel brillante.', 58, null, true,true,true,true,true,true,true, false, false, 'Incluye arroz, papa y plátano.'),
  ('p-spi-ent','c-spiedo', 'Pollo Entero al Spiedo', 'El clásico de la casa, entero y girando.', 110, null, true,true,true,true,true,true,true, false, false, 'Incluye arroz, papa, plátano y ensalada fresca.'),
  -- Pato: SOLO domingos
  ('p-pato', 'c-especiales', 'Pato al Spiedo', 'Piel lacada y crocante. Solo los domingos, hasta agotar.', 150, null, false,false,false,false,false,false,true, false, false, 'Incluye arroz, papa y ensalada. Entero para 3-4 personas.'),
  -- Lechón: SOLO jueves, especial de la casa
  ('p-lechon', 'c-especiales', 'Lechón al Horno', 'Cuerito crocante horneado desde la madrugada. Solo jueves.', 85, null, false,false,false,true,false,false,false, false, true, 'Incluye papa, choclo y llajua de la casa.'),
  -- Extras: requieren pollo broaster o al spiedo en el pedido
  ('p-arroz', 'c-extras', 'Arroz Extra', 'Porción generosa de arroz graneado.', 8, null, true,true,true,true,true,true,true, true, false, 'Porción individual extra.'),
  ('p-papa', 'c-extras', 'Papa Extra', 'Papas doradas con sal de la casa.', 10, null, true,true,true,true,true,true,true, true, false, 'Porción individual extra.'),
  ('p-platano', 'c-extras', 'Plátano Extra', 'Plátano frito caramelizado.', 8, null, true,true,true,true,true,true,true, true, false, 'Porción individual extra.'),
  ('p-refresco', 'c-bebidas', 'Refresco 1.5L', 'Bien helado, directo de la conservadora.', 15, null, true,true,true,true,true,true,true, false, false, 'Botella de 1.5 litros.'),
  ('p-limonada', 'c-bebidas', 'Limonada de la Casa 1L', 'Exprimida al momento, con hierbabuena.', 12, null, true,true,true,true,true,true,true, false, false, 'Jarra de 1 litro.')
on conflict (id) do nothing;

-- ============================================================
-- COMPATIBILIDAD: si ya corriste la versión anterior de esta
-- migration, estas líneas agregan lo nuevo sin romper nada.
-- (en instalaciones nuevas no hacen nada porque ya existe)
-- ============================================================
do $$ begin
  alter type payment_status_enum add value if not exists 'verifying';
exception when others then null; end $$;
do $$ begin
  alter type kitchen_status_enum add value if not exists 'cancelled';
exception when others then null; end $$;

alter table public.orders add column if not exists customer_name text;
alter table public.orders add column if not exists turn_number   int;
