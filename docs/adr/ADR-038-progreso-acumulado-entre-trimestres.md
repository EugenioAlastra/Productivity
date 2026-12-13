# ADR-038 — Progreso acumulado entre trimestres

## Estado

Aceptada — 04/10/2026.

## Contexto

La rueda calculaba cada área exclusivamente con los objetivos del trimestre
vigente. Al comenzar un trimestre, todos los objetivos nuevos tenían avance 0%
y la visualización se reiniciaba en el centro aunque el período anterior hubiera
terminado con progreso confirmado.

El usuario necesita continuidad entre períodos: conservar el cierre anterior,
descontar gradualmente sólo los objetivos nuevos que vencen sin cumplirse y
mantener abierta la posibilidad de recuperar el valor al completar objetivos
atrasados.

## Decisión

El progreso de cada área se calcula de forma acumulada por trimestres:

- un área sin ningún objetivo histórico permanece en 0%; al crear su primera
  planificación parte de 100% y sólo pierde puntos ante incumplimientos;
- cada trimestre posterior hereda el resultado calculado del anterior;
- un objetivo cuya fecha límite todavía no pasó conserva íntegramente su parte;
- después de la fecha límite, todos los objetivos del trimestre pesan lo mismo
  y aportan su avance confirmado entre 0% y 100%;
- cada objetivo vencido que no esté completado descuenta exactamente
  `100 / cantidad de objetivos del trimestre`, independientemente de su avance
  manual parcial;
- los descuentos se restan del valor heredado y el resultado se limita a 0–100;
- los trimestres sin objetivos no alteran el valor heredado;
- completar o actualizar un objetivo anterior recalcula la cadena y permite
  recuperar el valor perdido, sin mutar snapshots históricos ya guardados.

Ejemplo: un área que hereda 100% y tiene cuatro objetivos nuevos conserva 100%
mientras ninguno haya vencido. Si vence uno en 0%, pasa a 75%; si vence un
segundo en 0%, pasa a 50%. Si el valor heredado era 50%, un primer incumplimiento
lo deja en 25%; completar objetivos anteriores puede elevar nuevamente la base.

El estado `At risk` considera todos los objetivos vencidos del área hasta el
trimestre consultado, no sólo los del trimestre visible. Los contadores de
objetivos continúan describiendo exclusivamente el trimestre seleccionado.

## Consecuencias

- Today, Goals y Progress comparten una regla determinista y continua.
- No se agrega persistencia ni migración: el resultado se deriva de objetivos,
  fechas y avance existentes.
- La corrección retroactiva es inmediata y se sincroniza mediante los objetos
  `Project` ya existentes.
- La regla reemplaza para la rueda la media aislada por trimestre definida en
  ADR-017; el avance manual por objetivo y el descuento fijo de
  `100 / cantidad de objetivos` dentro de cada trimestre se conservan.
- Los casos de herencia 100→75→50→0, recuperación retroactiva, valor heredado
  inferior a 100 y ausencia de historial quedan cubiertos por pruebas unitarias.
