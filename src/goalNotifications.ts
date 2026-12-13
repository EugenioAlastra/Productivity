import { localDate, type Project } from "./domain";

export const GOAL_REMINDER_OFFSETS = [7, 3, 0] as const;
const STORAGE_PREFIX = "productivity:goal-reminder:";

export interface GoalReminder {
  key: string;
  goalId: string;
  goalName: string;
  endDate: string;
  daysRemaining: (typeof GOAL_REMINDER_OFFSETS)[number];
}

function utcDay(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

export function goalRemindersForDate(
  goals: Project[],
  date = new Date(),
): GoalReminder[] {
  const today = localDate(date);
  return goals.flatMap((goal) => {
    if (goal.archived || goal.completed) return [];
    const daysRemaining = Math.round(
      (utcDay(goal.endDate) - utcDay(today)) / 86400000,
    );
    if (!GOAL_REMINDER_OFFSETS.includes(daysRemaining as 0 | 3 | 7)) return [];
    return [{
      key: `${goal.id}:${goal.endDate}:${daysRemaining}`,
      goalId: goal.id,
      goalName: goal.name,
      endDate: goal.endDate,
      daysRemaining: daysRemaining as 0 | 3 | 7,
    }];
  });
}

export async function requestGoalNotificationPermission() {
  if (!("Notification" in window) || !("serviceWorker" in navigator))
    return "unsupported" as const;
  if (Notification.permission === "granted") return "granted" as const;
  const permission = await Notification.requestPermission();
  return permission;
}

export async function sendDueGoalReminders(
  goals: Project[],
  locale: "es" | "en",
  date = new Date(),
) {
  if (
    !("Notification" in window) ||
    Notification.permission !== "granted" ||
    !("serviceWorker" in navigator)
  ) return [];

  const registration = await navigator.serviceWorker.ready;
  const sent: string[] = [];
  for (const reminder of goalRemindersForDate(goals, date)) {
    const storageKey = `${STORAGE_PREFIX}${reminder.key}`;
    if (localStorage.getItem(storageKey)) continue;
    const body = reminder.daysRemaining === 0
      ? locale === "es"
        ? `El objetivo “${reminder.goalName}” vence hoy.`
        : `The goal “${reminder.goalName}” is due today.`
      : locale === "es"
        ? `Faltan ${reminder.daysRemaining} días para “${reminder.goalName}”.`
        : `${reminder.daysRemaining} days left for “${reminder.goalName}”.`;
    await registration.showNotification(
      locale === "es" ? "Recordatorio de objetivo" : "Goal reminder",
      {
        body,
        icon: "/assets/pwa-192-v3.png",
        badge: "/assets/favicon-48-v3.png",
        tag: `goal-${reminder.key}`,
        data: { url: "/", goalId: reminder.goalId },
      },
    );
    localStorage.setItem(storageKey, new Date().toISOString());
    sent.push(reminder.key);
  }
  return sent;
}
