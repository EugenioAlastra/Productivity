import { confirmAction } from "../components/confirmAction";
import { db } from "../db";
import type { GoalTask, Project } from "../domain";
import { finishesGoal } from "../goalTasks";
import { tx, txf } from "../i18n/copy";
import type { Locale } from "./shared";
import { runWithUndo } from "./undo";

export function completeGoal(goal: Project) {
  return db.projects.update(goal.id, {
    completed: true,
    completedAt: new Date().toISOString(),
    progressOverride: 100,
    progressBeforeCompletion: goal.progressOverride ?? 0,
  });
}

function reopenChanges(goal: Project) {
  return {
    completed: false,
    completedAt: undefined,
    progressOverride: goal.progressBeforeCompletion ?? 0,
    progressBeforeCompletion: undefined,
  };
}

export function reopenGoal(locale: Locale, goal: Project) {
  return runWithUndo(locale, tx(locale, "goalReopenedToast"), async () => {
    await db.projects.update(goal.id, reopenChanges(goal));
    return () => db.projects.put(goal);
  });
}

/**
 * Ticks or unticks a step. Finishing the last one only proposes completing the
 * goal; unticking a step of a completed goal reopens it, with undo.
 */
export async function toggleGoalTask(locale: Locale, task: GoalTask) {
  const goal = await db.projects.get(task.projectId);
  const siblings = await db.goalTasks
    .where("projectId")
    .equals(task.projectId)
    .toArray();
  if (task.completed) {
    const untick = () =>
      db.goalTasks.update(task.id, { completed: false, completedAt: undefined });
    if (!goal?.completed) {
      await untick();
      return;
    }
    await runWithUndo(locale, tx(locale, "goalReopenedToast"), async () => {
      await db.transaction("rw", db.goalTasks, db.projects, async () => {
        await untick();
        await db.projects.update(goal.id, reopenChanges(goal));
      });
      return () =>
        db.transaction("rw", db.goalTasks, db.projects, async () => {
          await db.goalTasks.put(task);
          await db.projects.put(goal);
        });
    });
    return;
  }
  await db.goalTasks.update(task.id, {
    completed: true,
    completedAt: new Date().toISOString(),
  });
  if (
    goal &&
    finishesGoal(goal, siblings, task.id) &&
    (await confirmAction({
      message: txf(locale, "completeGoalQuestion", { name: goal.name }),
      confirmLabel: tx(locale, "completeGoalConfirm"),
    }))
  )
    await completeGoal(goal);
}
