# ADR-019 — Cuentas de dinero en Finance

## Estado

Aceptada — 02/08/2026.

## Contexto

El balance mensual agregaba todos los movimientos en un único monto y no permitía distinguir efectivo de dinero digital. El formulario tampoco exigía identificar qué cuenta afectaba cada transacción.

## Decisión

Cada movimiento nuevo requiere `moneyKind`, con valores `cash` o `digital`. El formulario no preselecciona Type ni Money y revela los campos de forma secuencial: primero Type, luego Money y finalmente fecha, clasificación, importe y descripción.

Finance y el resumen de Today muestran ingresos, gastos, Cash y Digital money. Cada saldo suma ingresos y resta gastos únicamente de su cuenta. La tabla de movimientos incorpora una columna Money.

Los movimientos históricos que no contienen `moneyKind` se interpretan como `digital`. Esta compatibilidad es reversible y evita un saldo adicional “sin asignar”. Al editar uno de esos movimientos, queda guardado explícitamente como Digital money salvo que el usuario seleccione Cash.

El perfil conserva saldos iniciales independientes y su fecha de corte. Cash se inicializa en $24.680 y Digital money en $29.850 sin crear una transacción ni alterar Income/Expenses. Los movimientos creados antes del corte permanecen en el historial y en sus agregados de ingresos/gastos, pero no se aplican nuevamente a los saldos iniciales.

Una revisión posterior incrementa una única vez el saldo base de Digital money en $100.000, llevándolo de $29.850 a $129.850. La revisión queda registrada en el perfil para impedir que el incremento se repita al recargar o sincronizar otro dispositivo.

## Consecuencias

- El balance total continúa disponible internamente como suma de ambas cuentas, pero deja de mostrarse como una única tarjeta.
- Cash puede ser negativo si sus gastos superan sus ingresos, de igual forma que Digital money.
- El nuevo campo viaja dentro del payload sincronizado existente y no requiere servicios ni tablas adicionales.
- Los saldos iniciales y el corte viajan en el perfil sincronizado, por lo que la inicialización no se repite en otros dispositivos.
- La separación de saldos y el orden obligatorio del formulario quedan cubiertos por pruebas unitarias y E2E.
