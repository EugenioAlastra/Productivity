import { isHabitScheduled, localDate, type Habit, type HabitLog } from "./domain";

export interface HabitHistoryPoint {
  date: string;
  completed: number;
  scheduled: number;
  percentage: number;
}

export function habitCompletionHistory(
  habits: Habit[],
  logs: HabitLog[],
  startsAt: string,
  endsAt: string,
): HabitHistoryPoint[] {
  const points: HabitHistoryPoint[] = [];
  const end = new Date(`${endsAt}T12:00:00`);
  for (
    let cursor = new Date(`${startsAt}T12:00:00`);
    cursor <= end;
    cursor.setDate(cursor.getDate() + 1)
  ) {
    const date = localDate(cursor);
    const scheduledHabits = habits.filter(
      (habit) =>
        !habit.archived &&
        habit.createdAt.slice(0, 10) <= date &&
        isHabitScheduled(habit, cursor),
    );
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
