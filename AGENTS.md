# Reglas estables del repositorio

- `MASTER_PROMPT_CODEX.md` gobierna el proceso; `docs/source/Especificacion_Funcional_Final_App_Productividad.md` gobierna el producto.
- Implementar primero el recorrido vertical del Checkpoint 1. No adelantar el backlog posterior.
- Toda automatización importante genera una propuesta; no muta datos sin confirmación.
- No versionar secretos ni datos personales reales. Usar fixtures anonimizados.
- Mantener español e inglés mediante claves de traducción.
- Toda regla de dominio nueva debe tener pruebas.
- Mantener actualizados `docs/IMPLEMENTATION_PLAN.md`, `docs/REQUIREMENTS_MATRIX.md` y ADR.
- Preferir cambios reversibles, arquitectura modular y adaptadores para servicios externos.
- Ejecutar lint, typecheck, test, e2e y build antes de declarar un checkpoint verificado.
- No usar comandos Git destructivos ni sobrescribir cambios ajenos.

