# ADR-032 — Calculadora local de importes

## Decisión

El campo Amount/Importe del único formulario compartido por Today y Finance incorpora un botón de calculadora. La calculadora procesa localmente suma, resta, multiplicación, división, paréntesis, signos, decimales y porcentajes postfix (`20%` equivale a `0,20`). No usa `eval`, red ni servicios externos.

El usuario confirma `Use result`, que calcula y copia el resultado positivo al importe sin un botón `=` intermedio. La transacción no se guarda hasta confirmar el formulario original, respetando la regla de propuestas y confirmación.

En pantallas móviles con entrada táctil, la calculadora se abre exclusivamente mediante su botón. Tocar el campo Importe abre el teclado numérico decimal normal del sistema para capturas directas. El visor de la calculadora permanece de solo lectura con `inputMode="none"`, de modo que el teclado virtual del sistema no compite con el teclado completo de la app. En escritorio se conserva la edición mediante teclado físico.

## Consecuencias

- Expresiones como `250 × 20% + 10` producen `60`.
- División por cero, expresiones incompletas y resultados no positivos muestran error y no alteran el importe.
- El parser tiene pruebas unitarias independientes y el flujo se verifica desde Today.
- El teclado táctil es la única entrada en móvil e incluye números, decimales, suma, resta, multiplicación, división, porcentaje y paréntesis.
- La grilla replica el orden convencional del teléfono: controles y división arriba; filas `7–8–9`, `4–5–6`, `1–2–3`; operadores a la derecha; y `0`, decimal, retroceso e igual abajo. La tecla `()` elige apertura o cierre según el contexto.
