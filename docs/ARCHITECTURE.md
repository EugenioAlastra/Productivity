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
