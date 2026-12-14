# ADR-040 — Módulos de frontend y carga diferida

## Estado

Aceptada — 13/12/2026.

## Contexto

`src/App.tsx` concentraba unas 5.450 líneas: todas las páginas, diálogos,
gráficos, textos y utilidades. Cada cambio era difícil de revisar y el bundle
se publicaba como un único archivo de 675 kB (Vite advertía sobre su tamaño).

## Decisión

- Separar el archivo por responsabilidad (ver `docs/ARCHITECTURE.md`) sin
  cambiar comportamiento. La división se hizo de forma mecánica por
  declaración de nivel superior; typecheck, lint, 95 pruebas unitarias y la
  suite E2E validan la equivalencia.
- Cargar bajo demanda las páginas distintas de Today y separar las librerías
  en chunks de proveedor estables.

## Consecuencias

- El código propio inicial baja a ~86 kB; ningún chunk supera el umbral de Vite.
- Las pruebas E2E que medían una página recién abierta ahora esperan a que su
  contenido esté visible antes de medir.
