import { describe, expect, it } from "vitest";
import type { FinancialTransaction, Habit, Project } from "./domain";
import { nextActions } from "./nextActions";

const habit = (name: string): Habit => ({
  id: name,
  name,
  areaId: "a",
  frequency: "daily",
  archived: false,
  createdAt: "2026-01-01",
});
const goal = (id: string, endDate: string, completed = false): Project => ({
  id,
  areaId: "a",
  name: id,
  measurableResult: "",
  completionCriteria: "",
  endDate,
  completed,
  archived: false,
  createdAt: "2026-01-01",
});
const movement = (date: string) =>
  ({ id: date, date, type: "expense", amountMinor: 1, currency: "ARS" }) as FinancialTransaction;

const base = {
  today: "2026-08-10",
  areasCount: 1,
  habits: [habit("Leer")],
  pendingHabits: [],
  goals: [goal("g", "2026-09-30")],
  transactions: [movement("2026-08-10")],
};

describe("lo próximo", () => {
  it("sin áreas propone crear la primera y nada más", () => {
    expect(nextActions({ ...base, areasCount: 0 })).toEqual([{ kind: "createArea" }]);
  });

  it("prioriza objetivos vencidos, luego hábitos pendientes y vencimientos cercanos", () => {
    const actions = nextActions({
      ...base,
      pendingHabits: [habit("Leer"), habit("Entrenar")],
      goals: [goal("late", "2026-08-07"), goal("soon", "2026-08-12")],
    });
    expect(actions.map((action) => action.kind)).toEqual([
      "overdueGoal",
      "pendingHabits",
      "goalDueSoon",
    ]);
    expect(actions[0]).toMatchObject({ name: "late", days: 3 });
    expect(actions[2]).toMatchObject({ name: "soon", days: 2 });
  });

  it("sugiere registrar movimientos tras tres días sin cargar", () => {
    expect(
      nextActions({ ...base, transactions: [movement("2026-08-07")] }),
    ).toEqual([{ kind: "logMoney", days: 3 }]);
  });

  it("propone crear hábitos y objetivos cuando faltan", () => {
    expect(
      nextActions({ ...base, habits: [], goals: [] }).map((a) => a.kind),
    ).toEqual(["createHabit", "createGoal"]);
  });

  it("felicita cuando no queda nada pendiente", () => {
    expect(nextActions(base)).toEqual([{ kind: "allDone" }]);
  });

  it("ignora objetivos completados", () => {
    expect(
      nextActions({ ...base, goals: [goal("x", "2026-08-01", true)] }),
    ).toEqual([{ kind: "allDone" }]);
  });
});
