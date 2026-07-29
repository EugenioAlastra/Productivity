# ADR-008: sincronización privada single-user

Estado: aceptada, implementación remota bloqueada por credenciales.

## Decisión

Usar IndexedDB/Dexie como copia local y Supabase Auth + Postgres + Realtime como copia remota. El frontend sólo recibe la URL del proyecto y la clave pública. Una única identidad autorizada accede mediante sesión persistente. RLS filtra todas las filas por `owner_id`.

## Conflictos y borrado

Cada registro conserva UUID estable y marcas de creación/actualización. La última escritura válida prevalece. Las eliminaciones producen tombstones; dos movimientos distintos con igual importe conservan IDs diferentes. La carga Dexie inicial usa una clave de migración única por propietario y versión.

## Consecuencias

Se necesita crear un proyecto externo, un usuario privado y ejecutar el SQL versionado. Hasta entonces sólo están implementados y probados los contratos locales; no existe sincronización bidireccional activa ni una prueba legítima entre celular y computadora.
