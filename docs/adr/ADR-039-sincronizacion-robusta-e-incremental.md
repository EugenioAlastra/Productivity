# ADR-039 — Sincronización robusta e incremental

## Estado

Aceptada — 13/12/2026.

## Contexto

La revisión del motor de sincronización (`src/supabase.ts`) encontró riesgos de
pérdida de datos y de rendimiento:

- `pushPending` marcaba como sincronizada la copia leída antes de subirla. Una
  edición hecha durante la subida quedaba marcada como enviada sin haberlo sido
  y nunca llegaba a los otros dispositivos.
- Un indicador global suspendía la cola mientras se aplicaba una descarga: las
  ediciones del usuario hechas en ese intervalo no se encolaban.
- Cada sincronización descargaba todos los registros (cada 30 s y en cada
  evento Realtime), los procesaba uno por uno y quedaba truncada por el límite
  de filas de PostgREST (habitualmente 1000).
- Un dispositivo con el reloj atrasado no podía actualizar registros ya
  sincronizados en los demás, porque toda descarga se comparaba por reloj local.
- Sin Supabase configurado la app abría la base histórica `productivity-local`,
  contra lo decidido en ADR-033, y mostraba un error permanente.

## Decisión

- El motor vive en `src/syncEngine.ts` y depende de un adaptador `RemoteStore`;
  Supabase es una implementación más. Esto permite probarlo sin red.
- Tras subir, sólo se marcan como sincronizados los registros cuya versión
  (fecha, borrado y contenido) no cambió durante la subida. La subida se hace
  en lotes de 500.
- Las escrituras que provienen del servidor se aplican en una única transacción
  etiquetada; sólo los hooks de esa transacción se omiten. Las claves editadas
  cuya entrada de cola todavía no se escribió se consideran pendientes y nunca
  se sobrescriben ni se eliminan como "no rastreadas".
- Regla de conflicto: si la copia local no tiene cambios pendientes, el servidor
  es la fuente de verdad sin comparar relojes. Sólo ante un conflicto real
  (cambio local pendiente) se aplica last-write-wins, con borrado ganando empates.
- Descarga paginada e incremental mediante `server_updated_at`, asignada por el
  servidor (`docs/backend/supabase-v3-server-cursor.sql`). Se relee una ventana
  de 2 minutos antes del cursor porque las confirmaciones pueden llegar
  desordenadas; reaplicar es idempotente. Sin la columna, la app vuelve
  automáticamente a una lectura completa paginada.
- El cursor se guarda por cuenta en la tabla local `syncMeta` (Dexie v9).
- Realtime filtra por `owner_id`.
- Sin Supabase configurado se usa `productivity-signed-out`, sin indicador ni
  error de sincronización.

## Consecuencias

- La migración SQL es aditiva y reversible; hasta ejecutarla, la app funciona
  igual que antes pero sin truncamiento.
- Last-write-wins sigue usando relojes de dispositivo, pero sólo para conflictos
  reales de edición simultánea del mismo registro.
- Pruebas: `src/syncEngine.test.ts` (IndexedDB en memoria y servidor simulado).
