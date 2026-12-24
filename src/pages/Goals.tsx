import type React from "react";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Archive,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CirclePlus,
  Target,
  X,
} from "lucide-react";
import { db } from "../db";
import {
  type Area,
  type Project,
  goalCompletionSummary,
  goalsByDateForAreas,
  goalsDueWithin,
  localDate,
  quarterIdForDate,
  quarterFor,
  quartersForYear,
} from "../domain";
import {
  calendarWeekdays,
  daysUntil,
  formatCalendarDate,
  formatCalendarMonth,
  formatDate,
  formatShortDate,
  percent,
  quarterCalendarMonths,
  statusLabel,
} from "../app/format";
import {
  type Locale,
  areaMetric,
  rebalanceGoalWeights,
  useCurrentLocalDate,
} from "../app/shared";
import { AnimatedNumber } from "../components/AnimatedNumber";
import { Empty, Modal, ProgressBar } from "../components/ui";
import { tx, txf } from "../i18n/copy";
import { completeGoal, reopenGoal, toggleGoalTask } from "../app/goalActions";
import { coverFrame, coverStyle } from "../coverFrame";
import { isImageDataUrl } from "../coverImage";
import { goalProgress, goalTaskCounts, tasksOfGoal } from "../goalTasks";

export function GoalsPage({
  locale,
  areas,
  projects,
  onArea,
  onGoal,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  onArea: (area: Area | "new") => void;
  onGoal: (
    areaId: string,
    goal: Project | undefined,
    quarter: ReturnType<typeof quarterFor>,
  ) => void;
}) {
  const current = quarterFor();
  const [year, setYear] = useState(Number(current.id.slice(0, 4)));
  const [q, setQ] = useState(Number(current.id.slice(-1)));
  const [selected, setSelected] = useState<string>();
  const [selectedHorizon, setSelectedHorizon] = useState<7 | 30>();
  const [selectedCalendar, setSelectedCalendar] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<string>();
  const [showArchived, setShowArchived] = useState(false);
  const archivedProjects =
    useLiveQuery(() => db.projects.filter((project) => project.archived).toArray(), []) ??
    [];
  const covers = useLiveQuery(() => db.areaImages.toArray(), []) ?? [];
  const selectedQuarter = quartersForYear(year)[q - 1];
  const today = useCurrentLocalDate();
  const visibleAreas = areas;
  const visibleProjects = projects.filter(
    (project) => quarterIdForDate(project.endDate) === selectedQuarter.id,
  );
  const area = visibleAreas.find((item) => item.id === selected);
  const openHorizon = (horizon: 7 | 30) => {
    window.history.pushState(
      { ...window.history.state, productivityGoalSubsection: { horizon } },
      "",
    );
    setSelected(undefined);
    setSelectedCalendar(false);
    setSelectedHorizon(horizon);
  };
  const openCalendar = () => {
    window.history.pushState(
      { ...window.history.state, productivityGoalSubsection: { calendar: true } },
      "",
    );
    setSelected(undefined);
    setSelectedHorizon(undefined);
    setSelectedCalendar(true);
  };
  const openArea = (areaId: string, goalId?: string) => {
    const goal = goalId ? projects.find((item) => item.id === goalId) : undefined;
    if (goal) {
      const goalQuarter = quarterIdForDate(goal.endDate);
      setYear(Number(goalQuarter.slice(0, 4)));
      setQ(Number(goalQuarter.slice(-1)));
    }
    window.history.pushState(
      {
        ...window.history.state,
        productivityGoalSubsection: {
          horizon: selectedHorizon,
          areaId,
          goalId,
        },
      },
      "",
    );
    setSelectedGoal(goalId);
    setSelectedCalendar(false);
    setSelected(areaId);
  };
  const backFromSubsection = () => {
    if (window.history.state?.productivityGoalSubsection) window.history.back();
    else {
      setSelected(undefined);
      setSelectedHorizon(undefined);
      setSelectedCalendar(false);
    }
  };
  useEffect(() => {
    const restoreSubsection = (event: PopStateEvent) => {
      const subsection = event.state?.productivityGoalSubsection as
        | {
            horizon?: 7 | 30;
            calendar?: boolean;
            areaId?: string;
            goalId?: string;
          }
        | undefined;
      setSelectedHorizon(subsection?.horizon);
      setSelectedCalendar(Boolean(subsection?.calendar));
      setSelectedGoal(subsection?.goalId);
      setSelected(subsection?.areaId);
    };
    window.addEventListener("popstate", restoreSubsection);
    return () => window.removeEventListener("popstate", restoreSubsection);
  }, []);
  if (area)
    return (
      <AreaRoadmap
        locale={locale}
        area={area}
        projects={visibleProjects.filter(
          (project) => project.areaId === area.id,
        )}
        focusGoalId={selectedGoal}
        quarter={selectedQuarter}
        onBack={backFromSubsection}
        onEditArea={() => onArea(area)}
        onGoal={(goal) => onGoal(area.id, goal, selectedQuarter)}
      />
    );
  if (selectedHorizon)
    return (
      <GoalHorizonDetail
        title={tx(locale, selectedHorizon === 7 ? "nextWeek" : "nextMonth")}
        days={selectedHorizon}
        locale={locale}
        today={today}
        areas={visibleAreas}
        projects={projects}
        onGoal={openArea}
        onBack={backFromSubsection}
      />
    );
  if (selectedCalendar)
    return (
      <GoalCalendarDetail
        locale={locale}
        areas={visibleAreas}
        projects={visibleProjects}
        quarter={selectedQuarter}
        onGoal={openArea}
        onBack={backFromSubsection}
      />
    );
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{tx(locale, "direction")}</p>
          <h1>{tx(locale, "areasGoals")}</h1>
        </div>
        <div className="toolbar-actions">
          <button className="ghost" onClick={() => setShowArchived(true)}>
            <Archive />
            {tx(locale, "viewArchivedGoals")}
          </button>
          <button className="primary" onClick={() => onArea("new")}>
            <CirclePlus />
            {tx(locale, "addArea")}
          </button>
        </div>
      </header>
      <QuarterSelector
        locale={locale}
        year={year}
        quarter={q}
        current={current}
        onChange={(nextYear, nextQuarter) => {
          setYear(nextYear);
          setQ(nextQuarter);
          setSelected(undefined);
          setSelectedCalendar(false);
        }}
      />
      <div className="goal-horizon-grid">
        <GoalHorizonEntry
          title={tx(locale, "nextMonth")}
          days={30}
          today={today}
          projects={projects}
          areaIds={visibleAreas.map((area) => area.id)}
          onOpen={() => openHorizon(30)}
        />
        <GoalHorizonEntry
          title={tx(locale, "nextWeek")}
          days={7}
          today={today}
          projects={projects}
          areaIds={visibleAreas.map((area) => area.id)}
          onOpen={() => openHorizon(7)}
        />
        <GoalCalendarEntry
          locale={locale}
          areas={visibleAreas}
          projects={visibleProjects}
          quarter={selectedQuarter}
          onOpen={openCalendar}
        />
      </div>
      <div className="cards-grid compact-cards">
        {visibleAreas.map((item) => {
          const metric = areaMetric(
            item,
            visibleProjects,
            selectedQuarter,
            new Date(),
          );
          const cover = covers.find((image) => image.id === item.id);
          return (
            <button
              className="area-card"
              key={item.id}
              onClick={() => openArea(item.id)}
            >
              {cover && isImageDataUrl(cover.dataUrl) ? (
                <div className="area-cover">
                  <img src={cover.dataUrl} alt="" style={coverStyle(coverFrame(cover))} />
                  <h2>{item.name}</h2>
                </div>
              ) : (
                <h2>{item.name}</h2>
              )}
              <p>{item.desiredState}</p>
              <ProgressBar value={metric.actual} color={item.color} />
              <strong>{percent(metric.actual, locale)}</strong>
              <small className={`area-status ${metric.status}`}>
                {statusLabel(
                  metric.status,
                  locale,
                )}
              </small>
            </button>
          );
        })}
      </div>
      {showArchived && (
        <Modal onClose={() => setShowArchived(false)}>
          <section className="archived-goals-dialog">
            <div className="panel-heading">
              <h2>{tx(locale, "archivedGoals")}</h2>
              <button
                className="ghost"
                onClick={() => setShowArchived(false)}
              >
                {tx(locale, "cancel")}
              </button>
            </div>
            {archivedProjects.length ? (
              <div className="archived-goal-list">
                {archivedProjects.map((goal) => (
                  <article className="managed-row" key={goal.id}>
                    <div>
                      <strong>{goal.name}</strong>
                      <small>{formatDate(goal.endDate, locale)}</small>
                    </div>
                    <button
                      className="primary"
                      onClick={() =>
                        void db.projects
                          .update(goal.id, { archived: false })
                          .then(() =>
                            rebalanceGoalWeights(
                              goal.areaId,
                              goal.quarterIds?.[0],
                            ),
                          )
                      }
                    >
                      {tx(locale, "restore")}
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <Empty text={tx(locale, "noArchivedGoals")} />
            )}
          </section>
        </Modal>
      )}
    </>
  );
}
export function GoalHorizonEntry({
  title,
  days,
  today,
  projects,
  areaIds,
  onOpen,
}: {
  title: string;
  days: number;
  today: string;
  projects: Project[];
  areaIds: Iterable<string>;
  onOpen: () => void;
}) {
  const summary = goalsDueWithin(projects, today, days, areaIds);
  const count = summary.pending.length + summary.upcoming.length;

  return (
    <button
      className="panel goal-horizon-entry"
      type="button"
      aria-label={`${title}: ${count}`}
      onClick={onOpen}
    >
      <span>
        <strong>{title}</strong>
        <small>{count}</small>
      </span>
      <ChevronRight />
    </button>
  );
}
export function GoalCalendarEntry({
  locale,
  areas,
  projects,
  quarter,
  onOpen,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  onOpen: () => void;
}) {
  const grouped = goalsByDateForAreas(
    projects,
    areas.map((area) => area.id),
    quarter.startsAt,
    quarter.endsAt,
  );
  const count = [...grouped.values()].reduce(
    (total, goals) => total + goals.length,
    0,
  );

  return (
    <button
      className="panel goal-horizon-entry global-goal-calendar-entry"
      type="button"
      aria-label={`${tx(locale, "calendar")}: ${count}`}
      onClick={onOpen}
    >
      <span>
        <strong>{tx(locale, "calendar")}</strong>
        <small>{count}</small>
      </span>
      <CalendarDays />
    </button>
  );
}
export function GoalCalendarDetail({
  locale,
  areas,
  projects,
  quarter,
  onGoal,
  onBack,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  onGoal: (areaId: string, goalId: string) => void;
  onBack: () => void;
}) {
  return (
    <>
      <div className="toolbar-actions">
        <button className="ghost" onClick={onBack}>
          <ChevronLeft />
          {tx(locale, "areasGoals")}
        </button>
      </div>
      <QuarterGoalCalendar
        locale={locale}
        areas={areas}
        projects={projects}
        quarter={quarter}
        calendarId={`goal-calendar-all-${quarter.id}`}
        eyebrow={tx(locale, "allAreas")}
        groupByArea
        globalView
        onGoal={onGoal}
      />
    </>
  );
}
export function GoalHorizonDetail({
  title,
  days,
  locale,
  today,
  areas,
  projects,
  onGoal,
  onBack,
}: {
  title: string;
  days: number;
  locale: Locale;
  today: string;
  areas: Area[];
  projects: Project[];
  onGoal: (areaId: string, goalId: string) => void;
  onBack: () => void;
}) {
  const summary = goalsDueWithin(
    projects,
    today,
    days,
    areas.map((area) => area.id),
  );
  const groups = (goals: Project[]) =>
    areas
      .map((area) => ({
        area,
        goals: goals.filter((goal) => goal.areaId === area.id),
      }))
      .filter((group) => group.goals.length);
  const pendingGroups = groups(summary.pending);
  const upcomingGroups = groups(summary.upcoming);

  return (
    <>
      <div className="toolbar-actions">
        <button className="ghost" onClick={onBack}>
          <ChevronLeft />
          {tx(locale, "areasGoals")}
        </button>
      </div>
      <header className="page-header compact-header goal-horizon-header">
        <div>
          <p className="eyebrow">{tx(locale, "direction")}</p>
          <h1>{title}</h1>
        </div>
      </header>
      <section className="panel goal-horizon goal-horizon-detail" aria-label={title}>
      {!pendingGroups.length && !upcomingGroups.length ? (
        <small className="goal-horizon-empty">{tx(locale, "noUpcomingGoals")}</small>
      ) : (
        <>
          {pendingGroups.length > 0 && (
            <GoalHorizonGroups
              label={tx(locale, "pending")}
              tone="pending"
              groups={pendingGroups}
              locale={locale}
              onGoal={onGoal}
            />
          )}
          {upcomingGroups.length > 0 && (
            <GoalHorizonGroups
              label={tx(locale, "upcomingGoals")}
              groups={upcomingGroups}
              locale={locale}
              onGoal={onGoal}
            />
          )}
        </>
      )}
      </section>
    </>
  );
}
export function GoalHorizonGroups({
  label,
  tone,
  groups,
  locale,
  onGoal,
}: {
  label: string;
  tone?: "pending";
  groups: { area: Area; goals: Project[] }[];
  locale: Locale;
  onGoal: (areaId: string, goalId: string) => void;
}) {
  return (
    <div className={`goal-horizon-section${tone ? ` ${tone}` : ""}`}>
      <strong className="goal-horizon-label">{label}</strong>
      {groups.map(({ area, goals }) => (
        <div className="goal-horizon-area" key={area.id}>
          <div className="goal-horizon-area-name">
            <span style={{ background: area.color }} />
            {area.name}
          </div>
          <ul>
            {goals.map((goal) => (
              <li key={goal.id}>
                <button type="button" onClick={() => onGoal(area.id, goal.id)}>
                  <span>{goal.name}</span>
                  <time dateTime={goal.endDate}>{formatDate(goal.endDate, locale)}</time>
                  <ChevronRight />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
export function QuarterSelector({
  locale,
  year,
  quarter,
  current,
  onChange,
}: {
  locale: Locale;
  year: number;
  quarter: number;
  current: ReturnType<typeof quarterFor>;
  onChange: (year: number, quarter: number) => void;
}) {
  const selectedRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (matchMedia("(max-width: 900px)").matches)
      selectedRef.current?.scrollIntoView({
        behavior: "auto",
        block: "nearest",
        inline: "center",
      });
  }, [year, quarter]);
  const key = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft")
      onChange(
        quarter === 1 ? year - 1 : year,
        quarter === 1 ? 4 : quarter - 1,
      );
    if (event.key === "ArrowRight")
      onChange(
        quarter === 4 ? year + 1 : year,
        quarter === 4 ? 1 : quarter + 1,
      );
  };
  return (
    <section className="quarter-selector" onKeyDown={key}>
      <div className="year-nav">
        <button
          className="icon-button"
          aria-label={tx(locale, "previousYear")}
          onClick={() => onChange(year - 1, quarter)}
        >
          <ChevronLeft />
        </button>
        <strong>{year}</strong>
        <button
          className="icon-button"
          aria-label={tx(locale, "nextYear")}
          onClick={() => onChange(year + 1, quarter)}
        >
          <ChevronRight />
        </button>
        <button
          className="ghost"
          onClick={() =>
            onChange(
              Number(current.id.slice(0, 4)),
              Number(current.id.slice(-1)),
            )
          }
        >
          {tx(locale, "currentQuarter")}
        </button>
      </div>
      <div className="quarter-strip">
        {quartersForYear(year).map((item, index) => (
          <button
            ref={quarter === index + 1 ? selectedRef : undefined}
            key={item.id}
            aria-current={quarter === index + 1 ? "date" : undefined}
            onClick={() => onChange(year, index + 1)}
          >
            <strong>
              {txf(locale, "quarterShort", { n: index + 1 })}
            </strong>
            <small>
              {formatShortDate(item.startsAt, locale)}–
              {formatShortDate(item.endsAt, locale)}
            </small>
          </button>
        ))}
      </div>
    </section>
  );
}
export function AreaRoadmap({
  locale,
  area,
  projects,
  focusGoalId,
  quarter,
  onBack,
  onEditArea,
  onGoal,
}: {
  locale: Locale;
  area: Area;
  projects: Project[];
  focusGoalId?: string;
  quarter: ReturnType<typeof quarterFor>;
  onBack: () => void;
  onEditArea: () => void;
  onGoal: (goal?: Project) => void;
}) {
  const habits =
    useLiveQuery(
      () =>
        db.habits
          .where("areaId")
          .equals(area.id)
          .filter((habit) => !habit.archived)
          .toArray(),
      [area.id],
    ) ?? [];
  const cover = useLiveQuery(() => db.areaImages.get(area.id), [area.id]);
  const metric = areaMetric(area, projects, quarter, new Date());
  const status = metric.status;
  const [showGoalCalendar, setShowGoalCalendar] = useState(false);
  const [calendarFocusGoalId, setCalendarFocusGoalId] = useState<string>();
  const targetGoalId = calendarFocusGoalId ?? focusGoalId;
  useEffect(() => {
    if (!targetGoalId || showGoalCalendar) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(`goal-${targetGoalId}`);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [targetGoalId, projects, showGoalCalendar]);
  const goalTasks = useLiveQuery(() => db.goalTasks.toArray(), []) ?? [];
  return (
    <>
      <div className="toolbar-actions">
        <button className="ghost" onClick={onBack}>
          <ChevronLeft />
          {tx(locale, "allAreas")}
        </button>
        <button className="ghost" onClick={onEditArea}>
          {tx(locale, "editArea")}
        </button>
        <button className="primary" onClick={() => onGoal()}>
          <CirclePlus />
          {tx(locale, "addGoal")}
        </button>
      </div>
      {cover && isImageDataUrl(cover.dataUrl) && (
        <div className="area-cover area-cover-hero">
          <img src={cover.dataUrl} alt="" style={coverStyle(coverFrame(cover))} />
        </div>
      )}
      <header className="area-hero compact-hero area-hero-layout">
        <div className="area-hero-summary">
          <p className="eyebrow area-detail-name">
            {area.name} · {quarter.id}
          </p>
          <h1 className="area-detail-criterion">{area.desiredState}</h1>
          <span>
            {daysUntil(quarter.endsAt)} {tx(locale, "daysLeft")}
          </span>
          <div className="progress-comparison">
            <strong>
              {tx(locale, "actual")} {percent(metric.actual, locale)}
            </strong>
            <b className={`area-status ${status}`}>
              {statusLabel(status, locale)}
            </b>
          </div>
        </div>
        <div className="area-hero-companions">
          <button
            className="ghost goal-calendar-toggle"
            aria-controls={`goal-calendar-${area.id}`}
            aria-expanded={showGoalCalendar}
            onClick={() => {
              setCalendarFocusGoalId(undefined);
              setShowGoalCalendar((visible) => !visible);
            }}
          >
            <CalendarDays />
            {tx(locale, "calendar")}
          </button>
          <aside className="area-hero-habits">
            <strong>{tx(locale, "habitsLinked")}</strong>
            {habits.length ? (
              <ul>
                {habits.map((habit) => (
                  <li key={habit.id}>{habit.name}</li>
                ))}
              </ul>
            ) : (
              <small>{tx(locale, "noHabits")}</small>
            )}
          </aside>
        </div>
      </header>
      {showGoalCalendar && (
        <QuarterGoalCalendar
          locale={locale}
          areas={[area]}
          projects={projects}
          quarter={quarter}
          calendarId={`goal-calendar-${area.id}`}
          eyebrow={area.name}
          onGoal={(_areaId, goalId) => {
            setShowGoalCalendar(false);
            setCalendarFocusGoalId(goalId);
          }}
        />
      )}
      <section className="roadmap">
        <div className="timeline-boundary">
          {formatDate(quarter.startsAt, locale)} · {tx(locale, "start")}
        </div>
        <div className="today-marker">{tx(locale, "currentDay")}</div>
        {[...projects]
          .sort((a, b) => a.endDate.localeCompare(b.endDate))
          .map((goal) => {
            const overdue =
              !goal.completed && goal.endDate < localDate(new Date());
            const linked = habits.filter(
              (habit) => habit.projectId === goal.id,
            );
            const steps = tasksOfGoal(goalTasks, goal.id);
            const counts = goalTaskCounts(steps);
            const progress = goalProgress(goal, steps);
            return (
              <article
                id={`goal-${goal.id}`}
                tabIndex={-1}
                className={`roadmap-item${goal.completed ? " done" : ""}${overdue ? " overdue" : ""}`}
                key={goal.id}
              >
                <div className="roadmap-dot" />
                <div className="roadmap-card">
                  <span className="card-kicker">
                    {tx(locale, "goal")} · {formatDate(goal.endDate, locale)}
                  </span>
                  <div className="panel-heading">
                    <div>
                      <h2>{goal.name}</h2>
                      <small>
                        {goal.completed
                          ? tx(locale, "done")
                          : overdue
                            ? tx(locale, "overdue")
                            : tx(locale, "pending")}
                      </small>
                    </div>
                  </div>
                  <div className="roadmap-progress">
                    <span>
                      {counts.total
                        ? txf(locale, "tasksDoneOf", {
                            done: String(counts.done),
                            total: String(counts.total),
                          })
                        : tx(locale, "goalProgress")}
                    </span>
                    <progress
                      max={100}
                      value={progress}
                      aria-label={`${tx(locale, "goalProgress")}: ${goal.name}`}
                    />
                    <strong><AnimatedNumber value={progress} />%</strong>
                  </div>
                  {steps.length > 0 && (
                    <ul className="goal-steps">
                      {steps.map((task) => (
                        <li key={task.id} className={task.completed ? "done" : ""}>
                          <button
                            type="button"
                            className="task-check"
                            aria-pressed={task.completed}
                            onClick={() => void toggleGoalTask(locale, task)}
                          >
                            <span className="check-button">
                              {task.completed && <Check />}
                            </span>
                            <strong>{task.name}</strong>
                          </button>
                          <small>{formatDate(task.date, locale)}</small>
                        </li>
                      ))}
                    </ul>
                  )}
                  {goal.measurableResult && <p>{goal.measurableResult}</p>}
                  {goal.completionCriteria && (
                    <div className="criterion">
                      <strong>{tx(locale, "criterion")}</strong>{" "}
                      {goal.completionCriteria}
                    </div>
                  )}
                  {goal.reason && <small>{goal.reason}</small>}
                  {goal.completedAt && (
                    <small>{formatDate(goal.completedAt, locale)}</small>
                  )}
                  <div className="goal-actions">
                    <button
                      className="text-button"
                      onClick={() => void (goal.completed
                          ? reopenGoal(locale, goal)
                          : completeGoal(goal))}
                    >
                      {goal.completed
                        ? tx(locale, "reopen")
                        : tx(locale, "complete")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() => onGoal(goal)}
                    >
                      {tx(locale, "edit")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        void db.projects
                          .update(goal.id, { archived: true })
                          .then(() =>
                            rebalanceGoalWeights(
                              goal.areaId,
                              goal.quarterIds?.[0],
                            ),
                          )
                      }
                    >
                      {tx(locale, "archive")}
                    </button>
                  </div>
                  {linked.length > 0 && (
                    <details>
                      <summary>
                        {tx(locale, "habitsLinked")} ({linked.length})
                      </summary>
                      {linked.map((habit) => (
                        <p key={habit.id}>{habit.name}</p>
                      ))}
                    </details>
                  )}
                </div>
              </article>
            );
          })}
        <div className="timeline-boundary">
          {formatDate(quarter.endsAt, locale)} · {tx(locale, "end")}
        </div>
      </section>
    </>
  );
}
export function QuarterGoalCalendar({
  locale,
  areas,
  projects,
  quarter,
  calendarId,
  eyebrow,
  groupByArea = false,
  globalView = false,
  onGoal,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  calendarId: string;
  eyebrow: string;
  groupByArea?: boolean;
  globalView?: boolean;
  onGoal: (areaId: string, goalId: string) => void;
}) {
  const [selectedDate, setSelectedDate] = useState<string>();
  const today = useCurrentLocalDate();
  const goalsByDate = goalsByDateForAreas(
    projects,
    areas.map((area) => area.id),
    quarter.startsAt,
    quarter.endsAt,
  );
  const months = quarterCalendarMonths(quarter.startsAt);
  const weekdays = calendarWeekdays(locale);
  const selectedGoals = selectedDate
    ? (goalsByDate.get(selectedDate) ?? [])
    : [];
  const selectedGroups = areas
    .map((area) => ({
      area,
      goals: selectedGoals.filter((goal) => goal.areaId === area.id),
    }))
    .filter((group) => group.goals.length > 0);

  return (
    <section
      className={`panel quarter-goal-calendar${globalView ? " global-goal-calendar" : ""}`}
      id={calendarId}
      aria-labelledby={`${calendarId}-title`}
    >
      <header className="goal-calendar-header">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={`${calendarId}-title`}>
            {tx(locale, "goalCalendar")}
          </h2>
          <small>{tx(locale, "goalCalendarHelp")}</small>
        </div>
        <span className="goal-calendar-quarter">{quarter.id}</span>
      </header>
      <div className="goal-calendar-months">
        {months.map((month) => (
          <section className="goal-calendar-month" key={month.id}>
            <h3>{formatCalendarMonth(month.date, locale)}</h3>
            <div className="goal-calendar-weekdays" aria-hidden="true">
              {weekdays.map((weekday) => (
                <span key={weekday}>{weekday}</span>
              ))}
            </div>
            <div className="goal-calendar-days">
              {Array.from({ length: month.leadingDays }, (_, index) => (
                <span
                  className="goal-calendar-blank"
                  aria-hidden="true"
                  key={`blank-${index}`}
                />
              ))}
              {Array.from({ length: month.days }, (_, index) => {
                const day = index + 1;
                const date = localDate(
                  new Date(month.year, month.monthIndex, day, 12),
                );
                const goals = goalsByDate.get(date) ?? [];
                const completion = goalCompletionSummary(goals);
                const isToday = date === today;
                const dateLabel = formatCalendarDate(date, locale);
                const countLabel = `${goals.length} ${tx(
                  locale,
                  goals.length === 1 ? "assignedGoal" : "assignedGoals",
                )}`;
                const todayLabel = isToday
                  ? ` · ${tx(locale, "currentDay")}`
                  : "";
                return (
                  <button
                    type="button"
                    className={`goal-calendar-day${goals.length ? " has-goals" : ""}`}
                    data-date={date}
                    aria-current={isToday ? "date" : undefined}
                    aria-label={
                      goals.length
                        ? `${dateLabel}: ${countLabel}, ${completion.completed}/${completion.total} ${tx(locale, "completed")}${todayLabel}`
                        : `${dateLabel}${todayLabel}`
                    }
                    disabled={!goals.length}
                    key={date}
                    onClick={() => setSelectedDate(date)}
                  >
                    {isToday && (
                      <span
                        className="goal-calendar-today-marker"
                        aria-hidden="true"
                      />
                    )}
                    <time dateTime={date}>{day}</time>
                    {goals.length > 0 && (
                      <span className="goal-calendar-marker" aria-hidden="true">
                        <Target />
                        <b>
                          {completion.completed}/{completion.total}
                        </b>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      {selectedDate && selectedGoals.length > 0 && (
        <Modal onClose={() => setSelectedDate(undefined)}>
          <div className="goal-date-dialog">
            <header className="goal-date-dialog-header">
              <div>
                <p className="eyebrow">
                  {groupByArea ? tx(locale, "allAreas") : eyebrow}
                </p>
                <h2>{formatCalendarDate(selectedDate, locale)}</h2>
                <small>
                  {selectedGoals.length}{" "}
                  {tx(
                    locale,
                    selectedGoals.length === 1
                      ? "assignedGoal"
                      : "assignedGoals",
                  )}
                </small>
              </div>
              <button
                type="button"
                className="icon-button"
                aria-label={tx(locale, "close")}
                onClick={() => setSelectedDate(undefined)}
              >
                <X />
              </button>
            </header>
            {groupByArea ? (
              <div className="goal-date-area-groups">
                {selectedGroups.map(({ area, goals }) => (
                  <section className="goal-date-area-group" key={area.id}>
                    <div className="goal-date-area-name">
                      <span style={{ background: area.color }} />
                      <strong>{area.name}</strong>
                    </div>
                    <GoalDateList
                      goals={goals}
                      locale={locale}
                      today={today}
                      onGoal={(areaId, goalId) => {
                        setSelectedDate(undefined);
                        onGoal(areaId, goalId);
                      }}
                    />
                  </section>
                ))}
              </div>
            ) : (
              <GoalDateList
                goals={selectedGoals}
                locale={locale}
                today={today}
                onGoal={(areaId, goalId) => {
                  setSelectedDate(undefined);
                  onGoal(areaId, goalId);
                }}
              />
            )}
          </div>
        </Modal>
      )}
    </section>
  );
}
export function GoalDateList({
  goals,
  locale,
  today,
  onGoal,
}: {
  goals: Project[];
  locale: Locale;
  today: string;
  onGoal: (areaId: string, goalId: string) => void;
}) {
  return (
    <ul className="goal-date-list">
      {goals.map((goal) => {
        const state = goal.completed
          ? tx(locale, "done")
          : goal.endDate < today
            ? tx(locale, "overdue")
            : tx(locale, "pending");
        return (
          <li className={goal.completed ? "done" : ""} key={goal.id}>
            <button
              type="button"
              className="goal-date-link"
              onClick={() => onGoal(goal.areaId, goal.id)}
            >
              <span className="goal-date-icon" aria-hidden="true">
                <Target />
              </span>
              <span className="goal-date-copy">
                <strong>{goal.name}</strong>
                <small>{state}</small>
              </span>
              <ChevronRight />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
