import { describe, expect, it } from "vitest";
import { goalRemindersForDate } from "./goalNotifications";
import type { Project } from "./domain";

const goal: Project = {
  id: "internships",
  areaId: "work",
  name: "Buscar pasantías",
  measurableResult: "Encontrar oportunidades",
  completionCriteria: "Búsqueda terminada",
  endDate: "2026-08-16",
  completed: false,
  archived: false,
  createdAt: "2026-08-01T12:00:00Z",
};

describe("recordatorios de objetivos", () => {
  it.each([
    ["2026-08-09", 7],
    ["2026-08-13", 3],
    ["2026-08-16", 0],
  ])("genera el recordatorio del %s", (date, daysRemaining) => {
    expect(goalRemindersForDate([goal], new Date(`${date}T12:00:00`))).toEqual([
      expect.objectContaining({ goalId: goal.id, daysRemaining }),
    ]);
  });

  it("no genera recordatorios en otras fechas ni para objetivos terminados", () => {
    expect(
      goalRemindersForDate([goal], new Date("2026-08-10T12:00:00")),
    ).toEqual([]);
    expect(
      goalRemindersForDate(
        [{ ...goal, completed: true }],
        new Date("2026-08-13T12:00:00"),
      ),
    ).toEqual([]);
  });
});
