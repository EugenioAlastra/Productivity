# ADR-045 — Respaldo completo e importación con propuesta

## Estado

Aceptada — 14/12/2026.

## Decisión

- La exportación pasa a un formato versionado `{ app, version: 2, exportedAt,
  data }` con todas las tablas sincronizadas excepto el perfil.
- La importación acepta ese formato y el anterior (`goals`, `finances`,
  `progressSnapshots`), descarta filas sin `id` y claves desconocidas.
- Antes de escribir se muestra una propuesta con registros nuevos y
  reemplazados por tabla; sólo al confirmar se fusiona (`bulkPut` por id) y se
  ofrece deshacer, que borra lo agregado y restaura lo reemplazado.

## Consecuencias

- Cumple "toda automatización importante genera una propuesta".
- El perfil (idioma, tema, saldos iniciales) no se pisa al importar.
