import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import {
  type Area,
  type FinancialTransaction,
  type Habit,
  type HabitLog,
  type Project,
  type RestPeriod,
  localDate,
  quarterFor,
} from "../domain";
import { weeklySummary } from "../weeklySummary";
import { WeeklySummaryPanel } from "../components/WeeklySummaryPanel";
import { localizedAreaName, number, percent, statusLabel } from "../app/format";
import { type Locale, areaMetric } from "../app/shared";
import { LifeWheel } from "../components/charts";
import { Empty, MonthSelector } from "../components/ui";
import { tx } from "../i18n/copy";

export function ProgressPage({
  locale,
  areas,
  projects,
  quarter,
  habits,
  logs,
  restPeriods,
  transactions,
  currency,
  onNavigate,
}: {
  locale: Locale;
  areas: Area[];
  projects: Project[];
  quarter: ReturnType<typeof quarterFor>;
  habits: Habit[];
  logs: HabitLog[];
  restPeriods: RestPeriod[];
  transactions: FinancialTransaction[];
  currency: string;
  onNavigate: (tab: "goals") => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const snapshots =
    useLiveQuery(
      () =>
        db.areaProgressSnapshots
          .where("[year+month]")
          .equals([year, month])
          .toArray(),
      [year, month],
    ) ?? [];
  const current = year === now.getFullYear() && month === now.getMonth() + 1;
  const cutoff = current ? now : new Date(year, month, 0, 23, 59, 59);
  const calculated = areas
    .map((area) => ({
      area,
      ...areaMetric(area, projects, quarter, cutoff),
    }));
  const metrics = calculated.map((metric) => {
    const saved = !current
      ? snapshots.find((item) => item.areaId === metric.area.id)
      : undefined;
    return saved
      ? {
          ...metric,
          actual: saved.actual,
          expected: saved.expected,
          completed: saved.completedGoals,
          total: saved.totalGoals,
          savedStatus: saved.status,
        }
      : { ...metric, savedStatus: undefined };
  });
  const snapshotPayload = JSON.stringify(
    calculated.map((metric) => ({
      id: `${metric.area.id}-${year}-${month}`,
      areaId: metric.area.id,
      year,
      month,
      areaName: metric.area.name,
      desiredState: metric.area.desiredState,
      actual: metric.actual,
      expected: metric.expected,
      completedGoals: metric.completed,
      totalGoals: metric.total,
      status: metric.status,
      cutoff: localDate(now),
      createdAt: new Date(year, month - 1, 1).toISOString(),
    })),
  );
  useEffect(() => {
    if (current)
      void db.areaProgressSnapshots.bulkPut(JSON.parse(snapshotPayload));
  }, [current, snapshotPayload]);
  return (
    <>
      <div className="progress-first-screen">
        <header className="page-header compact-header">
          <div>
            <p className="eyebrow">{tx(locale, "metricsLabel")}</p>
            <h1>{tx(locale, "progressByArea")}</h1>
            <details>
              <summary>{tx(locale, "howCalculated")}</summary>
              <p>{tx(locale, "calculationHelp")}</p>
            </details>
          </div>
        </header>
        <MonthSelector
          locale={locale}
          year={year}
          month={month}
          now={now}
          onChange={(nextYear, nextMonth) => {
            setYear(nextYear);
            setMonth(nextMonth);
          }}
        />
        {metrics.length ? (
          <LifeWheel metrics={metrics} locale={locale} />
        ) : (
          <Empty
            text={tx(locale, "noAreasProgress")}
            action={tx(locale, "viewGoals")}
            onAction={() => onNavigate("goals")}
          />
        )}
      </div>
      <WeeklySummaryPanel
        locale={locale}
        currency={currency}
        summary={weeklySummary({
          today: localDate(now),
          areas,
          habits,
          logs,
          restPeriods,
          projects,
          transactions,
          currency,
        })}
      />
      {metrics.length ? (
          <div className="rating-grid compact-cards">
            {metrics.map((metric) => {
              const status = metric.status;
              return (
                <article
                  className="panel progress-area-card"
                  key={metric.area.id}
                >
                  <h2>{localizedAreaName(metric.area.name, locale)}</h2>
                  <p>{metric.area.desiredState}</p>
                  <strong>
                    {number(metric.actual / 10, locale)}/10 ·{" "}
                    {percent(metric.actual, locale)}
                  </strong>
                  <b className={`progress-status ${status}`}>
                    {statusLabel(status, locale)}
                  </b>
                  <span>
                    {metric.completed}/{metric.total} {tx(locale, "completed")}
                  </span>
                </article>
              );
            })}
          </div>
      ) : null}
    </>
  );
}
