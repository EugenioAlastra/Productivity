import type { HabitLog } from "./domain";

export interface HabitLogIndex {
  /** First stored record of a habit on a day. */
  log: (habitId: string, date: string) => HabitLog | undefined;
  completed: (habitId: string, date: string) => boolean;
}

interface Entry {
  first: HabitLog;
  completed: boolean;
}

const cache = new WeakMap<HabitLog[], HabitLogIndex>();

/**
 * Looks records up by habit and day without walking the whole history.
 * Built once per list: lists read from the database are never modified, each
 * change produces a new one.
 */
export function habitLogIndex(logs: HabitLog[]): HabitLogIndex {
  const known = cache.get(logs);
  if (known) return known;
  const byHabit = new Map<string, Map<string, Entry>>();
  for (const log of logs) {
    let days = byHabit.get(log.habitId);
    if (!days) byHabit.set(log.habitId, (days = new Map()));
    const entry = days.get(log.date);
    if (!entry) days.set(log.date, { first: log, completed: log.completed });
    else if (log.completed) entry.completed = true;
  }
  const index: HabitLogIndex = {
    log: (habitId, date) => byHabit.get(habitId)?.get(date)?.first,
    completed: (habitId, date) =>
      byHabit.get(habitId)?.get(date)?.completed ?? false,
  };
  cache.set(logs, index);
  return index;
}
