-- v4: notificaciones configurables (recordatorio de hábitos, resumen matinal y
-- recordatorios de objetivos a la hora elegida). Aditiva e idempotente.
-- Requiere supabase-push-notifications.sql. Ejecutar una vez en Supabase SQL Editor
-- DESPUÉS de desplegar /api/cron/notifications.

create extension if not exists pgcrypto;
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Una entrega diaria por suscripción y tipo: el despachador es idempotente.
create table if not exists public.notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  kind text not null check (kind in ('habits', 'morning')),
  local_date date not null,
  created_at timestamptz not null default now(),
  unique (subscription_id, kind, local_date)
);
alter table public.notification_deliveries enable row level security;
revoke all on public.notification_deliveries from anon, authenticated;

-- Hash del token con el que pg_cron llama al despachador. El token en claro
-- sólo vive en Supabase Vault; nadie lo copia ni se versiona.
create table if not exists public.notification_dispatch_tokens (
  token_hash text primary key,
  created_at timestamptz not null default now()
);
alter table public.notification_dispatch_tokens enable row level security;
revoke all on public.notification_dispatch_tokens from anon, authenticated;

do $$
declare
  token text;
begin
  if not exists (select 1 from vault.secrets where name = 'notification_dispatch_token') then
    token := encode(extensions.gen_random_bytes(32), 'hex');
    perform vault.create_secret(token, 'notification_dispatch_token', 'Token del despachador de notificaciones');
    insert into public.notification_dispatch_tokens (token_hash)
    values (encode(extensions.digest(token, 'sha256'), 'hex'));
  end if;
end $$;

-- Cada 15 minutos. Cambiar la URL si la app se publica en otro dominio.
select cron.unschedule('productivity-notifications')
where exists (select 1 from cron.job where jobname = 'productivity-notifications');
select cron.schedule(
  'productivity-notifications',
  '*/15 * * * *',
  $job$
  select net.http_post(
    url := 'https://productivity-rust.vercel.app/api/cron/notifications',
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-dispatch-token', (select decrypted_secret from vault.decrypted_secrets where name = 'notification_dispatch_token')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 25000
  );
  $job$
);
