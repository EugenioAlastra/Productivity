import type { FinancialTransaction, Habit, Project } from "./domain";

export type NextAction =
  | { kind: "createArea" }
  | { kind: "createHabit" }
  | { kind: "createGoal" }
  | { kind: "pendingHabits"; count: number; names: string[] }
  | { kind: "overdueGoal"; goalId: string; name: string; days: number }
  | { kind: "goalDueSoon"; goalId: string; name: string; days: number }
  | { kind: "logMoney"; days: number }
  | { kind: "allDone" };

export interface NextActionInput {
  today: string;
  areasCount: number;
  habits: Habit[];
  /** Habits scheduled today that are still pending (empty on rest days). */
  pendingHabits: Habit[];
  goals: Project[];
  transactions: FinancialTransaction[];
}

function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) /
      86_400_000,
  );
}

/**
 * The few most useful things to do now, most urgent first. Pure: it only
 * suggests, every action still needs the user's tap.
 */
export function nextActions(input: NextActionInput, limit = 3): NextAction[] {
  const { today } = input;
  if (!input.areasCount) return [{ kind: "createArea" }];
  const actions: NextAction[] = [];
  const openGoals = input.goals.filter((goal) => !goal.completed && !goal.archived);
  const overdue = openGoals
    .filter((goal) => goal.endDate < today)
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
  for (const goal of overdue.slice(0, 1))
    actions.push({
      kind: "overdueGoal",
      goalId: goal.id,
      name: goal.name,
      days: daysBetween(goal.endDate, today),
    });
  if (input.pendingHabits.length)
    actions.push({
      kind: "pendingHabits",
      count: input.pendingHabits.length,
      names: input.pendingHabits.slice(0, 3).map((habit) => habit.name),
    });
  const dueSoon = openGoals
    .filter((goal) => goal.endDate >= today && daysBetween(today, goal.endDate) <= 7)
    .sort((a, b) => a.endDate.localeCompare(b.endDate));
  for (const goal of dueSoon.slice(0, 1))
    actions.push({
      kind: "goalDueSoon",
      goalId: goal.id,
      name: goal.name,
      days: daysBetween(today, goal.endDate),
    });
  if (!input.habits.length) actions.push({ kind: "createHabit" });
  if (!openGoals.length && !input.goals.some((goal) => goal.completed))
    actions.push({ kind: "createGoal" });
  const lastMovement = input.transactions.reduce<string | undefined>(
    (latest, item) => (!latest || item.date > latest ? item.date : latest),
    undefined,
  );
  const quietDays = lastMovement ? daysBetween(lastMovement, today) : undefined;
  if (quietDays === undefined || quietDays >= 3)
    actions.push({ kind: "logMoney", days: quietDays ?? 0 });
  return actions.length ? actions.slice(0, limit) : [{ kind: "allDone" }];
}
