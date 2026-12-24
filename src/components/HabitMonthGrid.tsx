import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Habit, HabitLog, RestPeriod } from "../domain";
import { type HabitDayStatus, habitMonthGrid } from "../habitAnalytics";
import { formatDisplayDate } from "../dates";
import { formatCalendarMonth, percent } from "../app/format";
import type { Locale } from "../app/shared";
import { type CopyKey, tx } from "../i18n/copy";

const STATUS_LABEL: Record<HabitDayStatus, CopyKey> = {
  done: "gridDone",
  missed: "gridMissed",
  off: "gridOff",
  pending: "gridPending",
  future: "gridFuture",
};

function shiftMonth(monthKey: string, delta: number) {
  const [year, month] = monthKey.split("-").map(Number);
  const next = new Date(year, month - 1 + delta, 1, 12);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

/** Month at a glance: read-only, tapping a day opens it in the list above. */
export function HabitMonthGrid({
  locale,
  habits,
  logs,
  restPeriods,
  today,
  onDay,
}: {
  locale: Locale;
  habits: Habit[];
  logs: HabitLog[];
  restPeriods: RestPeriod[];
  today: string;
  onDay: (date: string) => void;
}) {
  const currentMonth = today.slice(0, 7);
  const [monthKey, setMonthKey] = useState(currentMonth);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rows = habitMonthGrid(habits, logs, monthKey, today, restPeriods);
  const dates = rows[0]?.days ?? [];
  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const cell = node.querySelector<HTMLElement>("th[aria-current]");
    node.scrollLeft = cell
      ? cell.offsetLeft + cell.offsetWidth * 2 - node.clientWidth
      : 0;
  }, [monthKey, today, habits.length]);
  if (!habits.length) return null;
  return (
    <section className="panel habit-grid-panel">
      <div className="panel-heading">
        <h2>{tx(locale, "habitGrid")}</h2>
        <div className="habit-grid-month">
          <button
            type="button"
            className="icon-button"
            aria-label={tx(locale, "gridPreviousMonth")}
            onClick={() => setMonthKey(shiftMonth(monthKey, -1))}
          >
            <ChevronLeft />
          </button>
          <strong aria-live="polite">
            {formatCalendarMonth(new Date(`${monthKey}-01T12:00:00`), locale)}
          </strong>
          <button
            type="button"
            className="icon-button"
            aria-label={tx(locale, "gridNextMonth")}
            disabled={monthKey >= currentMonth}
            onClick={() => setMonthKey(shiftMonth(monthKey, 1))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="habit-grid-scroll" ref={scrollRef}>
        <table>
          <thead>
            <tr>
              <th scope="col">{tx(locale, "habits")}</th>
              {dates.map(({ date }) => (
                <th
                  scope="col"
                  key={date}
                  aria-current={date === today ? "date" : undefined}
                >
                  <button
                    type="button"
                    disabled={date > today}
                    aria-label={`${tx(locale, "gridOpenDay")} ${formatDisplayDate(date)}`}
                    onClick={() => onDay(date)}
                  >
                    {Number(date.slice(8))}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ habit, days, percentage }) => (
              <tr key={habit.id}>
                <th scope="row">
                  <span title={habit.name}>{habit.name}</span>
                  <small>
                    {percentage === undefined ? "–" : percent(percentage, locale)}
                  </small>
                </th>
                {days.map(({ date, status }) => {
                  const label = `${formatDisplayDate(date)}: ${tx(locale, STATUS_LABEL[status])}`;
                  return (
                    <td
                      key={date}
                      title={label}
                      onClick={date > today ? undefined : () => onDay(date)}
                    >
                      <i className={`grid-day ${status}`} role="img" aria-label={label} />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="habit-grid-legend">
        {(["done", "missed", "off"] as const).map((status) => (
          <span key={status}>
            <i className={`grid-day ${status}`} aria-hidden="true" />
            {tx(locale, STATUS_LABEL[status])}
          </span>
        ))}
      </p>
    </section>
  );
}
