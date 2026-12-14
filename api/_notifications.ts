// Pure rules for the notification dispatcher (api/cron/notifications.ts).
// Files prefixed with "_" inside api/ are not deployed as functions.
import { daysBetween, dueReminders, type StoredGoal } from "./_reminders";

export interface NotificationPrefs {
  goalReminders: boolean;
  goalReminderTime: string;
  habitReminder: boolean;
  habitReminderTime: string;
  morningSummary: boolean;
  morningSummaryTime: string;
}

export const DEFAULT_PREFS: NotificationPrefs = {
  goalReminders: true,
  goalReminderTime: "09:00",
  habitReminder: false,
  habitReminderTime: "20:00",
  morningSummary: false,
  morningSummaryTime: "07:30",
};

/** A notification stays sendable for this long after its time (the dispatcher runs every 15 min). */
export const SEND_WINDOW_MINUTES = 180;

export interface StoredProfile {
  language?: unknown;
  notificationPrefs?: Partial<NotificationPrefs> | null;
  quietHoursStart?: unknown;
  quietHoursEnd?: unknown;
}

export interface StoredHabit {
  id?: unknown;
  name?: unknown;
  areaId?: unknown;
  frequency?: unknown;
  daysOfWeek?: unknown;
  archived?: unknown;
  createdAt?: unknown;
}

export interface StoredHabitLog {
  habitId?: unknown;
  date?: unknown;
  completed?: unknown;
}

export interface StoredRestPeriod {
  startDate?: unknown;
  endDate?: unknown;
}

export interface LocalClock {
  date: string;
  minutes: number;
  weekday: number;
}

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function parseTime(value: unknown, fallback: string) {
  const match = TIME.exec(typeof value === "string" ? value : "") ?? TIME.exec(fallback);
  return match ? Number(match[1]) * 60 + Number(match[2]) : 0;
}

export function resolvePrefs(profile: StoredProfile | null | undefined): NotificationPrefs {
  const stored = profile?.notificationPrefs ?? {};
  const merged = { ...DEFAULT_PREFS };
  for (const key of Object.keys(DEFAULT_PREFS) as (keyof NotificationPrefs)[]) {
    const value = stored[key];
    if (typeof value === typeof DEFAULT_PREFS[key]) (merged[key] as unknown) = value;
  }
  return merged;
}

export function profileLocale(
  profile: StoredProfile | null | undefined,
  fallback: string | null | undefined,
): "es" | "en" {
  const language = profile?.language ?? fallback;
  return language === "en" ? "en" : "es";
}

/** Local date, minutes since midnight and weekday in a time zone. */
export function localClock(timeZone: string, date = new Date()): LocalClock {
  const format = (zone: string) => {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    }).formatToParts(date);
    const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return {
      date: `${value.year}-${value.month}-${value.day}`,
      minutes: Number(value.hour) * 60 + Number(value.minute),
      weekday: weekdays.indexOf(value.weekday),
    };
  };
  try {
    return format(timeZone);
  } catch {
    return format("America/Argentina/Buenos_Aires");
  }
}

export function inQuietHours(minutes: number, start: unknown, end: unknown) {
  if (typeof start !== "string" || typeof end !== "string") return false;
  if (!TIME.test(start) || !TIME.test(end) || start === end) return false;
  const from = parseTime(start, "00:00");
  const to = parseTime(end, "00:00");
  return from < to ? minutes >= from && minutes < to : minutes >= from || minutes < to;
}

/** True from the configured time until the send window closes, outside quiet hours. */
export function isDue(
  clock: LocalClock,
  time: string,
  profile: StoredProfile | null | undefined,
) {
  const start = parseTime(time, "09:00");
  const elapsed = clock.minutes - start;
  if (elapsed < 0 || elapsed >= SEND_WINDOW_MINUTES) return false;
  return !inQuietHours(clock.minutes, profile?.quietHoursStart, profile?.quietHoursEnd);
}

function isRestDay(periods: StoredRestPeriod[], date: string) {
  return periods.some(
    (period) =>
      typeof period.startDate === "string" &&
      typeof period.endDate === "string" &&
      period.startDate <= date &&
      date <= period.endDate,
  );
}

function scheduled(habit: StoredHabit, clock: LocalClock) {
  if (habit.archived) return false;
  if (typeof habit.createdAt === "string" && habit.createdAt.slice(0, 10) > clock.date)
    return false;
  const days = Array.isArray(habit.daysOfWeek) ? habit.daysOfWeek : undefined;
  if (habit.frequency === "weekdays") return (days ?? [1, 2, 3, 4, 5]).includes(clock.weekday);
  if (habit.frequency === "weekly-count" && days?.length) return days.includes(clock.weekday);
  return true;
}

/** Names of habits scheduled today that are not completed yet (none on rest days). */
export function pendingHabits(
  habits: StoredHabit[],
  logs: StoredHabitLog[],
  restPeriods: StoredRestPeriod[],
  clock: LocalClock,
  activeAreaIds?: Set<string>,
) {
  if (isRestDay(restPeriods, clock.date)) return [];
  const done = new Set(
    logs
      .filter((log) => log.date === clock.date && log.completed)
      .map((log) => String(log.habitId)),
  );
  return habits
    .filter((habit) => scheduled(habit, clock))
    .filter((habit) => !activeAreaIds || activeAreaIds.has(String(habit.areaId)))
    .filter((habit) => !done.has(String(habit.id)))
    .map((habit) => (typeof habit.name === "string" && habit.name.trim() ? habit.name : "—"));
}

function list(names: string[], locale: "es" | "en") {
  const shown = names.slice(0, 3).join(", ");
  const rest = names.length - 3;
  if (rest <= 0) return shown;
  return locale === "es" ? `${shown} y ${rest} más` : `${shown} and ${rest} more`;
}

export function habitReminderMessage(locale: "es" | "en", names: string[]) {
  return {
    title: locale === "es" ? "Hábitos de hoy" : "Today's habits",
    body:
      locale === "es"
        ? `Te ${names.length === 1 ? "queda 1 hábito" : `quedan ${names.length} hábitos`}: ${list(names, locale)}.`
        : `${names.length} habit${names.length === 1 ? "" : "s"} left: ${list(names, locale)}.`,
  };
}

export function morningSummaryMessage(
  locale: "es" | "en",
  habitsToday: number,
  goals: { id: string; payload: StoredGoal | null }[],
  today: string,
) {
  const dueThisWeek = goals.filter(({ payload }) => {
    if (!payload || payload.archived || payload.completed || typeof payload.endDate !== "string")
      return false;
    const days = daysBetween(today, payload.endDate);
    return days >= 0 && days <= 7;
  }).length;
  const parts =
    locale === "es"
      ? [
          habitsToday
            ? `${habitsToday} ${habitsToday === 1 ? "hábito" : "hábitos"} para hoy`
            : "Sin hábitos programados hoy",
          dueThisWeek
            ? `${dueThisWeek} ${dueThisWeek === 1 ? "objetivo vence" : "objetivos vencen"} esta semana`
            : undefined,
        ]
      : [
          habitsToday
            ? `${habitsToday} habit${habitsToday === 1 ? "" : "s"} for today`
            : "No habits scheduled today",
          dueThisWeek
            ? `${dueThisWeek} goal${dueThisWeek === 1 ? "" : "s"} due this week`
            : undefined,
        ];
  return {
    title: locale === "es" ? "Buen día ☀️" : "Good morning ☀️",
    body: `${parts.filter(Boolean).join(" · ")}.`,
  };
}

export { dueReminders };
