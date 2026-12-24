import type { Area, GoalTask, Project } from "./domain";

export interface GoalTaskCounts {
  done: number;
  total: number;
}

export function tasksOfGoal(tasks: GoalTask[], goalId: string) {
  return tasks
    .filter((task) => task.projectId === goalId)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
    );
}

export function goalTaskCounts(goalTasks: GoalTask[]): GoalTaskCounts {
  return {
    done: goalTasks.filter((task) => task.completed).length,
    total: goalTasks.length,
  };
}

/**
 * Progress shown on a goal. It is never typed by hand: a completed goal is
 * 100%, a goal with tasks advances with them and one without tasks is simply
 * complete or incomplete.
 */
export function goalProgress(goal: Project, goalTasks: GoalTask[]) {
  if (goal.completed) return 100;
  const { done, total } = goalTaskCounts(goalTasks);
  return total ? Math.round((done / total) * 100) : 0;
}

/** Ticking this task finishes the last open step of a goal still in progress. */
export function finishesGoal(
  goal: Project,
  goalTasks: GoalTask[],
  taskId: string,
) {
  return (
    !goal.completed &&
    goalTasks.some((task) => task.id === taskId) &&
    goalTasks.every((task) => task.completed || task.id === taskId)
  );
}

export interface TaskEntry {
  task: GoalTask;
  goal: Project;
  area: Area;
}

export interface TaskBoard {
  overdue: TaskEntry[];
  today: TaskEntry[];
  upcoming: TaskEntry[];
  completed: TaskEntry[];
}

/**
 * Tasks panel. Only tasks of active goals in active areas appear; the ones left
 * open in a goal that was already completed are no longer pending.
 */
export function taskBoard(
  tasks: GoalTask[],
  goals: Project[],
  areas: Area[],
  today: string,
): TaskBoard {
  const goalById = new Map(
    goals.filter((goal) => !goal.archived).map((goal) => [goal.id, goal]),
  );
  const areaById = new Map(
    areas.filter((area) => !area.archived).map((area) => [area.id, area]),
  );
  const board: TaskBoard = { overdue: [], today: [], upcoming: [], completed: [] };
  for (const task of tasks) {
    const goal = goalById.get(task.projectId);
    const area = goal && areaById.get(goal.areaId);
    if (!goal || !area) continue;
    const entry = { task, goal, area };
    if (task.completed) board.completed.push(entry);
    else if (goal.completed) continue;
    else if (task.date < today) board.overdue.push(entry);
    else if (task.date === today) board.today.push(entry);
    else board.upcoming.push(entry);
  }
  const byDate = (a: TaskEntry, b: TaskEntry) =>
    a.task.date.localeCompare(b.task.date) ||
    a.task.createdAt.localeCompare(b.task.createdAt);
  board.overdue.sort(byDate);
  board.today.sort(byDate);
  board.upcoming.sort(byDate);
  board.completed.sort((a, b) =>
    (b.task.completedAt ?? "").localeCompare(a.task.completedAt ?? ""),
  );
  return board;
}

/** A task has a name and a day that doesn't go past its goal's deadline. */
export function validTask(
  task: Pick<GoalTask, "name" | "date">,
  goalEndDate: string,
) {
  return Boolean(task.name.trim()) && task.date <= goalEndDate;
}
