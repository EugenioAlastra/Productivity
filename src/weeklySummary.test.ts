import { describe, expect, it } from "vitest";
import type { Area, FinancialTransaction, Habit, HabitLog, Project } from "./domain";
import { weeklySummary, weekWindows } from "./weeklySummary";

const area = (id: string): Area =>
  ({ id, name: id, quarterId: "2026-Q3", year: 2026, color: "#fff", archived: false, createdAt: "2026-07-01" }) as Area;
const habit = (id: string, areaId: string): Habit => ({
  id,
  name: id,
  areaId,
  frequency: "daily",
  archived: false,
  createdAt: "2026-07-01T00:00:00Z",
});
const done = (habitId: string, date: string): HabitLog => ({
  id: `${habitId}-${date}`,
  habitId,
  date,
  completed: true,
});
const expense = (date: string, amountMinor: number, type: "income" | "expense" = "expense") =>
  ({ id: date + amountMinor, type, amountMinor, currency: "ARS", date, createdAt: date }) as FinancialTransaction;

describe("resumen semanal", () => {
  it("compara los últimos siete días con los siete anteriores", () => {
    expect(weekWindows("2026-08-14")).toEqual([
      { startsAt: "2026-08-08", endsAt: "2026-08-14" },
      { startsAt: "2026-08-01", endsAt: "2026-08-07" },
    ]);
  });

  it("calcula cumplimiento, gastos y el área que necesita atención", () => {
    const logs = [
      ...["08", "09", "10", "11", "12", "13", "14"].map((d) => done("leer", `2026-08-${d}`)),
      done("correr", "2026-08-14"),
      ...["01", "02", "03"].map((d) => done("leer", `2026-08-0${d.slice(1)}`)),
    ];
    const goal = {
      id: "g",
      areaId: "estudio",
      name: "Final",
      completed: true,
      completedAt: "2026-08-12T10:00:00Z",
    } as Project;
    const summary = weeklySummary({
      today: "2026-08-14",
      areas: [area("estudio"), area("salud")],
      habits: [habit("leer", "estudio"), habit("correr", "salud")],
      logs,
      restPeriods: [],
      projects: [goal],
      transactions: [
        expense("2026-08-10", 1000),
        expense("2026-08-03", 4000),
        expense("2026-08-11", 9999, "income"),
        { ...expense("2026-08-10", 5000), currency: "USD" },
      ],
      currency: "ARS",
    });
    expect(summary.habitRate).toBe(57); // 8 de 14
    expect(summary.previousHabitRate).toBe(21); // 3 de 14
    expect(summary.goalsCompleted).toHaveLength(1);
    expect(summary.expenseMinor).toBe(1000);
    expect(summary.previousExpenseMinor).toBe(4000);
    expect(summary.incomeMinor).toBe(9999);
    expect(summary.bestDay).toEqual({ date: "2026-08-14", percentage: 100 });
    expect(summary.areas.find((a) => a.areaId === "salud")?.habitRate).toBe(14);
    expect(summary.focusArea?.areaId).toBe("salud");
  });

  it("no cuenta los días de descanso", () => {
    const summary = weeklySummary({
      today: "2026-08-14",
      areas: [area("a")],
      habits: [habit("h", "a")],
      logs: [done("h", "2026-08-14")],
      restPeriods: [
        { id: "r", startDate: "2026-08-08", endDate: "2026-08-13", reason: "travel", createdAt: "" },
      ],
      projects: [],
      transactions: [],
      currency: "ARS",
    });
    expect(summary.habitRate).toBe(100);
    expect(summary.restDays).toBe(6);
    expect(summary.focusArea).toBeUndefined();
  });
});
