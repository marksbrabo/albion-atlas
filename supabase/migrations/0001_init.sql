-- AlbionAtlas: schema inicial
-- profiles: 1:1 com auth.users, dados públicos do perfil (display name)
-- categories: lista fixa de categorias de marcadores (seed via INSERT)
-- markers: marcadores criados pelos usuários (privados ou públicos)

create extension if not exists "uuid-ossp";

-- ============================================================
-- profiles
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: anyone can read"
  on public.profiles for select using (true);

create policy "profiles: user updates own"
  on public.profiles for update using (auth.uid() = id);

create policy "profiles: user inserts own"
  on public.profiles for insert with check (auth.uid() = id);

-- Trigger: ao criar usuário no auth, cria profile com username derivado do email
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_username text;
  final_username text;
  attempt int := 0;
begin
  base_username := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-z0-9_]', '', 'g'));
  if length(base_username) < 3 then
    base_username := 'user' || substr(new.id::text, 1, 6);
  end if;
  final_username := base_username;
  while exists (select 1 from public.profiles where username = final_username) loop
    attempt := attempt + 1;
    final_username := base_username || attempt::text;
  end loop;
  insert into public.profiles (id, username) values (new.id, final_username);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- categories (lista fixa, seed)
-- ============================================================
create table public.categories (
  slug text primary key,
  label_pt text not null,
  label_en text not null,
  icon text not null,
  color text not null,
  group_name text not null,
  sort_order int not null default 0
);

alter table public.categories enable row level security;
create policy "categories: public read" on public.categories for select using (true);

