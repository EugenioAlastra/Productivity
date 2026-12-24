import {
  isHabitScheduled,
  localDate,
  restPeriodFor,
  type Habit,
  type HabitLog,
  type RestPeriod,
} from "./domain";

export interface HabitHistoryPoint {
  date: string;
  completed: number;
  scheduled: number;
  percentage: number;
  future?: boolean;
  /** Paused day (rest, travel, illness…): not counted. */
  rest?: boolean;
}

export function scheduledHabitsForDate(
  habits: Habit[],
  date: Date,
  restPeriods: RestPeriod[] = [],
) {
  const dateKey = localDate(date);
  if (restPeriodFor(restPeriods, dateKey)) return [];
  return habits.filter(
    (habit) =>
      !habit.archived &&
      habit.createdAt.slice(0, 10) <= dateKey &&
      isHabitScheduled(habit, date),
  );
}

export function habitCompletionHistory(
  habits: Habit[],
  logs: HabitLog[],
  startsAt: string,
  endsAt: string,
  asOf = endsAt,
  restPeriods: RestPeriod[] = [],
): HabitHistoryPoint[] {
  const points: HabitHistoryPoint[] = [];
  const end = new Date(`${endsAt}T12:00:00`);
  for (
    let cursor = new Date(`${startsAt}T12:00:00`);
    cursor <= end;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const date = localDate(cursor);
    if (date > asOf) {
      points.push({
        date,
        completed: 0,
        scheduled: 0,
        percentage: 0,
        future: true,
      });
      continue;
    }
    if (restPeriodFor(restPeriods, date)) {
      points.push({
        date,
        completed: 0,
        scheduled: 0,
        percentage: 0,
        rest: true,
      });
      continue;
    }
    const scheduledHabits = scheduledHabitsForDate(habits, cursor);
    const completed = scheduledHabits.filter((habit) =>
      logs.some(
        (log) =>
          log.habitId === habit.id && log.date === date && log.completed,
      ),
    ).length;
    points.push({
      date,
      completed,
      scheduled: scheduledHabits.length,
      percentage: scheduledHabits.length
        ? (completed / scheduledHabits.length) * 100
        : 0,
    });
  }
  return points;
}

export function habitStreak(
  habits: Habit[],
  logs: HabitLog[],
  asOf: string,
  restPeriods: RestPeriod[] = [],
): number {
  let streak = 0;
  const earliest = habits.reduce(
    (min, habit) => (habit.createdAt.slice(0, 10) < min ? habit.createdAt.slice(0, 10) : min),
    asOf,
  );
  const completedByDate = new Set(
    logs
      .filter((log) => log.completed)
      .map((log) => `${log.date}:${log.habitId}`),
  );

  for (
    let cursor = new Date(`${asOf}T12:00:00`);
    ;
    cursor.setDate(cursor.getDate() - 1)
  ) {
    const date = localDate(cursor);
    if (date < earliest) return streak;
    // Los días de descanso o modo especial no suman ni cortan la racha.
    if (restPeriodFor(restPeriods, date)) continue;
    const scheduled = scheduledHabitsForDate(habits, cursor);
    const completed =
      scheduled.length > 0 &&
      scheduled.every((habit) => completedByDate.has(`${date}:${habit.id}`));

    // El día en curso todavía no venció: si está incompleto, conserva la
    // racha cerrada hasta ayer. Una vez completo, sí suma inmediatamente.
    if (date === asOf && !completed) continue;

    if (!completed) {
      return streak;
    }
    streak += 1;
  }
}

export interface SingleHabitStreak {
  count: number;
  unit: "days" | "weeks";
}

/**
 * Current streak of one habit. Days it isn't scheduled and paused days neither
 * add nor break it, and today only counts once completed. "N times per week"
 * habits without fixed days are measured in weeks that reach their target.
 */
