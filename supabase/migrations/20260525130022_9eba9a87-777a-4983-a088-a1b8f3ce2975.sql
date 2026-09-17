
-- ============ ENUMS ============
create type public.app_role as enum ('consumer', 'brand_owner', 'rider', 'admin');
create type public.availability_type as enum ('ready_to_ship', 'made_to_order');
create type public.order_status as enum ('pending_deposit', 'deposit_paid', 'in_production', 'ready_for_dispatch', 'out_for_delivery', 'delivered', 'cancelled');
create type public.item_delivery_status as enum ('awaiting_balance', 'balance_paid', 'with_rider', 'delivered');

-- ============ PROFILES ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "Profiles are viewable by owner" on public.profiles for select using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  );
  insert into public.user_roles (user_id, role) values (new.id, 'consumer');
  return new;
end;
$$;

-- ============ USER ROLES ============
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  brand_id uuid,
  created_at timestamptz not null default now(),
  unique (user_id, role, brand_id)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role);
$$;

create or replace function public.owns_brand(_user_id uuid, _brand_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = 'brand_owner' and brand_id = _brand_id
  );
$$;

create policy "Users can view own roles" on public.user_roles for select using (auth.uid() = user_id);
create policy "Admins manage roles" on public.user_roles for all using (public.has_role(auth.uid(), 'admin'));

-- Now create the trigger (after user_roles exists)
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============ BRANDS ============
create table public.brands (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  name text not null,
  slug text not null unique,
  logo_url text,
  cover_url text,
  description text,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.brands enable row level security;

create policy "Brands public read" on public.brands for select using (true);
create policy "Owner can update own brand" on public.brands for update
  using (auth.uid() = owner_id);
create policy "Authenticated users can create brand" on public.brands for insert
  with check (auth.uid() = owner_id);
create policy "Admins manage brands" on public.brands for all
  using (public.has_role(auth.uid(), 'admin'));

-- ============ CATEGORIES ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order int not null default 0
);
alter table public.categories enable row level security;
create policy "Categories public read" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all using (public.has_role(auth.uid(), 'admin'));

insert into public.categories (name, slug, sort_order) values
  ('Tops', 'tops', 1),
  ('Bottoms', 'bottoms', 2),
  ('Outerwear', 'outerwear', 3),
  ('Footwear', 'footwear', 4),
  ('Accessories', 'accessories', 5);

-- ============ PRODUCTS ============
create table public.products (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null,
  description text,
  price_cents int not null check (price_cents >= 0),
  currency text not null default 'USD',
  images text[] not null default '{}',
  sizes text[] not null default '{}',
  availability availability_type not null default 'ready_to_ship',
  lead_time_days int not null default 0 check (lead_time_days >= 0),
  deposit_percent int not null default 50 check (deposit_percent between 0 and 100),
  stock int,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, slug)
);
create index on public.products (brand_id);
create index on public.products (category_id);
alter table public.products enable row level security;

create policy "Products public read" on public.products for select using (is_published or public.owns_brand(auth.uid(), brand_id));
create policy "Brand owners insert own products" on public.products for insert
  with check (public.owns_brand(auth.uid(), brand_id));
create policy "Brand owners update own products" on public.products for update
  using (public.owns_brand(auth.uid(), brand_id));
create policy "Brand owners delete own products" on public.products for delete
  using (public.owns_brand(auth.uid(), brand_id));
create policy "Admins manage products" on public.products for all using (public.has_role(auth.uid(), 'admin'));

-- ============ ADDRESSES ============
create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null,
  email text,
  phone text,
  street text not null,
  city text not null,
  state text not null,
  country text not null,
  postal_code text,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.addresses enable row level security;
create policy "Users manage own addresses" on public.addresses for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ ORDERS ============
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  subtotal_cents int not null,
  shipping_cents int not null default 0,
  tax_cents int not null default 0,
  total_cents int not null,
  currency text not null default 'USD',
  status order_status not null default 'pending_deposit',
  shipping_address jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.orders (user_id);
alter table public.orders enable row level security;

create policy "Users view own orders" on public.orders for select using (auth.uid() = user_id);
create policy "Users create own orders" on public.orders for insert with check (auth.uid() = user_id);
create policy "Users update own orders" on public.orders for update using (auth.uid() = user_id);

-- ============ ORDER ITEMS ============
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  brand_id uuid not null references public.brands(id),
  -- snapshot fields
  product_name text not null,
  product_image text,
  brand_name text not null,
  size text,
  qty int not null check (qty > 0),
  unit_price_cents int not null,
  availability availability_type not null,
  lead_time_days int not null default 0,
  deposit_cents int not null default 0,
  balance_cents int not null default 0,
  deposit_paid_at timestamptz,
  balance_paid_at timestamptz,
  delivery_code text,
  delivery_status item_delivery_status not null default 'awaiting_balance',
  rider_id uuid references auth.users(id) on delete set null,
  delivered_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.order_items (order_id);
create index on public.order_items (brand_id);
create index on public.order_items (rider_id);
alter table public.order_items enable row level security;

create policy "Users view own order items" on public.order_items for select
  using (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "Brand owners view their order items" on public.order_items for select
  using (public.owns_brand(auth.uid(), brand_id));
create policy "Riders view assigned items" on public.order_items for select
  using (rider_id = auth.uid());
create policy "Users insert own order items" on public.order_items for insert
  with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

-- ============ STORAGE ============
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('brand-assets', 'brand-assets', true)
on conflict (id) do nothing;

create policy "Public read product images" on storage.objects for select using (bucket_id = 'product-images');
create policy "Authenticated upload product images" on storage.objects for insert
  with check (bucket_id = 'product-images' and auth.role() = 'authenticated');
create policy "Owners update product images" on storage.objects for update
  using (bucket_id = 'product-images' and owner = auth.uid());
create policy "Owners delete product images" on storage.objects for delete
  using (bucket_id = 'product-images' and owner = auth.uid());

create policy "Public read brand assets" on storage.objects for select using (bucket_id = 'brand-assets');
create policy "Authenticated upload brand assets" on storage.objects for insert
  with check (bucket_id = 'brand-assets' and auth.role() = 'authenticated');
create policy "Owners update brand assets" on storage.objects for update
  using (bucket_id = 'brand-assets' and owner = auth.uid());
