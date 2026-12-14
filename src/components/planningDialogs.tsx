import { useState } from "react";
import { Archive, Trash2 } from "lucide-react";
import { createId, db } from "../db";
import {
  type Area,
  type Habit,
  type Project,
  localDate,
  quarterFor,
} from "../domain";
import { localizedAreaName } from "../app/format";
import { type Locale, colors, rebalanceGoalWeights } from "../app/shared";
import { DateInput, Modal } from "./ui";
import { tx } from "../i18n/copy";
import { confirmAction } from "./confirmAction";

export function AreaDialog({
  locale,
  existing,
  quarterId,
  onClose,
}: {
  locale: Locale;
  existing?: Area;
  quarterId: string;
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [desiredState, setDesiredState] = useState(
    existing?.desiredState ?? "",
  );
  const [color, setColor] = useState(existing?.color ?? colors[0]);
  const remove = async () => {
    if (
      !existing ||
      !(await confirmAction({
        message: tx(locale, "confirmArchiveArea"),
        confirmLabel: tx(locale, "archive"),
      }))
    )
      return;
    await db.areas.update(existing.id, {
      archived: true,
      archivedAt: new Date().toISOString(),
    });
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const now = new Date().toISOString();
          await db.areas.put({
            id: existing?.id ?? createId(),
            quarterId,
            year: existing?.year ?? Number(quarterId.slice(0, 4)),
            name: name.trim(),
            description: description.trim() || undefined,
            desiredState: desiredState.trim(),
            color,
            archived: false,
            createdAt: existing?.createdAt ?? now,
          });
          onClose();
        }}
      >
        <h2>{tx(locale, existing ? "editArea" : "newArea")}</h2>
        <label>
          {tx(locale, "name")}
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "description")}
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "desiredState")}
          <textarea
            required
            value={desiredState}
            onChange={(event) => setDesiredState(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "color")}
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
          />
        </label>
        <footer>
          {existing && (
            <button
              type="button"
              className="danger-button"
              onClick={() => void remove()}
            >
              <Archive />
              {tx(locale, "archive")}
            </button>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary">{tx(locale, "save")}</button>
        </footer>
      </form>
    </Modal>
  );
}
export function GoalDialog({
  locale,
  areaId,
  existing,
  quarter,
  onClose,
}: {
  locale: Locale;
  areaId: string;
  existing?: Project;
  quarter: ReturnType<typeof quarterFor>;
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [endDate, setEndDate] = useState(
    existing?.endDate ?? localDate(new Date()),
  );
  const [measurable, setMeasurable] = useState(
    existing?.measurableResult ?? "",
  );
  const [criterion, setCriterion] = useState(
    existing?.completionCriteria ?? "",
  );
  const [reason, setReason] = useState(existing?.reason ?? "");
  const validDate = endDate >= quarter.startsAt && endDate <= quarter.endsAt;
  const remove = async () => {
    if (
      !existing ||
      !(await confirmAction({
        message: tx(locale, "confirmRemove"),
        confirmLabel: tx(locale, "remove"),
        danger: true,
      }))
    )
      return;
    await db.projects.delete(existing.id);
    await db.habits
      .where("projectId")
      .equals(existing.id)
      .modify({ projectId: undefined });
    await rebalanceGoalWeights(areaId, quarter.id);
    onClose();
  };
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!validDate) return;
          await db.projects.put({
            id: existing?.id ?? createId(),
            areaId,
            name: name.trim(),
            endDate,
            originalEndDate: existing?.originalEndDate ?? endDate,
            measurableResult: measurable.trim(),
            completionCriteria: criterion.trim(),
            progressOverride: existing?.completed
              ? 100
              : (existing?.progressOverride ?? 0),
            progressBeforeCompletion: existing?.progressBeforeCompletion,
            reason: reason.trim() || undefined,
            completed: existing?.completed ?? false,
            completedAt: existing?.completedAt,
            archived: false,
            quarterIds: [quarter.id],
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          await rebalanceGoalWeights(areaId, quarter.id);
          onClose();
        }}
      >
        <h2>{tx(locale, existing ? "editGoal" : "newGoal")}</h2>
        <label>
          {tx(locale, "name")}
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "deadline")}
          <DateInput value={endDate} onChange={setEndDate} />
        </label>
        {!validDate && (
          <p className="field-error" role="alert">
            {tx(locale, "deadlineWarning")}
          </p>
        )}
        <details>
          <summary>{tx(locale, "details")}</summary>
          <label>
            {tx(locale, "measurable")}
            <input
              value={measurable}
              onChange={(event) => setMeasurable(event.target.value)}
            />
          </label>
          <label>
            {tx(locale, "completionCriterion")}
            <textarea
              value={criterion}
              onChange={(event) => setCriterion(event.target.value)}
            />
          </label>
          <label>
            {tx(locale, "reason")}
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </label>
        </details>
        <footer>
          {existing && (
            <>
              <button
                type="button"
                className="ghost"
                onClick={() =>
                  void db.projects
                    .update(existing.id, { archived: true })
                    .then(() => rebalanceGoalWeights(areaId, quarter.id))
                    .then(onClose)
                }
              >
                <Archive />
                {tx(locale, "archive")}
              </button>
              <button
                type="button"
                className="danger-button"
                onClick={() => void remove()}
              >
                <Trash2 />
                {tx(locale, "remove")}
              </button>
            </>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary" disabled={!validDate}>
            {tx(locale, "save")}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
export function HabitDialog({
  locale,
  areas,
  projects,
  existing,
  onClose,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  existing?: Habit;
  onClose: () => void;
}) {
  const [name, setName] = useState(existing?.name ?? "");
  const [areaId, setAreaId] = useState(existing?.areaId ?? areas[0]?.id ?? "");
  const [projectId, setProjectId] = useState(existing?.projectId ?? "");
  const [frequency, setFrequency] = useState<Habit["frequency"]>(
    existing?.frequency ?? "daily",
  );
  const [weeklyTarget, setWeeklyTarget] = useState(
    existing?.weeklyTarget?.toString() ?? "",
  );
  const weeklyTargetNumber = Number(weeklyTarget);
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>(
    existing?.frequency === "weekly-count" ? (existing.daysOfWeek ?? []) : [],
  );
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const day = index + 1;
    const date = new Date(2026, 7, 3 + index);
    return {
      day: day === 7 ? 0 : day,
      label: new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date),
    };
  });
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          await db.habits.put({
            id: existing?.id ?? createId(),
            name: name.trim(),
            areaId,
            projectId: projectId || undefined,
            frequency,
            weeklyTarget:
              frequency === "weekly-count" ? weeklyTargetNumber : undefined,
            daysOfWeek:
              frequency === "weekdays"
                ? [1, 2, 3, 4, 5]
                : frequency === "weekly-count" && daysOfWeek.length
                  ? daysOfWeek
                  : undefined,
            archived: false,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{tx(locale, existing ? "editHabit" : "newHabit")}</h2>
        <label>
          {tx(locale, "name")}
          <input
            required
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label>
          {tx(locale, "area")}
          <select
            required
            value={areaId}
            onChange={(event) => {
              setAreaId(event.target.value);
              setProjectId("");
            }}
          >
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {localizedAreaName(area.name, locale)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {tx(locale, "linkedGoal")}
          <select
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
          >
            <option value="">{tx(locale, "none")}</option>
            {projects
              .filter((project) => project.areaId === areaId)
              .map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
          </select>
        </label>
        <label>
          {tx(locale, "frequency")}
          <select
            value={frequency}
            onChange={(event) =>
              setFrequency(event.target.value as Habit["frequency"])
            }
          >
            <option value="daily">{tx(locale, "daily")}</option>
            <option value="weekdays">{tx(locale, "weekdays")}</option>
            <option value="weekly-count">{tx(locale, "weekly")}</option>
          </select>
        </label>
        {frequency === "weekly-count" && (
          <label>
            {tx(locale, "timesWeek")}
            <input
              type="number"
              min="1"
              max="7"
              required
              value={weeklyTarget}
              onChange={(event) => {
                const nextValue = event.target.value;
                const nextTarget = Number(nextValue);
                setWeeklyTarget(nextValue);
                if (nextValue && nextTarget >= 1 && nextTarget <= 7) {
                  setDaysOfWeek((current) => current.slice(0, nextTarget));
                }
              }}
            />
          </label>
        )}
        {frequency === "weekly-count" && (
          <fieldset className="weekly-days-field">
            <legend>{tx(locale, "weeklyDays")}</legend>
            <small>{tx(locale, "weeklyDaysHelp")}</small>
            <div className="weekly-days-buttons">
              {weekDays.map(({ day, label }) => {
                const selected = daysOfWeek.includes(day);
                const limitReached =
                  !selected &&
                  (!weeklyTarget ||
                    weeklyTargetNumber < 1 ||
                    weeklyTargetNumber > 7 ||
                    daysOfWeek.length >= weeklyTargetNumber);
                return (
                  <button
                    key={day}
                    type="button"
                    className={selected ? "active" : ""}
                    aria-pressed={selected}
                    disabled={limitReached}
                    onClick={() =>
                      setDaysOfWeek((current) =>
                        selected
                          ? current.filter((value) => value !== day)
                          : [...current, day],
                      )
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        <footer>
          {existing && (
            <button
              type="button"
              className="danger-button"
              onClick={() =>
                void db
                  .transaction("rw", [db.habits, db.habitLogs], async () => {
                    await db.habitLogs
                      .where("habitId")
                      .equals(existing.id)
                      .delete();
                    await db.habits.update(existing.id, { archived: true });
                  })
                  .then(onClose)
              }
            >
              {tx(locale, "remove")}
            </button>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary">{tx(locale, "save")}</button>
        </footer>
      </form>
    </Modal>
  );
}
