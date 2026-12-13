import { CirclePlus } from "lucide-react";
import {
  type Area,
  type FinancialTransaction,
  type Habit,
  type HabitLog,
  type Profile,
  type Project,
  financialSummary,
  isHabitScheduled,
  quarterFor,
  shouldOfferLegacyFinanceReset,
} from "../domain";
import { habitStreak } from "../habitAnalytics";
import { formatLongDate, moneyFormatter } from "../app/format";
import {
  type Tab,
  areaMetric,
  financeOpeningState,
  useCurrentLocalDate,
} from "../app/shared";
import { LifeWheel } from "../components/charts";
import {
  Empty,
  HabitQuick,
  LegacyFinanceOpeningNotice,
  Metric,
  StreakCounters,
} from "../components/ui";
import { tx } from "../i18n/copy";

export function Today({
  profile,
  accountCreatedAt,
  areas,
  projects,
  habits,
  logs,
  bestStreak,
  finances,
  quarter,
  onHabit,
  onManual,
  onNavigate,
}: {
  profile: Profile;
  accountCreatedAt?: string;
  areas: Area[];
  projects: Project[];
  habits: Habit[];
  logs: HabitLog[];
  bestStreak: number;
  finances: FinancialTransaction[];
  quarter: ReturnType<typeof quarterFor>;
  onHabit: () => void;
  onManual: () => void;
  onNavigate: (tab: Tab) => void;
}) {
  const locale = profile.language;
  const today = useCurrentLocalDate();
  const scheduled = habits.filter((habit) =>
    isHabitScheduled(habit, new Date()),
  );
  const isCompletedToday = (habit: Habit) =>
    logs.some(
      (log) =>
        log.habitId === habit.id && log.date === today && log.completed,
    );
  const pendingHabits = scheduled.filter((habit) => !isCompletedToday(habit));
  const completedHabits = scheduled.filter(isCompletedToday);
  const streak = habitStreak(habits, logs, today);
  const monthKey = today.slice(0, 7);
  const monthly = finances.filter((item) => item.date.startsWith(monthKey));
  const summary = financialSummary(monthly);
  const opening = financeOpeningState(profile);
  const accountSummary = financialSummary(
    finances.filter(
      (item) =>
        item.currency === (profile.currency ?? "ARS") &&
        item.createdAt >= opening.startsAt,
    ),
    opening.balances,
  );
  const offerLegacyFinanceReset = shouldOfferLegacyFinanceReset(
    profile,
    finances.length,
    accountCreatedAt,
  );
  const money = moneyFormatter(locale, profile.currency ?? "ARS");
  const activeAreaMetrics = areas
    .map((area) => ({
      area,
      ...areaMetric(area, projects, quarter, new Date()),
    }));
  return (
    <>
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{formatLongDate(new Date(), locale)}</p>
          <h1>
            {tx(locale, "hello")}, {profile.nickname}.
          </h1>
          <p>{tx(locale, "dayState")}</p>
        </div>
      </header>
      <div className="today-summary-grid">
        <section className="panel today-habits">
          <div className="panel-heading">
            <div>
              <h2>{tx(locale, "habitsToday")}</h2>
              <small>
                {
                  completedHabits.length
                }
                /{scheduled.length} {tx(locale, "completed")}
              </small>
            </div>
            <StreakCounters
              locale={locale}
              currentDays={streak}
              bestDays={bestStreak}
            />
          </div>
          <div className="today-habit-section">
          {areas.map((area) => {
            const areaHabits = pendingHabits.filter(
              (habit) => habit.areaId === area.id,
            );
            if (!areaHabits.length) return null;
            return (
              <div className="habit-today-group" key={area.id}>
                <h3>{area.name}</h3>
                {areaHabits.map((habit) => (
                  <HabitQuick
                    key={habit.id}
                    habit={habit}
                    area={area}
                    project={projects.find(
                      (project) => project.id === habit.projectId,
                    )}
                    date={today}
                    done={false}
                  />
                ))}
              </div>
            );
          })}
          </div>
          {completedHabits.length > 0 && (
            <div className="today-habit-section completed-habits-section">
              <div className="completed-habits-divider">
                <span>{tx(locale, "completedSection")}</span>
              </div>
              {areas.map((area) => {
                const areaHabits = completedHabits.filter(
                  (habit) => habit.areaId === area.id,
                );
                if (!areaHabits.length) return null;
                return (
                  <div className="habit-today-group" key={area.id}>
                    <h3>{area.name}</h3>
                    {areaHabits.map((habit) => (
                      <HabitQuick
                        key={habit.id}
                        habit={habit}
                        area={area}
                        project={projects.find(
                          (project) => project.id === habit.projectId,
                        )}
                        date={today}
                        done
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}
          {!scheduled.length && (
            <Empty
              text={tx(locale, "noHabits")}
              action={tx(locale, "createHabit")}
              onAction={onHabit}
            />
          )}
        </section>
        <section className="panel finance-summary">
          <h2>{tx(locale, "monthlyFinance")}</h2>
          <div className="compact-metrics finance-balance-metrics">
            <Metric
              label={tx(locale, "income")}
              value={money(summary.income)}
              tone="positive"
            />
            <Metric
              label={tx(locale, "expenses")}
              value={money(summary.expense)}
              tone="negative"
            />
            <Metric
              label={tx(locale, "cash")}
              value={money(accountSummary.cashBalance)}
              tone="balance"
            />
            <Metric
              label={tx(locale, "digitalMoney")}
              value={money(accountSummary.digitalBalance)}
              tone="balance"
            />
          </div>
          <LegacyFinanceOpeningNotice
            locale={locale}
            visible={offerLegacyFinanceReset}
          />
          <div className="toolbar-actions">
            <button className="primary" onClick={onManual}>
              <CirclePlus />
              {tx(locale, "addTransaction")}
            </button>
            <button
              className="text-button"
              onClick={() => onNavigate("finance")}
            >
              {tx(locale, "viewFinance")}
            </button>
          </div>
        </section>
        <section className="panel overall-summary">
          <h2>{tx(locale, "overall")}</h2>
          <LifeWheel metrics={activeAreaMetrics} locale={locale} compact />
          <button
            className="text-button"
            onClick={() => onNavigate("progress")}
          >
            {tx(locale, "viewProgress")}
          </button>
        </section>
      </div>
    </>
  );
}
