-- Ejecutar una vez si supabase.sql se aplicó antes de que los IDs fueran text.
-- Es aditivo y conserva IDs/filas existentes.
alter table public.productivity_records
  alter column id type text using id::text;
