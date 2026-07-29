-- Ejecutar en un proyecto Supabase privado. No contiene credenciales.
create table if not exists public.productivity_records (
  owner_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null,
  id text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  primary key (owner_id, entity_type, id)
);

-- Compatibilidad con instalaciones que crearon inicialmente `id` como uuid.
alter table public.productivity_records
  alter column id type text using id::text;

create table if not exists public.productivity_migrations (
  owner_id uuid not null references auth.users(id) on delete cascade,
  migration_key text not null,
  completed_at timestamptz not null default now(),
  primary key (owner_id, migration_key)
);

alter table public.productivity_records enable row level security;
alter table public.productivity_migrations enable row level security;

create policy "owner reads own records" on public.productivity_records
  for select using (auth.uid() = owner_id);
create policy "owner inserts own records" on public.productivity_records
  for insert with check (auth.uid() = owner_id);
create policy "owner updates own records" on public.productivity_records
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owner reads own migrations" on public.productivity_migrations
  for select using (auth.uid() = owner_id);
create policy "owner inserts own migrations" on public.productivity_migrations
  for insert with check (auth.uid() = owner_id);

alter publication supabase_realtime add table public.productivity_records;
