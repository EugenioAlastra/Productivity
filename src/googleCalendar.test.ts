import { describe, expect, it } from "vitest";
import {
  GOOGLE_READ_SCOPES,
  toLocalEvent,
  toLocalTask,
} from "./googleCalendar";

describe("Google de solo lectura", () => {
  it("solicita únicamente scopes de lectura", () => {
    expect(GOOGLE_READ_SCOPES).toContain("calendar.readonly");
    expect(GOOGLE_READ_SCOPES).toContain("tasks.readonly");
    expect(GOOGLE_READ_SCOPES).not.toMatch(/calendar\.events(?:\s|$)/);
  });

  it("conserva identidad remota y marca eventos de solo lectura", () => {
    const event = toLocalEvent(
      {
        id: "event-1",
        summary: "Clase",
        updated: "2026-07-28T12:00:00Z",
        htmlLink: "https://calendar.google.com/event",
        start: {
          dateTime: "2026-07-28T10:00:00-03:00",
          timeZone: "America/Argentina/Buenos_Aires",
        },
        end: { dateTime: "2026-07-28T11:00:00-03:00" },
      },
      "user@example.com",
    );
    expect(event).toMatchObject({
      source: "google",
      googleEventId: "event-1",
      remoteAccount: "user@example.com",
    });
  });

  it("convierte tareas remotas sin mezclarlas con Calendar", () => {
    const task = toLocalTask(
      {
        id: "task-1",
        title: "Leer",
        due: "2026-08-01T00:00:00Z",
        status: "needsAction",
        updated: "2026-07-28T12:00:00Z",
      },
      { id: "list-1", title: "Universidad" },
      "user@example.com",
    );
    expect(task).toMatchObject({
      source: "google",
      remoteId: "task-1",
      remoteListId: "list-1",
      scheduledDate: "2026-08-01",
    });
    expect(task).not.toHaveProperty("startsAt");
  });
});
