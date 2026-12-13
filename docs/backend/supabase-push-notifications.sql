-- Web Push privado para recordatorios de objetivos. Ejecutar una vez en Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  locale text not null default 'es' check (locale in ('es', 'en')),
  timezone text not null default 'America/Argentina/Buenos_Aires',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_success_at timestamptz,
  last_failure_at timestamptz,
  unique (owner_id, endpoint)
);

create table if not exists public.goal_reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  goal_id text not null,
  end_date date not null,
  days_remaining integer not null check (days_remaining in (0, 3, 7)),
  created_at timestamptz not null default now(),
  unique (subscription_id, goal_id, end_date, days_remaining)
);

alter table public.push_subscriptions enable row level security;
alter table public.goal_reminder_deliveries enable row level security;

drop policy if exists "owner reads own push subscriptions" on public.push_subscriptions;
drop policy if exists "owner inserts own push subscriptions" on public.push_subscriptions;
drop policy if exists "owner updates own push subscriptions" on public.push_subscriptions;
drop policy if exists "owner deletes own push subscriptions" on public.push_subscriptions;

create policy "owner reads own push subscriptions" on public.push_subscriptions
  for select using (auth.uid() = owner_id);
create policy "owner inserts own push subscriptions" on public.push_subscriptions
  for insert with check (auth.uid() = owner_id);
create policy "owner updates own push subscriptions" on public.push_subscriptions
  for update using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy "owner deletes own push subscriptions" on public.push_subscriptions
  for delete using (auth.uid() = owner_id);

-- Las entregas sólo son accesibles desde el backend con SUPABASE_SECRET_KEY.
revoke all on public.goal_reminder_deliveries from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
