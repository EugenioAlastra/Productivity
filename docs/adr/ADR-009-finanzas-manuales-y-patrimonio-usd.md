# ADR-009: finanzas manuales y patrimonio USD

## Estado

Aceptado.

## Decisión

Productivity registra transacciones exclusivamente mediante formulario manual. Se eliminan la captura de audio, la transcripción, el parser financiero y sus pruebas. Finance calcula distribuciones mensuales por categoría desde movimientos de la moneda configurada.

El patrimonio USD usa dos entidades locales independientes: un saldo de ahorro y múltiples inversiones. Sus valores son manuales, no se convierten a ARS y no consultan cotizaciones ni servicios externos.

La distribución mensual se presenta por clasificación válida para cada tipo de movimiento: fijo, variable y eventual para ingresos; fijo, variable y gasto hormiga para gastos. Un movimiento histórico sin clasificación se visualiza como variable sin modificar el registro almacenado.

## Consecuencias

- No se solicitan permisos de micrófono ni se generan costos de APIs.
- Los gráficos se recalculan mediante consultas reactivas tras crear, editar o eliminar movimientos.
- Ahorros, capital, valor actual, ganancia o pérdida y patrimonio total se calculan en unidades menores.
- Dexie avanza a v8 con una migración aditiva.
- El resumen visible de patrimonio se limita a ahorro, valor actual de inversiones y total; el capital invertido permanece disponible al editar cada inversión.
