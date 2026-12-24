import { useCallback, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, CirclePlus, Palmtree, X } from "lucide-react";
import {
  type Area,
  type Habit,
  type HabitLog,
  type Project,
  type RestPeriod,
  isHabitScheduled,
  localDate,
  quarterFor,
  restPeriodFor,
} from "../domain";
import { db } from "../db";
import { runWithUndo } from "../app/undo";
import { formatDisplayDate } from "../dates";
import { habitLogIndex } from "../habitLogIndex";
import { RestPeriodDialog } from "../components/planningDialogs";
import { restReasonLabel } from "../app/format";
import { habitCompletionHistory, habitStreak, singleHabitStreak } from "../habitAnalytics";
import { localizedAreaName } from "../app/format";
import { type Locale, useCurrentLocalDate } from "../app/shared";
import { HabitHistoryChart } from "../components/charts";
import { AfterPaint } from "../components/AfterPaint";
import { HabitMonthGrid } from "../components/HabitMonthGrid";
import { DateInput, Empty, HabitQuick, StreakCounters } from "../components/ui";
import { tx, txf } from "../i18n/copy";

export function HabitsPage({
  locale,
  areas,
  projects,
  habits,
  logs,
  bestStreak,
  quarter,
  restPeriods,
  haptics,
  onHabit,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: HabitLog[];
  bestStreak: number;
  quarter: ReturnType<typeof quarterFor>;
  restPeriods: RestPeriod[];
  haptics: boolean;
  onHabit: (habit: Habit | "new") => void;
}) {
  const [filter, setFilter] = useState("all");
  const toolbarRef = useRef<HTMLElement>(null);
  const habitFilterRef = useRef<HTMLDivElement>(null);
  const today = useCurrentLocalDate();
  const [date, setDate] = useState(today);
  const selectedDate = new Date(`${date}T12:00:00`);
  const changeDay = (days: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + days);
    setDate(localDate(next));
  };
  const { startsAt, endsAt } = quarter;
  const history = useMemo(
    () =>
      habitCompletionHistory(habits, logs, startsAt, endsAt, today, restPeriods),
    [habits, logs, startsAt, endsAt, today, restPeriods],
  );
  const streak = useMemo(
    () => habitStreak(habits, logs, today, restPeriods),
    [habits, logs, today, restPeriods],
  );
  const streaks = useMemo(
    () =>
      new Map(
        habits.map((habit) => [
          habit.id,
          singleHabitStreak(habit, logs, today, restPeriods),
        ]),
      ),
    [habits, logs, today, restPeriods],
  );
  const gridHabits = useMemo(
    () =>
      habits.filter((habit) => filter === "all" || habit.areaId === filter),
    [habits, filter],
  );
  const openDay = useCallback((day: string) => {
    setDate(day);
    toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, []);
  const [restDialog, setRestDialog] = useState(false);
  const restOnDate = restPeriodFor(restPeriods, date);
  const visiblePauses = restPeriods
    .filter((period) => period.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const areasWithHabits = areas
    .filter((area) => filter === "all" || filter === area.id)
    .map((area) => ({
      area,
      items: habits.filter(
        (habit) =>
          habit.areaId === area.id && isHabitScheduled(habit, selectedDate),
      ),
    }))
    .filter(({ items }) => filter !== "all" || items.length > 0);
  return (
    <>
      <header className="page-header compact-header habits-header">
        <div>
          <p className="eyebrow">{tx(locale, "consistency")}</p>
          <h1>{tx(locale, "habits")}</h1>
          <p>{tx(locale, "habitHelp")}</p>
        </div>
        <button className="primary" onClick={() => onHabit("new")}>
          <CirclePlus />
          {tx(locale, "addHabit")}
        </button>
      </header>
      <section className="habit-date-toolbar" ref={toolbarRef}>
        <div className="habit-date-selector" aria-label={tx(locale, "date")}>
          <button
          className="icon-button"
          aria-label={tx(locale, "previousDay")}
          onClick={() => changeDay(-1)}
        >
          <ChevronLeft />
          </button>
          <DateInput value={date} onChange={setDate} />
          <button
          className="icon-button"
          aria-label={tx(locale, "nextDay")}
          disabled={date >= today}
          onClick={() => changeDay(1)}
        >
          <ChevronRight />
          </button>
          <button className="ghost" onClick={() => setDate(today)}>
            {tx(locale, "today")}
          </button>
        </div>
        <StreakCounters
          locale={locale}
          currentDays={streak}
          bestDays={bestStreak}
        />
      </section>
      <div className="habit-filter-carousel">
        <button
          className="filter-scroll-button"
          aria-label={tx(locale, "previousHabitCategories")}
          onClick={() =>
            habitFilterRef.current?.scrollBy({ left: -320, behavior: "smooth" })
          }
        >
          <ChevronLeft />
        </button>
        <div className="filter-row habit-filters" ref={habitFilterRef}>
          <button
            className={filter === "all" ? "active" : ""}
            onClick={() => setFilter("all")}
          >
            {tx(locale, "allAreasFilter")}
          </button>
          {areas.map((area) => (
            <button
              className={filter === area.id ? "active" : ""}
              key={area.id}
              onClick={() => setFilter(area.id)}
            >
              {localizedAreaName(area.name, locale)}
            </button>
          ))}
        </div>
        <button
          className="filter-scroll-button"
          aria-label={tx(locale, "nextHabitCategories")}
          onClick={() =>
            habitFilterRef.current?.scrollBy({ left: 320, behavior: "smooth" })
          }
        >
          <ChevronRight />
        </button>
      </div>
      {restOnDate && (
        <aside className="rest-banner" aria-live="polite">
          <Palmtree aria-hidden="true" />
          <p>
            {txf(locale, "restOnDate", {
              reason: restReasonLabel(locale, restOnDate.reason),
            })}
          </p>
        </aside>
      )}
      {!habits.length && (
        <section className="panel">
          <Empty
            text={tx(locale, "noHabitsYet")}
            action={tx(locale, "createHabit")}
            onAction={() => onHabit("new")}
          />
        </section>
      )}
      <div className="habit-area-grid">
        {areasWithHabits.map(({ area, items }) => (
          <section className="panel habit-area" key={area.id}>
            <h2>{localizedAreaName(area.name, locale)}</h2>
            {items.length ? (
              <div className="habit-buttons">
                {items.map((habit) => (
                  <div className="managed-row habit-managed-row" key={habit.id}>
                    <HabitQuick
                      habit={habit}
                      project={projects.find(
                        (project) => project.id === habit.projectId,
                      )}
                      date={date}
                      log={habitLogIndex(logs).log(habit.id, date)}
                      locale={locale}
                      haptics={haptics}
                      streak={streaks.get(habit.id)}
                    />
                    <button
                      className="text-button"
                      onClick={() => onHabit(habit)}
                    >
                      {tx(locale, "edit")}
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <Empty text={tx(locale, "noHabits")} />
            )}
          </section>
        ))}
      </div>
      <AfterPaint>
      <HabitMonthGrid
        locale={locale}
        habits={gridHabits}
        logs={logs}
        restPeriods={restPeriods}
        today={today}
        onDay={openDay}
      />
      <HabitHistoryChart locale={locale} points={history} />
      <section className="panel rest-panel">
        <div className="panel-heading">
          <h2>
            <Palmtree aria-hidden="true" />
            {tx(locale, "specialMode")}
          </h2>
          <button className="ghost" onClick={() => setRestDialog(true)}>
            {tx(locale, "schedulePause")}
          </button>
        </div>
        <small>{tx(locale, "pauseHabitsHelp")}</small>
        {visiblePauses.length ? (
          <ul className="rest-list">
            {visiblePauses.map((period) => (
              <li key={period.id}>
                <strong>{restReasonLabel(locale, period.reason)}</strong>
                <span>
                  {formatDisplayDate(period.startDate)} – {formatDisplayDate(period.endDate)}
                  {period.note ? ` · ${period.note}` : ""}
                </span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`${tx(locale, "remove")} ${restReasonLabel(locale, period.reason)}`}
                  onClick={() =>
                    void runWithUndo(locale, tx(locale, "restRemovedToast"), async () => {
                      await db.restPeriods.delete(period.id);
                      return () => db.restPeriods.put(period);
                    })
                  }
                >
                  <X />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted-text">{tx(locale, "noPauses")}</p>
        )}
      </section>
      </AfterPaint>
      {restDialog && (
        <RestPeriodDialog locale={locale} onClose={() => setRestDialog(false)} />
      )}
    </>
  );
}
