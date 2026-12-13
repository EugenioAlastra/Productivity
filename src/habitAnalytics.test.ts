import { describe, expect, it } from "vitest";
import {
  habitBestStreak,
  habitCompletionHistory,
  habitStreak,
} from "./habitAnalytics";
import type { Habit, HabitLog } from "./domain";

const habit = (id: string): Habit => ({
  id,
  name: id,
  areaId: "area",
  frequency: "daily",
  archived: false,
  createdAt: "2026-07-01T00:00:00Z",
});

describe("racha de hábitos", () => {
  it("cuenta hacia atrás sólo días con el 100% de los hábitos", () => {
    const habits = [habit("a"), habit("b")];
    const logs: HabitLog[] = [
      { id: "1", habitId: "a", date: "2026-08-03", completed: true },
      { id: "2", habitId: "b", date: "2026-08-03", completed: true },
      { id: "3", habitId: "a", date: "2026-08-04", completed: true },
      { id: "4", habitId: "b", date: "2026-08-04", completed: true },
      { id: "5", habitId: "a", date: "2026-08-05", completed: true },
      { id: "6", habitId: "b", date: "2026-08-05", completed: true },
    ];
    expect(habitStreak(habits, logs, "2026-08-05")).toBe(3);
  });

  it("conserva hasta las 23:59 la racha cerrada ayer si hoy está incompleto", () => {
    expect(habitStreak(
      [habit("a"), habit("b")],
      [
        { id: "1", habitId: "a", date: "2026-08-04", completed: true },
        { id: "2", habitId: "b", date: "2026-08-04", completed: true },
        { id: "3", habitId: "a", date: "2026-08-05", completed: true },
      ],
      "2026-08-05",
    )).toBe(1);
  });

  it("reinicia desde las 00:00 si el día anterior quedó incompleto", () => {
    expect(habitStreak(
      [habit("a"), habit("b")],
      [
        { id: "1", habitId: "a", date: "2026-08-04", completed: true },
        { id: "2", habitId: "a", date: "2026-08-05", completed: true },
      ],
      "2026-08-06",
    )).toBe(0);
  });

  it("suma el día actual en cuanto se completan todos sus hábitos", () => {
    expect(habitStreak(
      [habit("a")],
      [
        { id: "1", habitId: "a", date: "2026-08-04", completed: true },
        { id: "2", habitId: "a", date: "2026-08-05", completed: true },
      ],
      "2026-08-05",
    )).toBe(2);
  });

  it("recupera la cuenta al completar retroactivamente el día faltante", () => {
    const habits = [habit("a")];
    const logs: HabitLog[] = [
      { id: "1", habitId: "a", date: "2026-08-03", completed: true },
      { id: "3", habitId: "a", date: "2026-08-05", completed: true },
    ];
    expect(habitStreak(habits, logs, "2026-08-05")).toBe(1);
    expect(habitStreak(habits, [
      ...logs,
      { id: "2", habitId: "a", date: "2026-08-04", completed: true },
    ], "2026-08-05")).toBe(3);
  });

  it("no considera un día sin hábitos programados como cumplimiento", () => {
    expect(habitStreak([], [], "2026-08-05")).toBe(0);
  });

  it("conserva como récord la secuencia completa más larga de la historia", () => {
    const logs: HabitLog[] = [
      { id: "1", habitId: "a", date: "2026-07-01", completed: true },
      { id: "2", habitId: "a", date: "2026-07-02", completed: true },
      { id: "3", habitId: "a", date: "2026-07-03", completed: true },
      { id: "4", habitId: "a", date: "2026-07-05", completed: true },
      { id: "5", habitId: "a", date: "2026-07-06", completed: true },
    ];

    expect(habitStreak([habit("a")], logs, "2026-07-07")).toBe(2);
    expect(habitBestStreak([habit("a")], logs, "2026-07-07")).toBe(3);
  });

  it("actualiza el récord al superar la mejor racha durante el día actual", () => {
    const logs: HabitLog[] = [
      { id: "1", habitId: "a", date: "2026-07-01", completed: true },
      { id: "2", habitId: "a", date: "2026-07-03", completed: true },
      { id: "3", habitId: "a", date: "2026-07-04", completed: true },
      { id: "4", habitId: "a", date: "2026-07-05", completed: true },
    ];

    expect(habitBestStreak([habit("a")], logs, "2026-07-05")).toBe(3);
  });

  it("devuelve cero cuando todavía no hubo días completos", () => {
    expect(habitBestStreak([habit("a")], [], "2026-07-03")).toBe(0);
    expect(habitBestStreak([], [], "2026-07-03")).toBe(0);
  });
});

describe("historial de hábitos", () => {
  it("incluye días al 0%, parciales y al 100% sin fechas futuras", () => {
    const habits = [habit("a"), habit("b")];
    const logs: HabitLog[] = [
      { id: "1", habitId: "a", date: "2026-07-02", completed: true },
      { id: "2", habitId: "a", date: "2026-07-03", completed: true },
      { id: "3", habitId: "b", date: "2026-07-03", completed: true },
    ];
    expect(
      habitCompletionHistory(habits, logs, "2026-07-01", "2026-07-03"),
    ).toEqual([
      { date: "2026-07-01", completed: 0, scheduled: 2, percentage: 0 },
      { date: "2026-07-02", completed: 1, scheduled: 2, percentage: 50 },
      { date: "2026-07-03", completed: 2, scheduled: 2, percentage: 100 },
    ]);
  });

  it("extiende el trimestre con días futuros vacíos", () => {
    const points = habitCompletionHistory(
      [],
      [],
      "2026-07-29",
      "2026-08-02",
      "2026-07-30",
    );
    expect(points.map((point) => [point.date, Boolean(point.future)])).toEqual([
      ["2026-07-29", false],
      ["2026-07-30", false],
      ["2026-07-31", true],
      ["2026-08-01", true],
      ["2026-08-02", true],
    ]);
  });

  it("excluye del porcentaje diario los hábitos weekly-count de otros días", () => {
    const daily = habit("daily");
    const sunday: Habit = {
      ...habit("sunday"),
      frequency: "weekly-count",
      weeklyTarget: 1,
      daysOfWeek: [0],
    };
    const logs: HabitLog[] = [
      {
        id: "monday-daily",
        habitId: "daily",
        date: "2026-08-03",
        completed: true,
      },
    ];

    expect(
      habitCompletionHistory(
        [daily, sunday],
        logs,
        "2026-08-03",
        "2026-08-09",
      ),
    ).toEqual([
      { date: "2026-08-03", completed: 1, scheduled: 1, percentage: 100 },
      { date: "2026-08-04", completed: 0, scheduled: 1, percentage: 0 },
      { date: "2026-08-05", completed: 0, scheduled: 1, percentage: 0 },
      { date: "2026-08-06", completed: 0, scheduled: 1, percentage: 0 },
      { date: "2026-08-07", completed: 0, scheduled: 1, percentage: 0 },
      { date: "2026-08-08", completed: 0, scheduled: 1, percentage: 0 },
      { date: "2026-08-09", completed: 0, scheduled: 2, percentage: 0 },
    ]);
  });
});
