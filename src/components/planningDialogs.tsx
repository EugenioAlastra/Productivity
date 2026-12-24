import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Archive, Trash2 } from "lucide-react";
import { createId, db } from "../db";
import {
  type Area,
  type CoverImage,
  type GoalTask,
  type Habit,
  type HabitKind,
  type Project,
  type RestReason,
  localDate,
  quarterFor,
} from "../domain";
import { localizedAreaName, restReasonLabel } from "../app/format";
import { type Locale, colors, rebalanceGoalWeights } from "../app/shared";
import { DateInput, Modal } from "./ui";
import { coverFrame } from "../coverFrame";
import { CoverImageField } from "./CoverImageField";
import { GoalTasksEditor } from "./GoalTasksEditor";
import { tasksOfGoal, validTask } from "../goalTasks";
import { tx } from "../i18n/copy";
import { runWithUndo } from "../app/undo";

interface AreaDialogProps {
  locale: Locale;
  existing?: Area;
  quarterId: string;
  onClose: () => void;
}
/** Loads the area's photo before showing its form. */
export function AreaDialog(props: AreaDialogProps) {
  const areaId = props.existing?.id;
  const cover = useLiveQuery(
    async () => ({
      image: areaId ? await db.areaImages.get(areaId) : undefined,
    }),
    [areaId],
  );
  return cover ? <AreaForm {...props} stored={cover.image} /> : null;
}
function AreaForm({
  locale,
  existing,
  quarterId,
  onClose,
  stored,
}: AreaDialogProps & { stored?: CoverImage }) {
  const [image, setImage] = useState(stored?.dataUrl);
  const [frame, setFrame] = useState(() => coverFrame(stored));
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [desiredState, setDesiredState] = useState(
    existing?.desiredState ?? "",
  );
  const [color, setColor] = useState(existing?.color ?? colors[0]);
  const remove = async () => {
    if (!existing) return;
    onClose();
    await runWithUndo(locale, tx(locale, "areaArchivedToast"), async () => {
      await db.areas.update(existing.id, {
        archived: true,
        archivedAt: new Date().toISOString(),
      });
      return () =>
        db.areas.update(existing.id, { archived: false, archivedAt: undefined });
    });
  };
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const now = new Date().toISOString();
          const id = existing?.id ?? createId();
          await db.areas.put({
            id,
            quarterId,
            year: existing?.year ?? Number(quarterId.slice(0, 4)),
            name: name.trim(),
            description: description.trim() || undefined,
            desiredState: desiredState.trim(),
            color,
            archived: false,
            createdAt: existing?.createdAt ?? now,
          });
          const before = coverFrame(stored);
          const changed =
            image !== stored?.dataUrl ||
            frame.x !== before.x ||
            frame.y !== before.y ||
            frame.zoom !== before.zoom;
          if (image && changed)
            await db.areaImages.put({
              id,
              dataUrl: image,
              ...frame,
              updatedAt: now,
            });
          else if (!image && stored) await db.areaImages.delete(id);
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
        <CoverImageField
          locale={locale}
          title={name}
          value={image}
          frame={frame}
          onChange={setImage}
          onFrame={setFrame}
        />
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
interface GoalDialogProps {
  locale: Locale;
  areaId: string;
  existing?: Project;
  quarter: ReturnType<typeof quarterFor>;
  onClose: () => void;
}
/** Loads the goal's tasks before showing its form. */
export function GoalDialog(props: GoalDialogProps) {
  const goalId = props.existing?.id;
  const tasks = useLiveQuery(
    async () =>
      goalId
        ? tasksOfGoal(
            await db.goalTasks.where("projectId").equals(goalId).toArray(),
            goalId,
          )
        : [],
    [goalId],
  );
  return tasks ? <GoalForm {...props} storedTasks={tasks} /> : null;
}
function GoalForm({
  locale,
  areaId,
  existing,
  quarter,
  onClose,
  storedTasks,
}: GoalDialogProps & { storedTasks: GoalTask[] }) {
  const [goalId] = useState(() => existing?.id ?? createId());
  const [tasks, setTasks] = useState(storedTasks);
  const [initialTaskIds] = useState(() => storedTasks.map((task) => task.id));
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
  const valid = validDate && tasks.every((task) => validTask(task, endDate));
  const saveTasks = async () => {
    const kept = new Set(tasks.map((task) => task.id));
    await db.goalTasks.bulkDelete(initialTaskIds.filter((id) => !kept.has(id)));
    for (const task of tasks) {
      const name = task.name.trim();
      // A step ticked or synced meanwhile keeps its state.
      if (!(await db.goalTasks.update(task.id, { name, date: task.date })))
        if (!(await db.goalTasks.get(task.id)))
          await db.goalTasks.put({ ...task, name });
    }
  };
  const remove = async () => {
    if (!existing) return;
    onClose();
    await runWithUndo(locale, tx(locale, "goalRemovedToast"), async () => {
      const siblings = await db.projects
        .where("areaId")
        .equals(areaId)
        .toArray();
      const linkedHabits = await db.habits
        .where("projectId")
        .equals(existing.id)
        .toArray();
      const image = await db.goalImages.get(existing.id);
      const goalTasks = await db.goalTasks
        .where("projectId")
        .equals(existing.id)
        .toArray();
      await db.projects.delete(existing.id);
      await db.goalTasks.bulkDelete(goalTasks.map((task) => task.id));
      await db.goalImages.delete(existing.id);
      await db.habits
        .where("projectId")
        .equals(existing.id)
        .modify({ projectId: undefined });
      await rebalanceGoalWeights(areaId, quarter.id);
      return async () => {
        await db.projects.bulkPut(siblings);
        await db.habits.bulkPut(linkedHabits);
        await db.goalTasks.bulkPut(goalTasks);
        if (image) await db.goalImages.put(image);
      };
    });
  };
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!valid) return;
          await db.projects.put({
            id: goalId,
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
          await saveTasks();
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
        <GoalTasksEditor
          locale={locale}
          goalId={goalId}
          endDate={endDate}
          today={localDate(new Date())}
          tasks={tasks}
          onChange={setTasks}
        />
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
          <button className="primary" disabled={!valid}>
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
  const [kind, setKind] = useState<HabitKind>(existing?.kind ?? "check");
  const [target, setTarget] = useState(existing?.target?.toString() ?? "");
  const [unit, setUnit] = useState(existing?.unit ?? "");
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
            kind: kind === "check" ? undefined : kind,
            target: kind === "check" ? undefined : Number(target),
            unit: kind === "check" ? undefined : unit.trim() || undefined,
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
          {tx(locale, "habitKind")}
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as HabitKind)}
          >
            <option value="check">{tx(locale, "habitKindCheck")}</option>
            <option value="quantity">{tx(locale, "habitKindQuantity")}</option>
            <option value="reduce">{tx(locale, "habitKindReduce")}</option>
          </select>
        </label>
        {kind !== "check" && (
          <div className="habit-target-fields">
            <label>
              {tx(locale, kind === "quantity" ? "dailyGoal" : "dailyLimit")}
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                required
                value={target}
                onChange={(event) => setTarget(event.target.value)}
              />
            </label>
            <label>
              {tx(locale, "unit")}
              <input
                value={unit}
                maxLength={24}
                placeholder={tx(locale, "unitPlaceholder")}
                onChange={(event) => setUnit(event.target.value)}
              />
            </label>
          </div>
        )}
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
              onClick={() => {
                onClose();
                void runWithUndo(
                  locale,
                  tx(locale, "habitRemovedToast"),
                  async () => {
                    const habitLogs = await db.habitLogs
                      .where("habitId")
                      .equals(existing.id)
                      .toArray();
                    await db.transaction(
                      "rw",
                      [db.habits, db.habitLogs],
                      async () => {
                        await db.habitLogs
                          .where("habitId")
                          .equals(existing.id)
                          .delete();
                        await db.habits.update(existing.id, { archived: true });
                      },
                    );
                    return () =>
                      db.transaction("rw", [db.habits, db.habitLogs], async () => {
                        await db.habits.update(existing.id, { archived: false });
                        await db.habitLogs.bulkPut(habitLogs);
                      });
                  },
                );
              }}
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
const REST_REASONS: RestReason[] = ["rest", "travel", "sick", "exams", "other"];
export function RestPeriodDialog({
  locale,
  onClose,
}: {
  locale: Locale;
  onClose: () => void;
}) {
  const today = localDate(new Date());
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [reason, setReason] = useState<RestReason>("rest");
  const [note, setNote] = useState("");
  const valid = startDate <= endDate;
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!valid) return;
          await db.restPeriods.put({
            id: createId(),
            startDate,
            endDate,
            reason,
            note: note.trim() || undefined,
            createdAt: new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{tx(locale, "pauseHabits")}</h2>
        <p className="dialog-help">{tx(locale, "pauseHabitsHelp")}</p>
        <fieldset className="choice-chips">
          <legend>{tx(locale, "restReason")}</legend>
          {REST_REASONS.map((value) => (
            <button
              type="button"
              key={value}
              className={reason === value ? "active" : ""}
              aria-pressed={reason === value}
              onClick={() => setReason(value)}
            >
              {restReasonLabel(locale, value)}
            </button>
          ))}
        </fieldset>
        <div className="habit-target-fields">
          <label>
            {tx(locale, "from")}
            <DateInput value={startDate} onChange={setStartDate} />
          </label>
          <label>
            {tx(locale, "to")}
            <DateInput value={endDate} onChange={setEndDate} />
          </label>
        </div>
        {!valid && <small className="form-error">{tx(locale, "invalidRange")}</small>}
        <label>
          {tx(locale, "noteOptional")}
          <input value={note} maxLength={80} onChange={(event) => setNote(event.target.value)} />
        </label>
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