export function singleHabitStreak(
  habit: Habit,
  logs: HabitLog[],
  asOf: string,
  restPeriods: RestPeriod[] = [],
): SingleHabitStreak {
  const createdAt = habit.createdAt.slice(0, 10);
  const completed = new Set(
    logs
      .filter((log) => log.habitId === habit.id && log.completed)
      .map((log) => log.date),
  );
  const cursor = new Date(`${asOf}T12:00:00`);
  let count = 0;

  if (habit.frequency === "weekly-count" && !habit.daysOfWeek?.length) {
    const target = Math.max(1, habit.weeklyTarget ?? 1);
    // Lunes de la semana en curso.
    cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7));
    for (let currentWeek = true; ; currentWeek = false) {
      const days = Array.from({ length: 7 }, (_, index) => {
        const day = new Date(cursor);
        day.setDate(day.getDate() + index);
        return localDate(day);
      });
      if (days[6] < createdAt) return { count, unit: "weeks" };
      const done = days.filter(
        (day) => day >= createdAt && day <= asOf && completed.has(day),
      ).length;
      const paused = days.some((day) => restPeriodFor(restPeriods, day));
      if (done >= target) count += 1;
      else if (!currentWeek && !paused) return { count, unit: "weeks" };
      cursor.setDate(cursor.getDate() - 7);
    }
  }

  for (; ; cursor.setDate(cursor.getDate() - 1)) {
    const date = localDate(cursor);
    if (date < createdAt) return { count, unit: "days" };
    if (restPeriodFor(restPeriods, date) || !isHabitScheduled(habit, cursor))
      continue;
    if (completed.has(date)) count += 1;
    else if (date !== asOf) return { count, unit: "days" };
  }
}

export function habitBestStreak(
  habits: Habit[],
  logs: HabitLog[],
  asOf: string,
  restPeriods: RestPeriod[] = [],
): number {
  if (!habits.length) return 0;

  const startsAt = habits.reduce((earliest, habit) => {
    const createdAt = habit.createdAt.slice(0, 10);
    return createdAt < earliest ? createdAt : earliest;
  }, habits[0].createdAt.slice(0, 10));
  const completedByDate = new Set(
    logs
      .filter((log) => log.completed)
      .map((log) => `${log.date}:${log.habitId}`),
  );
  const end = new Date(`${asOf}T12:00:00`);
  let best = 0;
  let current = 0;

  for (
    let cursor = new Date(`${startsAt}T12:00:00`);
    cursor <= end;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const date = localDate(cursor);
    if (restPeriodFor(restPeriods, date)) continue;
    const scheduled = scheduledHabitsForDate(habits, cursor);
    const completed =
      scheduled.length > 0 &&
      scheduled.every((habit) => completedByDate.has(`${date}:${habit.id}`));

    if (!completed) {
      current = 0;
      continue;
    }

    current += 1;
    best = Math.max(best, current);
  }

  return best;
}

export type HabitDayStatus = "done" | "missed" | "off" | "pending" | "future";

export interface HabitMonthRow {
  habit: Habit;
  days: { date: string; status: HabitDayStatus }[];
  /** Compliance of the month so far; undefined when no day counted yet. */
  percentage?: number;
}

/**
 * One row per habit and one column per day of `monthKey` (YYYY-MM). Days that
 * weren't scheduled, were paused or precede the habit are "off". Habits
 * measured "N times per week" without fixed days have no missed days: their
 * percentage compares the times done with the share of the weekly target.
 */
export function habitMonthGrid(
  habits: Habit[],
  logs: HabitLog[],
  monthKey: string,
  asOf: string,
  restPeriods: RestPeriod[] = [],
): HabitMonthRow[] {
  const [year, month] = monthKey.split("-").map(Number);
  const dates = Array.from(
    { length: new Date(year, month, 0).getDate() },
    (_, index) => new Date(year, month - 1, index + 1, 12),
  );
  const completed = new Set(
    logs
      .filter((log) => log.completed && log.date.startsWith(monthKey))
      .map((log) => `${log.date}:${log.habitId}`),
  );
  return habits.map((habit) => {
    const flexible =
      habit.frequency === "weekly-count" && !habit.daysOfWeek?.length;
    let eligible = 0;
    let done = 0;
    const days = dates.map((day) => {
      const date = localDate(day);
      const counts =
        scheduledHabitsForDate([habit], day, restPeriods).length > 0;
      let status: HabitDayStatus;
      if (date > asOf) status = "future";
      else if (!counts) status = "off";
      else if (completed.has(`${date}:${habit.id}`)) status = "done";
      else if (date === asOf) status = "pending";
      else status = flexible ? "off" : "missed";
      if (status === "done") done += 1;
      if (counts && status !== "future" && status !== "pending") eligible += 1;
      return { date, status };
    });
    const expected = flexible
      ? Math.max(1, Math.round((eligible * (habit.weeklyTarget ?? 1)) / 7))
      : eligible;
    return {
      habit,
      days,
      percentage: eligible
        ? Math.min(100, Math.round((done / expected) * 100))
        : undefined,
    };
  });
}
