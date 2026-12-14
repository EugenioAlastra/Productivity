# Riesgos y bloqueos

| Riesgo | Tratamiento provisional |
|---|---|
| IA/OCR/voz puede generar costo | Adaptadores locales y feature flags |
| Cronogramas ambiguos | Filas y grillas tabulares locales, edición y confirmación; diseños complejos siguen marcados como experimentales |
| Usuarios de 16–17 años | No habilitar prueba real sin revisión legal |
| OAuth y calendarios externos | Contratos falsos hasta recibir credenciales |
| PWA iPhone limitada | Degradación documentada; sin prometer widget |
| Widget Android requiere toolchain nativo | Checkpoint separado con datos no sensibles |
| Fórmula de gamificación no validada | Configurable, determinista y marcada provisional |
| Offline y conflictos | Cola local; nunca borrar cambios silenciosamente |
| Registro público Supabase habilitado | Deshabilitar `Allow new users to sign up` antes de usar datos reales |
| Auditoría npm | 13/12/2026: producción sin vulnerabilidades. Se retiró React Router (no se usaba) y `@vercel/node` (sólo aportaba tipos, reemplazados por `api/_http.ts`). Quedan 4 moderadas sólo de compilación dentro de `workbox-build` (glob/minimatch) sin corrección publicada; no se ejecutan en el navegador ni en las funciones |
| Alcance muy grande | Recorrido vertical antes de ampliar módulos |

## Bloqueos actuales

La sincronización autenticada queda bloqueada hasta deshabilitar el registro público, ejecutar `docs/backend/supabase-v2-text-ids.sql` y probar con el único usuario autorizado. Firma y publicación HTTPS permanecen pendientes.
