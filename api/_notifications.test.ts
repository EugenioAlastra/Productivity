import { describe, expect, it } from "vitest";
import {
  habitReminderMessage,
  inQuietHours,
  isDue,
  localClock,
  morningSummaryMessage,
  pendingHabits,
  profileLocale,
  resolvePrefs,
} from "./_notifications";

const clock = (minutes: number, date = "2026-08-10", weekday = 1) => ({ date, minutes, weekday });

describe("dispatcher de notificaciones", () => {
  it("combina preferencias guardadas con valores por defecto válidos", () => {
    expect(
      resolvePrefs({ notificationPrefs: { habitReminder: true, habitReminderTime: "21:30", goalReminders: "x" as never } }),
    ).toMatchObject({ habitReminder: true, habitReminderTime: "21:30", goalReminders: true });
    expect(resolvePrefs(null).morningSummary).toBe(false);
  });

  it("usa el idioma del perfil antes que el de la suscripción", () => {
    expect(profileLocale({ language: "es" }, "en")).toBe("es");
    expect(profileLocale(null, "en")).toBe("en");
    expect(profileLocale(undefined, undefined)).toBe("es");
  });

  it("envía desde la hora elegida durante la ventana y respeta las horas de silencio", () => {
    expect(isDue(clock(20 * 60 - 1), "20:00", {})).toBe(false);
    expect(isDue(clock(20 * 60), "20:00", {})).toBe(true);
    expect(isDue(clock(22 * 60 + 59), "20:00", {})).toBe(true);
    expect(isDue(clock(23 * 60), "20:00", {})).toBe(false);
    expect(isDue(clock(20 * 60 + 30), "20:00", { quietHoursStart: "20:15", quietHoursEnd: "21:00" })).toBe(false);
    expect(isDue(clock(21 * 60), "20:00", { quietHoursStart: "20:15", quietHoursEnd: "21:00" })).toBe(true);
  });

  it("las horas de silencio pueden cruzar la medianoche", () => {
    expect(inQuietHours(23 * 60, "22:00", "07:00")).toBe(true);
    expect(inQuietHours(6 * 60, "22:00", "07:00")).toBe(true);
    expect(inQuietHours(8 * 60, "22:00", "07:00")).toBe(false);
    expect(inQuietHours(8 * 60, "bad", "07:00")).toBe(false);
  });

  it("calcula la hora local de la zona de la suscripción", () => {
    const value = localClock("America/Argentina/Buenos_Aires", new Date("2026-08-10T23:30:00Z"));
    expect(value).toEqual({ date: "2026-08-10", minutes: 20 * 60 + 30, weekday: 1 });
    expect(localClock("Not/AZone", new Date("2026-08-10T23:30:00Z")).minutes).toBe(20 * 60 + 30);
  });

  it("lista hábitos pendientes programados y nada en días de descanso", () => {
    const habits = [
      { id: "a", name: "Leer", areaId: "x", frequency: "daily" },
      { id: "b", name: "Correr", areaId: "x", frequency: "weekdays" },
      { id: "c", name: "Yoga", areaId: "x", frequency: "weekly-count", daysOfWeek: [6] },
      { id: "d", name: "Viejo", areaId: "x", frequency: "daily", archived: true },
      { id: "e", name: "Otra área", areaId: "y", frequency: "daily" },
    ];
    const logs = [{ habitId: "a", date: "2026-08-10", completed: true }];
    expect(pendingHabits(habits, logs, [], clock(0), new Set(["x"]))).toEqual(["Correr"]);
    expect(
      pendingHabits(habits, [], [{ startDate: "2026-08-09", endDate: "2026-08-11" }], clock(0)),
    ).toEqual([]);
  });

  it("redacta recordatorios y resumen en ambos idiomas", () => {
    expect(habitReminderMessage("es", ["Leer"]).body).toBe("Te queda 1 hábito: Leer.");
    expect(habitReminderMessage("en", ["A", "B", "C", "D", "E"]).body).toBe(
      "5 habits left: A, B, C and 2 more.",
    );
    const goals = [
      { id: "g", payload: { endDate: "2026-08-14" } },
      { id: "h", payload: { endDate: "2026-09-30" } },
    ];
    expect(morningSummaryMessage("es", 2, goals, "2026-08-10").body).toBe(
      "2 hábitos para hoy · 1 objetivo vence esta semana.",
    );
  });
});
