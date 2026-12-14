# Arquitectura

## Decisión inicial

Aplicación modular React + TypeScript construida con Vite. La misma interfaz funciona como PWA en iPhone, escritorio y web móvil. Capacitor agregará el contenedor Android y una capa Kotlin pequeña para el widget `Hoy` en un checkpoint nativo.

## Capas

1. `domain`: entidades, reglas y cálculos sin navegador ni red.
2. `application`: casos de uso y confirmaciones.
3. `ui`: rutas, componentes, temas e internacionalización.
4. `infrastructure/local`: IndexedDB, cola offline y migraciones.
5. `integrations`: contratos de autenticación, voz financiera, notificaciones y analítica.
6. `native/android`: contenedor y widget, sin duplicar dominio.

## Persistencia y offline

IndexedDB es la fuente local durante la primera prueba. Cada registro tiene UUID, propietario, versión, `createdAt`, `updatedAt` y estado de sincronización. Las mutaciones se registran en una cola. Un backend futuro implementará el mismo repositorio mediante un adaptador; los conflictos no destruyen datos locales y requieren confirmación si no son resolubles.

## Confirmación humana

Interpretar, sugerir y aplicar son casos de uso distintos. Un resultado importado o una reprogramación crea una propuesta persistida. Solo una confirmación válida ejecuta la mutación final.

## Estrategia de salida

El dominio no depende de React, Dexie, Capacitor ni proveedores. Persistencia y voz pueden sustituirse sin reescribir las reglas centrales. Las tablas retiradas permanecen aisladas en persistencia.

## Organización del frontend (13/12/2026, ADR-040)

| Carpeta | Contenido |
|---|---|
| `src/App.tsx` | Raíz: sesión, perfil y onboarding |
| `src/app/` | `Workspace` (navegación y diálogos), constantes y utilidades compartidas (`shared.ts`), formato (`format.ts`) |
| `src/pages/` | Una página por pestaña (`Today`, `Goals`, `Habits`, `Finance`, `Progress`, `Settings`), más `Login` y `Onboarding` |
| `src/components/` | UI reutilizable (`ui.tsx`), gráficos (`charts.tsx`) y diálogos (`planningDialogs.tsx`, `financeDialogs.tsx`) |
| `src/i18n/copy.ts` | Textos ES/EN y `tx` |
| `src/*.ts` | Dominio, persistencia y sincronización sin UI |

Today se carga con el bundle inicial; el resto de páginas se cargan bajo demanda
(`React.lazy`). Las librerías se agrupan en chunks estables (`vendor-react`,
`vendor-supabase`, `vendor-dexie`). El service worker precachea todos los
chunks, por lo que la navegación sigue funcionando sin conexión.

## Incorporaciones R18 (14/12/2026)

| Módulo | Responsabilidad |
|---|---|
| `src/nextActions.ts` | Sugerencias de "Lo próximo" (puro) |
| `src/weeklySummary.ts` | Resumen de los últimos siete días contra los anteriores (puro) |
| `src/budgets.ts`, `src/financeReports.ts` | Presupuestos y reportes derivados (puros) |
| `src/reportPdf.ts` | Dibujo del PDF con jsPDF, cargado sólo al exportar |
| `src/backup.ts` | Formato de respaldo, lectura y propuesta de importación (puro) |
| `src/movementMemory.ts` | Descripciones frecuentes y última elección de movimientos |
| `src/app/undo.ts`, `src/components/toast.ts`, `ToastHost.tsx` | Avisos y deshacer |
| `src/app/theme.ts` | Tema, paleta y preferencia de movimiento en `<html>` |
| `api/_notifications.ts`, `api/cron/notifications.ts` | Despachador de notificaciones (ADR-043) |

Los diálogos se montan en un portal en `<body>`. `jspdf` queda fuera del chunk
`vendor` para que sólo se descargue al exportar.
