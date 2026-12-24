import { Plus, Trash2 } from "lucide-react";
import { createId } from "../db";
import type { GoalTask } from "../domain";
import { validTask } from "../goalTasks";
import type { Locale } from "../app/shared";
import { formatDisplayDate } from "../dates";
import { tx } from "../i18n/copy";
import { DateInput } from "./ui";

/** Steps of a goal inside its form. Nothing is stored until the form is saved. */
export function GoalTasksEditor({
  locale,
  goalId,
  endDate,
  today,
  tasks,
  onChange,
}: {
  locale: Locale;
  goalId: string;
  endDate: string;
  today: string;
  tasks: GoalTask[];
  onChange: (tasks: GoalTask[]) => void;
}) {
  const update = (id: string, changes: Partial<GoalTask>) =>
    onChange(
      tasks.map((task) => (task.id === id ? { ...task, ...changes } : task)),
    );
  return (
    <fieldset className="goal-tasks-editor">
      <legend>{tx(locale, "goalTasksOptional")}</legend>
      <small>{tx(locale, "goalTasksHelp")}</small>
      {tasks.map((task, index) => (
        <div className="goal-task-row" key={task.id}>
          <input
            required
            autoFocus={!task.name}
            aria-label={`${tx(locale, "taskLabel")} ${index + 1}`}
            placeholder={tx(locale, "taskPlaceholder")}
            value={task.name}
            onChange={(event) => update(task.id, { name: event.target.value })}
          />
          <DateInput
            value={task.date}
            onChange={(date) => update(task.id, { date })}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={`${tx(locale, "remove")}: ${task.name || `${tx(locale, "taskLabel")} ${index + 1}`}`}
            onClick={() => onChange(tasks.filter((item) => item.id !== task.id))}
          >
            <Trash2 />
          </button>
          {task.name.trim() && !validTask(task, endDate) && (
            <p className="field-error" role="alert">
              {tx(locale, "taskDateLimit")} {formatDisplayDate(endDate)}
            </p>
          )}
        </div>
      ))}
      <button
        type="button"
        className="ghost"
        onClick={() =>
          onChange([
            ...tasks,
            {
              id: createId(),
              projectId: goalId,
              name: "",
              date: today <= endDate ? today : endDate,
              completed: false,
              createdAt: new Date().toISOString(),
            },
          ])
        }
      >
        <Plus />
        {tx(locale, "addTask")}
      </button>
    </fieldset>
  );
}
