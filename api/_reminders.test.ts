import { describe, expect, it } from "vitest";
import { daysBetween, dueReminders, localDateIn, reminderMessage } from "./_reminders";

describe("goal reminder cron rules", () => {
  it("uses the subscriber's calendar date", () => {
    const instant = new Date("2026-12-14T02:00:00Z");
    expect(localDateIn("America/Argentina/Buenos_Aires", instant)).toBe("2026-12-13");
    expect(localDateIn("Europe/Madrid", instant)).toBe("2026-12-14");
  });

  it("falls back to the default zone for invalid or missing zones", () => {
    const instant = new Date("2026-12-14T02:00:00Z");
    expect(localDateIn("Not/AZone", instant)).toBe("2026-12-13");
    expect(localDateIn(undefined, instant)).toBe("2026-12-13");
  });

  it("counts whole calendar days", () => {
    expect(daysBetween("2026-12-13", "2026-12-20")).toBe(7);
    expect(daysBetween("2026-12-13", "2026-12-13T23:00:00")).toBe(0);
    expect(daysBetween("2027-03-27", "2027-03-30")).toBe(3);
  });

  it("selects open goals due today, in 3 or in 7 days", () => {
    const goal = (id: string, endDate: string, extra = {}) => ({
      id,
      payload: { id, name: `Goal ${id}`, endDate, ...extra },
    });
    const due = dueReminders(
      [
        goal("a", "2026-12-13"),
        goal("b", "2026-12-16"),
        goal("c", "2026-12-20"),
        goal("d", "2026-12-14"),
        goal("e", "2026-12-13", { completed: true }),
        goal("f", "2026-12-13", { archived: true }),
        { id: "g", payload: null },
        { id: "h", payload: { name: "no date" } },
      ],
      "2026-12-13",
    );
    expect(due.map((item) => [item.goalId, item.daysRemaining])).toEqual([
      ["a", 0],
      ["b", 3],
      ["c", 7],
    ]);
  });

  it("writes the message in the subscription language", () => {
    const reminder = { goalId: "a", goalName: "Tesis", endDate: "2026-12-16", daysRemaining: 3 as const };
    expect(reminderMessage("es", reminder).body).toBe("Faltan 3 días para “Tesis”.");
    expect(reminderMessage("en", { ...reminder, daysRemaining: 0 }).body).toBe(
      "The goal “Tesis” is due today.",
    );
  });
});
