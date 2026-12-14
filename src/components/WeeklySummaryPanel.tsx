import { ArrowDownRight, ArrowUpRight, CalendarRange, Minus } from "lucide-react";
import type { WeeklySummary } from "../weeklySummary";
import {
  formatShortDate,
  localizedAreaName,
  moneyFormatter,
} from "../app/format";
import type { Locale } from "../app/shared";
import { tx, txf } from "../i18n/copy";

function Trend({
  current,
  previous,
  lowerIsBetter = false,
  locale,
}: {
  current: number | null;
  previous: number | null;
  lowerIsBetter?: boolean;
  locale: Locale;
}) {
  if (current === null || previous === null || current === previous)
    return (
      <span className="trend neutral">
        <Minus aria-hidden="true" />
        {tx(locale, "noChange")}
      </span>
    );
  const up = current > previous;
  const good = lowerIsBetter ? !up : up;
  const delta = previous === 0 ? null : Math.round(((current - previous) / previous) * 100);
  return (
    <span className={`trend ${good ? "good" : "bad"}`}>
      {up ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}
      {delta === null
        ? tx(locale, up ? "trendUp" : "trendDown")
        : `${delta > 0 ? "+" : ""}${delta}% ${tx(locale, "vsLastWeek")}`}
    </span>
  );
}

export function WeeklySummaryPanel({
  locale,
  summary,
  currency,
}: {
  locale: Locale;
  summary: WeeklySummary;
  currency: string;
}) {
  const money = moneyFormatter(locale, currency);
  return (
    <section className="panel weekly-summary" aria-labelledby="weekly-summary-title">
      <header className="panel-heading">
        <div>
          <p className="eyebrow">
            <CalendarRange aria-hidden="true" />
            {formatShortDate(summary.week.startsAt, locale)} – {formatShortDate(summary.week.endsAt, locale)}
          </p>
          <h2 id="weekly-summary-title">{tx(locale, "weeklySummary")}</h2>
        </div>
      </header>
      <div className="weekly-kpis">
        <article>
          <span>{tx(locale, "habitCompliance")}</span>
          <strong>{summary.habitRate === null ? "—" : `${summary.habitRate}%`}</strong>
          <Trend locale={locale} current={summary.habitRate} previous={summary.previousHabitRate} />
        </article>
        <article>
          <span>{tx(locale, "goalsCompletedWeek")}</span>
          <strong>{summary.goalsCompleted.length}</strong>
          <small>
            {summary.goalsCompleted.length
              ? summary.goalsCompleted.map((goal) => goal.name).join(" · ")
              : tx(locale, "noGoalsCompletedWeek")}
          </small>
        </article>
        <article>
          <span>{tx(locale, "weekSpending")}</span>
          <strong>{money(summary.expenseMinor)}</strong>
          <Trend
            locale={locale}
            current={summary.expenseMinor}
            previous={summary.previousExpenseMinor}
            lowerIsBetter
          />
        </article>
      </div>
      {summary.areas.some((area) => area.habitRate !== null) && (
        <ul className="weekly-areas">
          {summary.areas
            .filter((area) => area.habitRate !== null)
            .map((area) => (
              <li key={area.areaId}>
                <span>{localizedAreaName(area.name, locale)}</span>
                <i aria-hidden="true">
                  <b style={{ width: `${area.habitRate ?? 0}%` }} />
                </i>
                <strong>{area.habitRate}%</strong>
              </li>
            ))}
        </ul>
      )}
      <ul className="weekly-insights">
        {summary.bestDay && summary.bestDay.percentage > 0 && (
          <li>
            {txf(locale, "bestDayInsight", {
              date: formatShortDate(summary.bestDay.date, locale),
              percentage: String(summary.bestDay.percentage),
            })}
          </li>
        )}
        {summary.restDays > 0 && (
          <li>{txf(locale, "restDaysInsight", { days: String(summary.restDays) })}</li>
        )}
        {summary.focusArea && (
          <li className="attention">
            {txf(locale, "focusAreaInsight", {
              area: localizedAreaName(summary.focusArea.name, locale),
            })}
          </li>
        )}
        {summary.habitRate === null && !summary.goalsCompleted.length && (
          <li>{tx(locale, "weeklyEmpty")}</li>
        )}
      </ul>
    </section>
  );
}