insert into public.categories (slug, label_pt, label_en, icon, color, group_name, sort_order) values
  -- Recursos: madeira
  ('wood_t2', 'Madeira T2', 'Wood T2', 'tree', '#86efac', 'wood', 10),
  ('wood_t3', 'Madeira T3', 'Wood T3', 'tree', '#4ade80', 'wood', 11),
  ('wood_t4', 'Madeira T4', 'Wood T4', 'tree', '#22c55e', 'wood', 12),
  ('wood_t5', 'Madeira T5', 'Wood T5', 'tree', '#16a34a', 'wood', 13),
  ('wood_t6', 'Madeira T6', 'Wood T6', 'tree', '#15803d', 'wood', 14),
  ('wood_t7', 'Madeira T7', 'Wood T7', 'tree', '#166534', 'wood', 15),
  ('wood_t8', 'Madeira T8', 'Wood T8', 'tree', '#14532d', 'wood', 16),
  -- Recursos: minério
  ('ore_t2', 'Minério T2 (Cobre)', 'Ore T2 (Copper)', 'pickaxe', '#fdba74', 'ore', 20),
  ('ore_t3', 'Minério T3 (Estanho)', 'Ore T3 (Tin)', 'pickaxe', '#fb923c', 'ore', 21),
  ('ore_t4', 'Minério T4 (Ferro)', 'Ore T4 (Iron)', 'pickaxe', '#f97316', 'ore', 22),
  ('ore_t5', 'Minério T5 (Titânio)', 'Ore T5 (Titanium)', 'pickaxe', '#ea580c', 'ore', 23),
  ('ore_t6', 'Minério T6 (Runita)', 'Ore T6 (Runite)', 'pickaxe', '#c2410c', 'ore', 24),
  ('ore_t7', 'Minério T7 (Meteorito)', 'Ore T7 (Meteorite)', 'pickaxe', '#9a3412', 'ore', 25),
  ('ore_t8', 'Minério T8 (Adamantita)', 'Ore T8 (Adamantium)', 'pickaxe', '#7c2d12', 'ore', 26),
  -- Recursos: fibra
  ('fiber_t2', 'Fibra T2', 'Fiber T2', 'leaf', '#fde68a', 'fiber', 30),
  ('fiber_t3', 'Fibra T3', 'Fiber T3', 'leaf', '#fcd34d', 'fiber', 31),
  ('fiber_t4', 'Fibra T4', 'Fiber T4', 'leaf', '#fbbf24', 'fiber', 32),
  ('fiber_t5', 'Fibra T5', 'Fiber T5', 'leaf', '#f59e0b', 'fiber', 33),
  ('fiber_t6', 'Fibra T6', 'Fiber T6', 'leaf', '#d97706', 'fiber', 34),
  ('fiber_t7', 'Fibra T7', 'Fiber T7', 'leaf', '#b45309', 'fiber', 35),
  ('fiber_t8', 'Fibra T8', 'Fiber T8', 'leaf', '#92400e', 'fiber', 36),
  -- Recursos: pedra
  ('stone_t2', 'Pedra T2', 'Stone T2', 'mountain', '#d1d5db', 'stone', 40),
  ('stone_t3', 'Pedra T3', 'Stone T3', 'mountain', '#9ca3af', 'stone', 41),
  ('stone_t4', 'Pedra T4', 'Stone T4', 'mountain', '#6b7280', 'stone', 42),
  ('stone_t5', 'Pedra T5', 'Stone T5', 'mountain', '#4b5563', 'stone', 43),
  ('stone_t6', 'Pedra T6', 'Stone T6', 'mountain', '#374151', 'stone', 44),
  ('stone_t7', 'Pedra T7', 'Stone T7', 'mountain', '#1f2937', 'stone', 45),
  ('stone_t8', 'Pedra T8', 'Stone T8', 'mountain', '#111827', 'stone', 46),
  -- Recursos: couro/animais
  ('hide_t2', 'Couro T2', 'Hide T2', 'paw', '#fecaca', 'hide', 50),
  ('hide_t3', 'Couro T3', 'Hide T3', 'paw', '#fca5a5', 'hide', 51),
  ('hide_t4', 'Couro T4', 'Hide T4', 'paw', '#f87171', 'hide', 52),
  ('hide_t5', 'Couro T5', 'Hide T5', 'paw', '#ef4444', 'hide', 53),
  ('hide_t6', 'Couro T6', 'Hide T6', 'paw', '#dc2626', 'hide', 54),
  ('hide_t7', 'Couro T7', 'Hide T7', 'paw', '#b91c1c', 'hide', 55),
  ('hide_t8', 'Couro T8', 'Hide T8', 'paw', '#991b1b', 'hide', 56),
  -- Outros
  ('mob_fame', 'Mobs de Fama', 'Fame Mobs', 'skull', '#a78bfa', 'other', 60),
  ('dungeon', 'Dungeon', 'Dungeon', 'door', '#8b5cf6', 'other', 61),
  ('boss', 'Boss / World Boss', 'Boss', 'crown', '#7c3aed', 'other', 62),
  ('chest', 'Baú / Tesouro', 'Chest / Treasure', 'gem', '#f472b6', 'other', 63),
  ('fishing', 'Pescaria', 'Fishing', 'fish', '#60a5fa', 'other', 64),
  ('farm', 'Boa farmada', 'Good Farming', 'star', '#facc15', 'other', 65),
  ('caution', 'Cuidado / PvP', 'Caution / PvP', 'alert', '#ef4444', 'other', 66),
  ('note', 'Anotação', 'Note', 'info', '#94a3b8', 'other', 67);

-- ============================================================
-- markers
-- ============================================================
create table public.markers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  cluster_id text not null,
  category_slug text not null references public.categories(slug),
  title text not null check (length(title) between 1 and 80),
  description text check (length(description) <= 500),
  -- coordenada relativa dentro do cluster (0..1, 0..1) para futura precisão
  rel_x real not null default 0.5 check (rel_x >= 0 and rel_x <= 1),
  rel_y real not null default 0.5 check (rel_y >= 0 and rel_y <= 1),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index markers_user_id_idx on public.markers(user_id);
create index markers_cluster_id_idx on public.markers(cluster_id);
create index markers_public_idx on public.markers(is_public) where is_public = true;
create index markers_category_idx on public.markers(category_slug);

alter table public.markers enable row level security;

-- SELECT: ver os próprios + todos os públicos
create policy "markers: read own or public"
  on public.markers for select
  using (auth.uid() = user_id or is_public = true);

-- INSERT: só pode criar como ele mesmo
create policy "markers: insert own"
  on public.markers for insert
  with check (auth.uid() = user_id);

-- UPDATE: só os próprios
create policy "markers: update own"
  on public.markers for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- DELETE: só os próprios
create policy "markers: delete own"
  on public.markers for delete
  using (auth.uid() = user_id);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger markers_set_updated_at
  before update on public.markers
  for each row execute function public.set_updated_at();
