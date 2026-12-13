// Pure reminder rules for the daily cron (api/cron/goal-reminders.ts).
// Files prefixed with "_" inside api/ are not deployed as functions.

export const REMINDER_OFFSETS = [7, 3, 0] as const;
export type ReminderOffset = (typeof REMINDER_OFFSETS)[number];
export const DEFAULT_TIMEZONE = "America/Argentina/Buenos_Aires";

export interface StoredGoal {
  id?: unknown;
  name?: unknown;
  endDate?: unknown;
  archived?: unknown;
  completed?: unknown;
}

export interface DueReminder {
  goalId: string;
  goalName: string;
  endDate: string;
  daysRemaining: ReminderOffset;
}

/** Calendar date (YYYY-MM-DD) in a time zone; falls back to the default zone. */
export function localDateIn(timeZone: string | null | undefined, date = new Date()) {
  const format = (zone: string) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);
    const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${value.year}-${value.month}-${value.day}`;
  };
  try {
    return format(timeZone || DEFAULT_TIMEZONE);
  } catch {
    // An invalid zone stored by an old client must not stop the whole cron.
    return format(DEFAULT_TIMEZONE);
  }
}

export function daysBetween(from: string, to: string) {
  const utc = (value: string) => {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
}

/** Goals that are due today, in 3 days or in 7 days, and still open. */
export function dueReminders(
  records: { id: string; payload: StoredGoal | null }[],
  today: string,
): DueReminder[] {
  return records.flatMap(({ id, payload: goal }) => {
    if (!goal || typeof goal.endDate !== "string" || goal.archived || goal.completed)
      return [];
    const daysRemaining = daysBetween(today, goal.endDate);
    if (!REMINDER_OFFSETS.includes(daysRemaining as ReminderOffset)) return [];
    return [{
      goalId: String(goal.id ?? id),
      goalName: typeof goal.name === "string" && goal.name.trim() ? goal.name : "—",
      endDate: goal.endDate.slice(0, 10),
      daysRemaining: daysRemaining as ReminderOffset,
    }];
  });
}

export function reminderMessage(locale: string | null | undefined, reminder: DueReminder) {
  const es = locale !== "en";
  return {
    title: es ? "Recordatorio de objetivo" : "Goal reminder",
    body: reminder.daysRemaining === 0
      ? es
        ? `El objetivo “${reminder.goalName}” vence hoy.`
        : `The goal “${reminder.goalName}” is due today.`
      : es
        ? `Faltan ${reminder.daysRemaining} días para “${reminder.goalName}”.`
        : `${reminder.daysRemaining} days left for “${reminder.goalName}”.`,
  };
}
