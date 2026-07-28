# ADR-001: stack y arquitectura multiplataforma

## Estado

Aceptada provisionalmente.

## Alternativas

1. React/TypeScript/Vite + PWA + Capacitor.
2. Flutter para web y móvil.
3. React Native/Expo con web.
4. Aplicaciones separadas.

## Decisión

React/TypeScript/Vite, PWA y Capacitor para Android. IndexedDB mediante Dexie para el modo local. Vitest, Testing Library y Playwright para pruebas.

## Motivos

- mejor ajuste a PWA de iPhone y escritorio;
- alta reutilización de interfaz y dominio;
- desarrollo local sin servicios pagos;
- Capacitor permite una capa Android pequeña;
- ecosistema maduro de calendario, accesibilidad y pruebas.

## Riesgos

- el widget requiere Kotlin nativo;
- algunas capacidades PWA de iPhone son limitadas;
- sincronización remota futura exige backend.

## Salida

El dominio y los casos de uso no dependerán del framework. Los adaptadores permiten migrar persistencia, backend o capa móvil.

