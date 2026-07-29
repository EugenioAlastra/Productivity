# ADR-009: finanzas manuales y patrimonio USD

## Estado

Aceptado.

## Decisión

Productivity registra transacciones exclusivamente mediante formulario manual. Se eliminan la captura de audio, la transcripción, el parser financiero y sus pruebas. Finance calcula distribuciones mensuales por categoría desde movimientos de la moneda configurada.

El patrimonio USD usa dos entidades locales independientes: un saldo de ahorro y múltiples inversiones. Sus valores son manuales, no se convierten a ARS y no consultan cotizaciones ni servicios externos.

## Consecuencias

- No se solicitan permisos de micrófono ni se generan costos de APIs.
- Los gráficos se recalculan mediante consultas reactivas tras crear, editar o eliminar movimientos.
- Ahorros, capital, valor actual, ganancia o pérdida y patrimonio total se calculan en unidades menores.
- Dexie avanza a v8 con una migración aditiva.
