import { useState } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { createId } from "../db";
import type { GoalTask } from "../domain";
import { isImageDataUrl, readGoalImage } from "../goalImage";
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

export function GoalImageField({
  locale,
  value,
  onChange,
}: {
  locale: Locale;
  value?: string;
  onChange: (value?: string) => void;
}) {
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="goal-image-field">
      {isImageDataUrl(value) && <img src={value} alt="" />}
      <div className="toolbar-actions">
        <label className="ghost goal-image-button" aria-busy={busy}>
          <ImagePlus aria-hidden="true" />
          {tx(locale, value ? "changePhoto" : "addPhoto")}
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={async (event) => {
              const input = event.target;
              const file = input.files?.[0];
              if (!file) return;
              setBusy(true);
              setError(false);
              try {
                onChange(await readGoalImage(file));
              } catch {
                setError(true);
              } finally {
                setBusy(false);
                input.value = "";
              }
            }}
          />
        </label>
        {value && (
          <button
            type="button"
            className="text-button"
            onClick={() => onChange(undefined)}
          >
            {tx(locale, "removePhoto")}
          </button>
        )}
      </div>
      {error && (
        <p className="field-error" role="alert">
          {tx(locale, "photoError")}
        </p>
      )}
    </div>
  );
}
