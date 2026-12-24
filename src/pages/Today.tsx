import { useState } from "react";
import {
  ArrowRight,
  CheckCheck,
  ChevronDown,
  CirclePlus,
  Palmtree,
  Sparkles,
} from "lucide-react";
import {
  type Area,
  type FinancialTransaction,
  type GoalTask,
  type Habit,
  type HabitLog,
  type Profile,
  type Project,
  type RestPeriod,
  financialSummary,
  isHabitScheduled,
  localDate,
  pendingHabitCompletions,
  quarterFor,
  restPeriodFor,
  shouldOfferLegacyFinanceReset,
} from "../domain";
import {
  type GoalDeadlineCounts,
  type NextAction,
  goalDeadlineCounts,
  nextActions,
} from "../nextActions";
import { habitStreak, singleHabitStreak } from "../habitAnalytics";
import { formatLongDate, moneyFormatter } from "../app/format";
import {
  type Locale,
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
import { tx, txf } from "../i18n/copy";
import { db } from "../db";
import { habitFeedback } from "../app/habitFeedback";
import { runWithUndo } from "../app/undo";
import { RestPeriodDialog } from "../components/planningDialogs";
import { restReasonLabel } from "../app/format";

export function Today({
  profile,
  accountCreatedAt,
  areas,
  projects,
  habits,
  logs,
  bestStreak,
  finances,
  restPeriods,
  dueTasks,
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
  restPeriods: RestPeriod[];
  dueTasks: GoalTask[];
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
      (log) => log.habitId === habit.id && log.date === today && log.completed,
    );
  const logFor = (habit: Habit) =>
    logs.find((log) => log.habitId === habit.id && log.date === today);
  const pendingHabits = scheduled.filter((habit) => !isCompletedToday(habit));
  const completedHabits = scheduled.filter(isCompletedToday);
  const streak = habitStreak(habits, logs, today, restPeriods);
  const restToday = restPeriodFor(restPeriods, today);
  const [restDialog, setRestDialog] = useState(false);
  const haptics = profile.hapticsEnabled !== false;
  const completeAllHabits = () =>
    runWithUndo(locale, tx(locale, "allHabitsCompletedToast"), async () => {
      const completions = pendingHabitCompletions(scheduled, logs, today);
      const ids = completions.map((log) => log.id);
      const previous = (await db.habitLogs.bulkGet(ids)).filter(
        (log) => log !== undefined,
      );
      habitFeedback(true, haptics);
      await db.habitLogs.bulkPut(completions);
      return () =>
        db.transaction("rw", db.habitLogs, async () => {
          await db.habitLogs.bulkDelete(ids);
          await db.habitLogs.bulkPut(previous);
        });
    });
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
  const quarterGoals = projects.filter((project) =>
    (project.quarterIds ?? []).length
      ? project.quarterIds?.includes(quarter.id)
      : project.endDate >= quarter.startsAt,
  );
  const activeAreaMetrics = areas.map((area) => ({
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
        <div className="today-quick-actions">
          <button type="button" className="primary" onClick={onManual}>
            <CirclePlus />
            {tx(locale, "addTransaction")}
          </button>
        </div>
      </header>
      {restToday && (
        <aside className="rest-banner" aria-live="polite">
          <Palmtree aria-hidden="true" />
          <p>
            {txf(locale, "restActiveToday", {
              reason: restReasonLabel(locale, restToday.reason).toLowerCase(),
            })}
          </p>
          <button
            type="button"
            className="text-button"
            onClick={() =>
              void runWithUndo(
                locale,
                tx(locale, "restEndedToast"),
                async () => {
                  const yesterday = new Date(`${today}T12:00:00`);
                  yesterday.setDate(yesterday.getDate() - 1);
                  const end = localDate(yesterday);
                  if (restToday.startDate > end)
                    await db.restPeriods.delete(restToday.id);
                  else
                    await db.restPeriods.update(restToday.id, { endDate: end });
                  return () => db.restPeriods.put(restToday);
                },
              )
            }
          >
            {tx(locale, "endRestToday")}
          </button>
        </aside>
      )}
      <NextUp
        locale={locale}
        counts={goalDeadlineCounts(quarterGoals, today)}
        dueTasks={dueTasks.length}
        actions={nextActions({
          today,
          areasCount: areas.length,
          habits,
          pendingHabits: restToday ? [] : pendingHabits,
          goals: quarterGoals,
          transactions: finances,
          dueTasks,
        }, 4)}
        onAction={(action) => {
          if (action.kind === "createHabit") onHabit();
          else if (action.kind === "logMoney") onManual();
          else if (action.kind === "dueTasks") onNavigate("tasks");
          else if (action.kind === "pendingHabits")
            document
              .querySelector(".today-habits")
              ?.scrollIntoView({ behavior: "smooth", block: "start" });
          else if (action.kind !== "allDone") onNavigate("goals");
        }}
      />
      <div className="today-summary-grid">
        <section className="panel today-habits">
          <div className="panel-heading">
            <div>
              <h2>{tx(locale, "habitsToday")}</h2>
              <small>
                {completedHabits.length}/{scheduled.length}{" "}
                {tx(locale, "completed")}
              </small>
            </div>
            <div className="today-habits-aside">
              <StreakCounters
                locale={locale}
                currentDays={streak}
                bestDays={bestStreak}
              />
              {pendingHabits.length > 0 && (
                <button
                  type="button"
                  className="text-button complete-all-habits"
                  onClick={() => void completeAllHabits()}
                >
                  <CheckCheck aria-hidden="true" />
                  {tx(locale, "completeAllHabits")}
                </button>
              )}
            </div>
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
                      project={projects.find(
                        (project) => project.id === habit.projectId,
                      )}
                      date={today}
                      log={logFor(habit)}
                      locale={locale}
                      haptics={haptics}
                      streak={singleHabitStreak(habit, logs, today, restPeriods)}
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
                        project={projects.find(
                          (project) => project.id === habit.projectId,
                        )}
                        date={today}
                        log={logFor(habit)}
                        locale={locale}
                        haptics={haptics}
                        streak={singleHabitStreak(habit, logs, today, restPeriods)}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          )}
          {!scheduled.length && (
            <Empty
              text={tx(locale, habits.length ? "noHabitsToday" : "noHabitsYet")}
              action={tx(locale, "createHabit")}
              onAction={onHabit}
            />
          )}
          {!restToday && (
            <button
              type="button"
              className="text-button rest-link"
              onClick={() => setRestDialog(true)}
            >
              <Palmtree aria-hidden="true" />
              {tx(locale, "pauseHabits")}
            </button>
          )}
          {restDialog && (
            <RestPeriodDialog
              locale={locale}
              onClose={() => setRestDialog(false)}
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

function nextActionText(locale: Locale, action: NextAction) {
  switch (action.kind) {
    case "createArea":
      return {
        title: tx(locale, "nextCreateArea"),
        cta: tx(locale, "addArea"),
      };
    case "createHabit":
      return {
        title: tx(locale, "nextCreateHabit"),
        cta: tx(locale, "startNow"),
      };
    case "createGoal":
      return {
        title: tx(locale, "nextCreateGoal"),
        cta: tx(locale, "viewGoals"),
      };
    case "pendingHabits":
      return {
        title: txf(locale, "nextPendingHabits", {
          count: String(action.count),
        }),
        detail: action.names.join(" · "),
        cta: tx(locale, "goToHabits"),
      };
    case "dueTasks":
      return {
        title: txf(locale, "nextDueTasks", { count: String(action.count) }),
        detail: action.names.join(" · "),
        cta: tx(locale, "goToTasks"),
      };
    case "overdueGoal":
      return {
        title: txf(locale, "nextOverdueGoal", { name: action.name }),
        detail: txf(locale, "daysLate", { days: String(action.days) }),
        cta: tx(locale, "review"),
      };
    case "goalDueSoon":
      return {
        title: txf(locale, "nextGoalDueSoon", { name: action.name }),
        detail:
          action.days === 0
            ? tx(locale, "dueToday")
            : `${action.days} ${tx(locale, "daysLeft")}`,
        cta: tx(locale, "review"),
      };
    case "logMoney":
      return {
        title: tx(locale, "nextLogMoney"),
        detail: action.days
          ? txf(locale, "daysWithoutMovements", { days: String(action.days) })
          : undefined,
        cta: tx(locale, "logNow"),
      };
    case "allDone":
      return { title: tx(locale, "nextAllDone") };
  }
}

const SETUP_KINDS: NextAction["kind"][] = [
  "createArea",
  "createHabit",
  "createGoal",
];

function NextUp({
  locale,
  actions,
  counts,
  dueTasks,
  onAction,
}: {
  locale: Locale;
  actions: NextAction[];
  counts: GoalDeadlineCounts;
  dueTasks: number;
  onAction: (action: NextAction) => void;
}) {
  // Plegado por defecto para no empujar el registro hacia abajo; abierto
  // mientras falten los primeros pasos de configuración, salvo que la
  // persona lo pliegue.
  const [userOpen, setUserOpen] = useState<boolean>();
  const open =
    userOpen ?? actions.some((action) => SETUP_KINDS.includes(action.kind));
  return (
    <section
      className={`panel next-up${open ? " open" : ""}`}
      aria-labelledby="next-up-title"
    >
      <button
        type="button"
        className="next-up-toggle"
        aria-expanded={open}
        aria-controls="next-up-list"
        onClick={() => setUserOpen(!open)}
      >
        <Sparkles aria-hidden="true" />
        <span id="next-up-title" className="next-up-title">
          {tx(locale, "nextUp")}
        </span>
        <span className="next-up-counts">
          {dueTasks > 0 && (
            <span className="next-up-count tasks">
              {txf(locale, "tasksDue", { count: String(dueTasks) })}
            </span>
          )}
          {counts.overdue > 0 && (
            <span className="next-up-count overdue">
              {txf(locale, "overdueCount", { count: String(counts.overdue) })}
            </span>
          )}
          {counts.upcoming > 0 && (
            <span className="next-up-count">
              {txf(locale, "upcomingCount", { count: String(counts.upcoming) })}
            </span>
          )}
          {!counts.overdue && !counts.upcoming && !dueTasks && (
            <span className="next-up-count calm">
              {tx(locale, "noDeadlines")}
            </span>
          )}
        </span>
        <ChevronDown className="next-up-chevron" aria-hidden="true" />
      </button>
      {open && (
        <ul id="next-up-list">
          {actions.map((action, index) => {
            const text = nextActionText(locale, action);
            return (
              <li
                key={`${action.kind}-${index}`}
                className={`next-up-item ${action.kind}`}
              >
                <div>
                  <strong>{text.title}</strong>
                  {text.detail && <small>{text.detail}</small>}
                </div>
                {text.cta && (
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => onAction(action)}
                  >
                    {text.cta}
                    <ArrowRight aria-hidden="true" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
