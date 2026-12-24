import { describe, expect, it } from "vitest";
import type { Habit, HabitLog, RestPeriod } from "./domain";
import { habitMonthGrid, singleHabitStreak } from "./habitAnalytics";

const habit = (changes: Partial<Habit> = {}): Habit => ({
  id: "h",
  name: "Leer",
  areaId: "a",
  frequency: "daily",
  archived: false,
  createdAt: "2026-11-01T00:00:00Z",
  ...changes,
});
const logs = (...dates: string[]): HabitLog[] =>
  dates.map((date) => ({ id: date, habitId: "h", date, completed: true }));
const rest = (startDate: string, endDate: string) =>
  [{ id: "r", startDate, endDate, reason: "rest" }] as RestPeriod[];

describe("racha de un hábito", () => {
  it("cuenta días seguidos y hoy no la corta si falta", () => {
    const done = logs("2026-12-21", "2026-12-22", "2026-12-23");
    expect(singleHabitStreak(habit(), done, "2026-12-24")).toEqual({ count: 3, unit: "days" });
    expect(singleHabitStreak(habit(), done, "2026-12-25").count).toBe(0);
  });
  it("ignora los días que no tocaba y las pausas", () => {
    const weekdays = habit({ frequency: "weekdays", daysOfWeek: [1, 2, 3, 4, 5] });
    expect(singleHabitStreak(weekdays, logs("2026-12-18", "2026-12-21"), "2026-12-21").count).toBe(2);
    expect(
      singleHabitStreak(habit(), logs("2026-12-20", "2026-12-23"), "2026-12-23", rest("2026-12-21", "2026-12-22")).count,
    ).toBe(2);
  });
  it("mide en semanas los hábitos de N veces sin días fijos", () => {
    const weekly = habit({ frequency: "weekly-count", weeklyTarget: 2 });
    const done = logs("2026-12-08", "2026-12-10", "2026-12-15", "2026-12-20", "2026-12-22");
    expect(singleHabitStreak(weekly, done, "2026-12-24")).toEqual({ count: 2, unit: "weeks" });
    expect(singleHabitStreak(weekly, [...done, ...logs("2026-12-24")], "2026-12-24").count).toBe(3);
  });
});

describe("grilla mensual", () => {
  const statuses = (item: Habit, done: HabitLog[], periods: RestPeriod[] = []) => {
    const [row] = habitMonthGrid([item], done, "2026-12", "2026-12-05", periods);
    return { row, first: row.days.slice(0, 6).map((day) => day.status) };
  };
  it("distingue cumplido, fallado, pausa, hoy y futuro", () => {
    const { row, first } = statuses(habit(), logs("2026-12-01", "2026-12-02"), rest("2026-12-04", "2026-12-04"));
    expect(row.days).toHaveLength(31);
    expect(first).toEqual(["done", "done", "missed", "off", "pending", "future"]);
    expect(row.percentage).toBe(67);
  });
  it("no cuenta los días anteriores al hábito", () => {
    const { row, first } = statuses(habit({ createdAt: "2026-12-05T10:00:00Z" }), []);
    expect(first[0]).toBe("off");
    expect(row.percentage).toBeUndefined();
  });
  it("los hábitos flexibles no tienen fallas y se miden contra su meta", () => {
    const [row] = habitMonthGrid(
      [habit({ frequency: "weekly-count", weeklyTarget: 2 })],
      logs("2026-12-01", "2026-12-03", "2026-12-08"),
      "2026-12",
      "2026-12-15",
    );
    expect(row.days.some((day) => day.status === "missed")).toBe(false);
    expect(row.percentage).toBe(75);
  });
});
