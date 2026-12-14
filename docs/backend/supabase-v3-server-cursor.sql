-- Ejecutar una vez en el proyecto Supabase. Es aditivo y reversible:
-- agrega una marca de tiempo asignada por el servidor para que cada
-- dispositivo descargue solo los cambios nuevos, sin depender de su reloj.
-- Si no se ejecuta, la app sigue funcionando con una descarga completa paginada.

alter table public.productivity_records
  add column if not exists server_updated_at timestamptz not null default clock_timestamp();

create or replace function public.productivity_records_touch_server_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.server_updated_at := clock_timestamp();
  return new;
end;
$$;

drop trigger if exists productivity_records_server_updated_at on public.productivity_records;
create trigger productivity_records_server_updated_at
  before insert or update on public.productivity_records
  for each row execute function public.productivity_records_touch_server_updated_at();

create index if not exists productivity_records_owner_server_updated_at_idx
  on public.productivity_records (owner_id, server_updated_at);

-- Reversión:
-- drop trigger if exists productivity_records_server_updated_at on public.productivity_records;
-- drop function if exists public.productivity_records_touch_server_updated_at();
-- drop index if exists public.productivity_records_owner_server_updated_at_idx;
-- alter table public.productivity_records drop column if exists server_updated_at;
