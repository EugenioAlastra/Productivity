import { describe, expect, it } from "vitest";
import { habitLogFor, pendingHabitCompletions } from "./domain";

const date = "2026-12-24";
const check = { id: "check" };
const quantity = { id: "quantity", kind: "quantity" as const, target: 20 };
const reduce = { id: "reduce", kind: "reduce" as const, target: 3 };

describe("pendingHabitCompletions", () => {
  it("completa cada tipo de hábito pendiente", () => {
    const result = pendingHabitCompletions([check, quantity, reduce], [], date);
    expect(result.every((log) => log.completed && log.date === date)).toBe(true);
    expect(result.map((log) => log.value)).toEqual([undefined, 20, 0]);
  });

  it("no toca los ya completados ni confunde registros de otro día", () => {
    const logs = [
      habitLogFor(quantity, date, 35),
      habitLogFor(check, "2026-12-23", 1),
    ];
    expect(
      pendingHabitCompletions([check, quantity], logs, date).map(
        (log) => log.habitId,
      ),
    ).toEqual(["check"]);
  });

  it("lleva a la meta los parciales y al límite los excedidos", () => {
    const logs = [habitLogFor(quantity, date, 5), habitLogFor(reduce, date, 7)];
    expect(
      pendingHabitCompletions([quantity, reduce], logs, date).map(
        (log) => log.value,
      ),
    ).toEqual([20, 3]);
  });
});
