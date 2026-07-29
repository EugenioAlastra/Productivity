import { describe, expect, it } from "vitest";
import { habitCompletionHistory } from "./habitAnalytics";
import type { Habit, HabitLog } from "./domain";

const habit = (id: string): Habit => ({
  id,
  name: id,
  areaId: "area",
  frequency: "daily",
  archived: false,
  createdAt: "2026-07-01T00:00:00Z",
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
});
