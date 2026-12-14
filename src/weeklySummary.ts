import {
  type Area,
  type FinancialTransaction,
  type Habit,
  type HabitLog,
  type Project,
  type RestPeriod,
  localDate,
} from "./domain";
import { habitCompletionHistory } from "./habitAnalytics";

export interface WeekWindow {
  startsAt: string;
  endsAt: string;
}

export interface AreaWeek {
  areaId: string;
  name: string;
  /** null when the area had no scheduled habits that week. */
  habitRate: number | null;
  previousHabitRate: number | null;
  goalsCompleted: number;
}

export interface WeeklySummary {
  week: WeekWindow;
  previousWeek: WeekWindow;
  habitRate: number | null;
  previousHabitRate: number | null;
  restDays: number;
  bestDay?: { date: string; percentage: number };
  goalsCompleted: Project[];
  expenseMinor: number;
  previousExpenseMinor: number;
  incomeMinor: number;
  areas: AreaWeek[];
  /** Area that needs attention: lowest habit rate without goals completed. */
  focusArea?: AreaWeek;
}

function shift(date: string, days: number) {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + days);
  return localDate(value);
}

/** Last seven days ending today, and the seven before. */
export function weekWindows(today: string): [WeekWindow, WeekWindow] {
  const week = { startsAt: shift(today, -6), endsAt: today };
  const previousWeek = { startsAt: shift(today, -13), endsAt: shift(today, -7) };
  return [week, previousWeek];
}

function habitRate(
  habits: Habit[],
  logs: HabitLog[],
  window: WeekWindow,
  restPeriods: RestPeriod[],
) {
  const points = habitCompletionHistory(
    habits,
    logs,
    window.startsAt,
    window.endsAt,
    window.endsAt,
    restPeriods,
  );
  const scheduled = points.reduce((sum, point) => sum + point.scheduled, 0);
  const completed = points.reduce((sum, point) => sum + point.completed, 0);
  return {
    points,
    rate: scheduled ? Math.round((completed / scheduled) * 100) : null,
  };
}

function inWindow(value: string | undefined, window: WeekWindow) {
  if (!value) return false;
  const date = value.slice(0, 10);
  return date >= window.startsAt && date <= window.endsAt;
}

export function weeklySummary(input: {
  today: string;
  areas: Area[];
  habits: Habit[];
  logs: HabitLog[];
  restPeriods: RestPeriod[];
  projects: Project[];
  transactions: FinancialTransaction[];
  currency: string;
}): WeeklySummary {
  const [week, previousWeek] = weekWindows(input.today);
  const current = habitRate(input.habits, input.logs, week, input.restPeriods);
  const previous = habitRate(
    input.habits,
    input.logs,
    previousWeek,
    input.restPeriods,
  );
  const bestPoint = current.points
    .filter((point) => point.scheduled > 0)
    .sort((a, b) => b.percentage - a.percentage || b.date.localeCompare(a.date))[0];
  const goalsCompleted = input.projects.filter(
    (project) => project.completed && inWindow(project.completedAt, week),
  );
  const money = input.transactions.filter(
    (item) => item.currency === input.currency,
  );
  const sum = (type: "income" | "expense", window: WeekWindow) =>
    money
      .filter((item) => item.type === type && inWindow(item.date, window))
      .reduce((total, item) => total + item.amountMinor, 0);
  const areas: AreaWeek[] = input.areas.map((area) => {
    const areaHabits = input.habits.filter((habit) => habit.areaId === area.id);
    return {
      areaId: area.id,
      name: area.name,
      habitRate: habitRate(areaHabits, input.logs, week, input.restPeriods).rate,
      previousHabitRate: habitRate(
        areaHabits,
        input.logs,
        previousWeek,
        input.restPeriods,
      ).rate,
      goalsCompleted: goalsCompleted.filter((goal) => goal.areaId === area.id)
        .length,
    };
  });
  const focusArea = areas
    .filter((area) => area.habitRate !== null && area.goalsCompleted === 0)
    .sort((a, b) => (a.habitRate ?? 0) - (b.habitRate ?? 0))[0];
  return {
    week,
    previousWeek,
    habitRate: current.rate,
    previousHabitRate: previous.rate,
    restDays: current.points.filter((point) => point.rest).length,
    bestDay: bestPoint
      ? { date: bestPoint.date, percentage: Math.round(bestPoint.percentage) }
      : undefined,
    goalsCompleted,
    expenseMinor: sum("expense", week),
    previousExpenseMinor: sum("expense", previousWeek),
    incomeMinor: sum("income", week),
    areas,
    focusArea: focusArea && (focusArea.habitRate ?? 100) < 80 ? focusArea : undefined,
  };
}
