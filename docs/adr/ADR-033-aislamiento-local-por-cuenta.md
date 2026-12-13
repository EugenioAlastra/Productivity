# ADR-033: aislamiento local por cuenta autenticada

Estado: implementado y verificado localmente el 13/08/2026.

## Contexto

La copia IndexedDB usaba el nombre global `productivity-local`. Al cerrar una
sesión e iniciar otra en el mismo dispositivo, la segunda identidad podía ver
la copia de la primera y la migración inicial podía volver a subir esos
registros bajo el segundo `owner_id`.

## Decisión

- Cada usuario autenticado abre `productivity-local-<user.id>`.
- La sesión cerrada usa `productivity-signed-out` y nunca la base histórica.
- La interfaz se remonta al cambiar el alcance de almacenamiento y espera la
  hidratación remota antes de crear el perfil inicial.
- Una cola solo puede enviarse si carece de propietario o si su `ownerId`
  coincide con la sesión activa.
- El cambio de cuenta espera una sincronización en curso antes de cerrar la
  base anterior.

La base histórica `productivity-local` se conserva intacta como evidencia y
posible fuente de recuperación. No se asigna automáticamente a ninguna cuenta.

## Recuperación de datos ya mezclados

La corrección impide nuevas mezclas, pero no adivina la propiedad de filas que
ya se duplicaron en Supabase. La recuperación será una operación propuesta y
confirmada: exportar ambas cuentas, comparar IDs y contenido, clasificar los
registros exclusivos o duplicados y mostrar las eliminaciones o traslados
antes de aplicarlos. No se ejecutan borrados automáticos.

## Verificación

Typecheck, 65 pruebas unitarias, lint y build aprobados. La suite E2E obtuvo 34
casos aprobados, 4 omitidos y 4 fallos en pruebas preexistentes de migración,
historial de hábitos y layout móvil. La prueba autenticada entre dos cuentas
queda pendiente de una sesión de navegador disponible y de las credenciales de
ambas identidades.
