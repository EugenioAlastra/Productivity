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
| Alcance muy grande | Recorrido vertical antes de ampliar módulos |

## Bloqueos actuales

Ninguno para el modo local, las pruebas E2E o el Checkpoint 1. La validación contra una cuenta real de Google requiere OAuth autorizado. Firma y publicación permanecen bloqueadas hasta solicitud justificada.
