import { useState } from "react";
import { CalendarDays, Check } from "lucide-react";
import { db } from "../db";
import type { Area, GoalTask, Project } from "../domain";
import { type TaskEntry, taskBoard } from "../goalTasks";
import { formatDisplayDate } from "../dates";
import { localizedAreaName } from "../app/format";
import { toggleGoalTask } from "../app/goalActions";
import { type Locale, useCurrentLocalDate } from "../app/shared";
import { DateInput, Empty, Modal } from "../components/ui";
import { type CopyKey, tx } from "../i18n/copy";

export function TasksPage({
  locale,
  areas,
  projects,
  tasks,
  onGoals,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  tasks: GoalTask[];
  onGoals: () => void;
}) {
  const today = useCurrentLocalDate();
  const [moving, setMoving] = useState<TaskEntry>();
  const board = taskBoard(tasks, projects, areas, today);
  const groups: { key: keyof typeof board; title: CopyKey }[] = [
    { key: "overdue", title: "tasksOverdue" },
    { key: "today", title: "today" },
    { key: "upcoming", title: "tasksUpcoming" },
  ];
  const pending = groups.filter(({ key }) => board[key].length);
  const card = (entry: TaskEntry) => (
    <TaskCard
      key={entry.task.id}
      locale={locale}
      entry={entry}
      onMove={() => setMoving(entry)}
    />
  );
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{tx(locale, "tasksEyebrow")}</p>
          <h1>{tx(locale, "tasks")}</h1>
          <p>{tx(locale, "tasksHelp")}</p>
        </div>
      </header>
      {pending.map(({ key, title }) => (
        <section className={`task-group ${key}`} key={key}>
          <h2>
            {tx(locale, title)} <small>{board[key].length}</small>
          </h2>
          <ul className="task-list">{board[key].map(card)}</ul>
        </section>
      ))}
      {!pending.length && (
        <section className="panel">
          <Empty
            text={tx(
              locale,
              board.completed.length ? "tasksAllDone" : "tasksEmpty",
            )}
            action={tx(locale, "viewGoals")}
            onAction={onGoals}
          />
        </section>
      )}
      {board.completed.length > 0 && (
        <details className="task-group completed">
          <summary>
            {tx(locale, "tasksCompleted")} ({board.completed.length})
          </summary>
          <ul className="task-list">{board.completed.map(card)}</ul>
        </details>
      )}
      {moving && (
        <MoveTaskDialog
          locale={locale}
          entry={moving}
          onClose={() => setMoving(undefined)}
        />
      )}
    </>
  );
}

function TaskCard({
  locale,
  entry: { task, goal, area },
  onMove,
}: {
  locale: Locale;
  entry: TaskEntry;
  onMove: () => void;
}) {
  return (
    <li className={`task-card${task.completed ? " done" : ""}`}>
      <button
        type="button"
        className="task-check"
        aria-pressed={task.completed}
        onClick={() => void toggleGoalTask(locale, task)}
      >
        <span className="check-button">{task.completed && <Check />}</span>
        <strong>{task.name}</strong>
      </button>
      <div className="task-meta">
        <span className="task-area">
          <i style={{ background: area.color }} aria-hidden="true" />
          {localizedAreaName(area.name, locale)}
        </span>
        <span className="task-goal">{goal.name}</span>
        {task.completed ? (
          <span className="task-date">{formatDisplayDate(task.date)}</span>
        ) : (
          <button
            type="button"
            className="task-date"
            aria-label={`${tx(locale, "changeTaskDay")}: ${task.name}, ${formatDisplayDate(task.date)}`}
            onClick={onMove}
          >
            <CalendarDays aria-hidden="true" />
            {formatDisplayDate(task.date)}
          </button>
        )}
      </div>
    </li>
  );
}

function MoveTaskDialog({
  locale,
  entry: { task, goal },
  onClose,
}: {
  locale: Locale;
  entry: TaskEntry;
  onClose: () => void;
}) {
  const [date, setDate] = useState(task.date);
  const valid = date <= goal.endDate;
  return (
    <Modal onClose={onClose} initialFocus="dialog">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!valid) return;
          void db.goalTasks.update(task.id, { date }).then(onClose);
        }}
      >
        <h2>{tx(locale, "changeTaskDay")}</h2>
        <p className="muted-text">{task.name}</p>
        <label>
          {tx(locale, "date")}
          <DateInput value={date} onChange={setDate} />
        </label>
        <small className={valid ? "muted-text" : "field-error"}>
          {tx(locale, "taskDateLimit")} {formatDisplayDate(goal.endDate)}
        </small>
        <footer>
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary" disabled={!valid}>
            {tx(locale, "save")}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
