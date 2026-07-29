# ADR-008: sincronización privada single-user

Estado: aceptada e implementada localmente; verificación autenticada bloqueada por configuración.

## Decisión

Usar IndexedDB/Dexie como copia local y Supabase Auth + Postgres + Realtime como copia remota. El frontend sólo recibe la URL del proyecto y la clave pública. Una única identidad autorizada accede mediante sesión persistente. RLS filtra todas las filas por `owner_id`.

## Conflictos y borrado

Cada registro conserva UUID estable y marcas de creación/actualización. La última escritura válida prevalece. Las eliminaciones producen tombstones; dos movimientos distintos con igual importe conservan IDs diferentes. La carga Dexie inicial usa una clave de migración única por propietario y versión.

Los IDs locales se conservan dentro del payload. Para compatibilidad con tablas remotas creadas inicialmente como `uuid`, la clave remota se deriva de forma determinista desde `entityType:id`; no se identifica contenido por título, importe ni fecha.

## Consecuencias

El proyecto y RLS existen. Dexie v7 mantiene la cola, el cliente conserva sesión y sincroniza mediante push/pull, eventos de ciclo de vida y Realtime. Antes de usar datos reales debe deshabilitarse el registro público, aplicarse la migración de IDs de texto y verificarse el recorrido autenticado entre celular y computadora.
