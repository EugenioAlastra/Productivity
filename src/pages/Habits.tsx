import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, CirclePlus } from "lucide-react";
import {
  type Area,
  type Habit,
  type HabitLog,
  type Project,
  isHabitScheduled,
  localDate,
  quarterFor,
} from "../domain";
import { habitCompletionHistory, habitStreak } from "../habitAnalytics";
import { localizedAreaName } from "../app/format";
import { type Locale, useCurrentLocalDate } from "../app/shared";
import { HabitHistoryChart } from "../components/charts";
import { DateInput, Empty, HabitQuick, StreakCounters } from "../components/ui";
import { tx } from "../i18n/copy";

export function HabitsPage({
  locale,
  areas,
  projects,
  habits,
  logs,
  bestStreak,
  quarter,
  onHabit,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: HabitLog[];
  bestStreak: number;
  quarter: ReturnType<typeof quarterFor>;
  onHabit: (habit: Habit | "new") => void;
}) {
  const [filter, setFilter] = useState("all");
  const habitFilterRef = useRef<HTMLDivElement>(null);
  const today = useCurrentLocalDate();
  const [date, setDate] = useState(today);
  const selectedDate = new Date(`${date}T12:00:00`);
  const changeDay = (days: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + days);
    setDate(localDate(next));
  };
  const history = habitCompletionHistory(
    habits,
    logs,
    quarter.startsAt,
    quarter.endsAt,
    today,
  );
  const streak = habitStreak(habits, logs, today);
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
      <section className="habit-date-toolbar">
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
                      area={{ ...area, name: localizedAreaName(area.name, locale) }}
                      project={projects.find(
                        (project) => project.id === habit.projectId,
                      )}
                      date={date}
                      done={logs.some(
                        (log) =>
                          log.habitId === habit.id &&
                          log.date === date &&
                          log.completed,
                      )}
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
      <HabitHistoryChart locale={locale} points={history} />
    </>
  );
}
