import type React from "react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { BarChart3, Flame, House, ListChecks, Settings, Target, WalletCards } from "lucide-react";
import { db } from "../db";
import {
  type Area,
  type FinancialTransaction,
  type Habit,
  type Profile,
  type Project,
  type UsdInvestment,
  activeHabitsForAreas,
  FINANCE_OPENING_BALANCE_REVISION,
  quarterFor,
} from "../domain";
import { habitBestStreak } from "../habitAnalytics";
import { taskBoard } from "../goalTasks";
import { sendDueGoalReminders } from "../goalNotifications";
import { syncPushSubscriptionSettings } from "../pushNotifications";
import {
  signOut,
  supabaseConfigured,
  synchronize,
  type SyncViewState,
} from "../supabase";
import { navLabel, syncLabel } from "./format";
import { motionEnabled } from "./theme";
import {
  CASH_OPENING_BALANCE_MINOR,
  DIGITAL_OPENING_BALANCE_MINOR,
  EMPTY_PROJECTS,
  FINANCE_OPENING_BALANCE_AT,
  PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR,
  type Tab,
  updateProfile,
  useCurrentLocalDate,
} from "./shared";
import { InvestmentDialog, MovementDialog } from "../components/financeDialogs";
import {
  AreaDialog,
  GoalDialog,
  HabitDialog,
} from "../components/planningDialogs";
import { Nav, NavBadge } from "../components/ui";
import { habitTouchedRecently } from "./habitFeedback";
import { ToastHost } from "../components/ToastHost";
import { showToast } from "../components/toast";
import { ConfirmHost } from "../components/ConfirmHost";
import { type CopyKey, tx, txf } from "../i18n/copy";
import { Today } from "../pages/Today";

// Today is the landing page; the other pages load on demand (all chunks are
// still precached by the service worker, so they keep working offline).
const loadGoals = () => import("../pages/Goals");
const loadTasks = () => import("../pages/Tasks");
const loadHabits = () => import("../pages/Habits");
const loadFinance = () => import("../pages/Finance");
const loadProgress = () => import("../pages/Progress");
const loadSettings = () => import("../pages/Settings");
const PAGE_LOADERS = [loadGoals, loadTasks, loadHabits, loadFinance, loadProgress, loadSettings];
const GoalsPage = lazy(() => loadGoals().then((module) => ({ default: module.GoalsPage })));
const TasksPage = lazy(() => loadTasks().then((module) => ({ default: module.TasksPage })));
const HabitsPage = lazy(() => loadHabits().then((module) => ({ default: module.HabitsPage })));
const FinancePage = lazy(() =>
  loadFinance().then((module) => ({ default: module.FinancePage })),
);
const ProgressPage = lazy(() =>
  loadProgress().then((module) => ({ default: module.ProgressPage })),
);
const SettingsPage = lazy(() =>
  loadSettings().then((module) => ({ default: module.SettingsPage })),
);
// One shared list while loading, so memoized calculations are not repeated.
const EMPTY: never[] = [];
const TAB_ORDER: Tab[] = ["today", "goals", "tasks", "habits", "finance", "progress", "settings"];

export function Workspace({
  profile,
  syncState,
}: {
  profile: Profile;
  syncState: SyncViewState;
}) {
  const locale = profile.language;
  const [tab, setTab] = useState<Tab>("today");
  const [areaDialog, setAreaDialog] = useState<Area | "new">();
  const [goalDialog, setGoalDialog] = useState<{
    areaId: string;
    goal?: Project;
    quarter: ReturnType<typeof quarterFor>;
  }>();
  const [habitDialog, setHabitDialog] = useState<Habit | "new">();
  const [movementDialog, setMovementDialog] = useState<
    FinancialTransaction | "new"
  >();
  const [investmentDialog, setInvestmentDialog] = useState<
    UsdInvestment | "new"
  >();
  const areas =
    useLiveQuery(
      () => db.areas.filter((area) => !area.archived).toArray(),
      [],
    ) ?? EMPTY;
  const projects =
    useLiveQuery(
      () => db.projects.filter((project) => !project.archived).toArray(),
      [],
    ) ?? EMPTY_PROJECTS;
  const storedHabits =
    useLiveQuery(
      () => db.habits.filter((habit) => !habit.archived).toArray(),
      [],
    ) ?? EMPTY;
  const habits = useMemo(
    () => activeHabitsForAreas(storedHabits, areas),
    [storedHabits, areas],
  );
  const logs = useLiveQuery(() => db.habitLogs.toArray(), []) ?? EMPTY;
  const goalTasks = useLiveQuery(() => db.goalTasks.toArray(), []) ?? EMPTY;
  const today = useCurrentLocalDate();
  const dueTasks = useMemo(() => {
    const board = taskBoard(goalTasks, projects, areas, today);
    return [...board.overdue, ...board.today].map(({ task }) => task);
  }, [goalTasks, projects, areas, today]);
  const restPeriods = useLiveQuery(() => db.restPeriods.toArray(), []) ?? EMPTY;
  const calculatedHabitStreakRecord = useMemo(
    () => habitBestStreak(habits, logs, today, restPeriods),
    [habits, logs, today, restPeriods],
  );
  const habitStreakRecord = Math.max(
    profile.habitStreakRecord ?? 0,
    calculatedHabitStreakRecord,
  );
  const finances =
    useLiveQuery(() => db.financialTransactions.toArray(), []) ?? EMPTY;
  const usdHoldings = useLiveQuery(() => db.usdHoldings.get("usd-holdings"), []);
  const usdInvestments = useLiveQuery(() => db.usdInvestments.toArray(), []) ?? EMPTY;
  const quarter = quarterFor();
  useEffect(() => {
    if (calculatedHabitStreakRecord <= (profile.habitStreakRecord ?? 0)) return;
    void updateProfile({ habitStreakRecord: calculatedHabitStreakRecord });
    // Celebrate only a record the user has just earned, not one recalculated on load.
    if (calculatedHabitStreakRecord >= 2 && habitTouchedRecently())
      showToast({
        message: txf(locale, "newBestStreak", {
          days: String(calculatedHabitStreakRecord),
        }),
        tone: "celebrate",
      });
  }, [calculatedHabitStreakRecord, profile.habitStreakRecord, locale]);
  useEffect(() => {
    if (
      profile.cashOpeningBalanceMinor !== undefined &&
      profile.digitalOpeningBalanceMinor !== undefined &&
      profile.financeOpeningBalanceAt &&
      profile.financeOpeningBalanceRevision === FINANCE_OPENING_BALANCE_REVISION
    )
      return;
    void updateProfile({
      cashOpeningBalanceMinor:
        profile.cashOpeningBalanceMinor ?? CASH_OPENING_BALANCE_MINOR,
      digitalOpeningBalanceMinor:
        profile.digitalOpeningBalanceMinor === undefined ||
        profile.digitalOpeningBalanceMinor ===
          PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR
          ? DIGITAL_OPENING_BALANCE_MINOR
          : profile.digitalOpeningBalanceMinor,
      financeOpeningBalanceAt:
        profile.financeOpeningBalanceAt ?? FINANCE_OPENING_BALANCE_AT,
      financeOpeningBalanceRevision: FINANCE_OPENING_BALANCE_REVISION,
    });
  }, [
    profile.cashOpeningBalanceMinor,
    profile.digitalOpeningBalanceMinor,
    profile.financeOpeningBalanceAt,
    profile.financeOpeningBalanceRevision,
  ]);
  useEffect(() => {
    // With Supabase the server sends push reminders; the in-page fallback is
    // only for local mode, so reminders are never duplicated.
    if (!profile.notificationsEnabled || supabaseConfigured) return;
    const checkReminders = () => {
      if (document.visibilityState === "visible")
        void sendDueGoalReminders(projects, locale).catch(() => undefined);
    };
    checkReminders();
    const interval = window.setInterval(checkReminders, 60_000);
    window.addEventListener("focus", checkReminders);
    document.addEventListener("visibilitychange", checkReminders);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", checkReminders);
      document.removeEventListener("visibilitychange", checkReminders);
    };
  }, [profile.notificationsEnabled, projects, locale]);
  const nav: { tab: Tab; icon: React.ReactNode; label: CopyKey; badge?: number }[] = [
    { tab: "today", icon: <House />, label: "today" },
    { tab: "goals", icon: <Target />, label: "goals" },
    { tab: "tasks", icon: <ListChecks />, label: "tasks", badge: dueTasks.length },
    { tab: "habits", icon: <Flame />, label: "habits" },
    { tab: "finance", icon: <WalletCards />, label: "finance" },
    { tab: "progress", icon: <BarChart3 />, label: "progress" },
  ];
  useEffect(() => {
    // Keep this device's subscription in the current language and time zone.
    if (profile.notificationsEnabled && supabaseConfigured)
      void syncPushSubscriptionSettings(locale).catch(() => undefined);
  }, [profile.notificationsEnabled, locale]);
  const go = (next: Tab) => {
    if (next === tab) return;
    // Slide toward the tab's side: forward to the right, back to the left.
    const direction =
      TAB_ORDER.indexOf(next) > TAB_ORDER.indexOf(tab) ? "forward" : "back";
    document.documentElement.dataset.navDirection = direction;
    const update = () => {
      setTab(next);
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    };
    const start = (
      document as Document & {
        startViewTransition?: (callback: () => void) => {
          finished: Promise<void>;
          skipTransition: () => void;
        };
      }
    ).startViewTransition;
    if (!start || !motionEnabled(profile)) {
      update();
      return;
    }
    // The content gets a transition name only while switching, so it never
    // changes stacking or containment the rest of the time.
    const root = document.documentElement;
    root.classList.add("navigating");
    let updated = false;
    const transition = start.call(document, () => {
      updated = true;
      flushSync(update);
    });
    // If the browser never captures a frame (background tab, throttled
    // rendering), skip the animation so the section still changes.
    const fallback = window.setTimeout(() => {
      if (!updated) transition.skipTransition();
    }, 350);
    void transition.finished.finally(() => {
      window.clearTimeout(fallback);
      root.classList.remove("navigating");
    });
  };
  // Load the other pages in the background so switching never shows an empty frame.
  useEffect(() => {
    const preload = () => PAGE_LOADERS.forEach((load) => void load());
    const idle = (window as Window & { requestIdleCallback?: (callback: () => void) => number })
      .requestIdleCallback;
    const handle = idle ? idle(preload) : window.setTimeout(preload, 1500);
    return () => {
      if (!idle) window.clearTimeout(handle);
    };
  }, []);
  const activeIndex = nav.findIndex((item) => item.tab === tab);
  return (
    <div className="app-shell compact-ui">
      <aside className="sidebar">
        <div className="brand-row">
          <img
            className="brand-small"
            src="/assets/productivity-symbol-ui-v2.png"
            alt=""
          />
          <strong>Productivity</strong>
        </div>
        {supabaseConfigured && (
          <button
            className={`sync-indicator ${syncState.status}`}
            onClick={() => void synchronize()}
            title={syncState.message}
          >
            {syncLabel(syncState, locale)}
          </button>
        )}
        {syncState.status === "error" && syncState.message && (
          <small className="sync-error" role="alert" title={syncState.message}>
            {tx(locale, "syncFailed")} {syncState.message}
          </small>
        )}
        <nav>
          {nav.map((item) => (
            <Nav
              key={item.tab}
              {...item}
              current={tab}
              onClick={go}
              locale={locale}
            />
          ))}
        </nav>
        <Nav
          tab="settings"
          icon={<Settings />}
          label="settings"
          current={tab}
          onClick={go}
          locale={locale}
        />
      </aside>
      <button
        className={`mobile-settings-button${tab === "settings" ? " active" : ""}`}
        aria-label={tx(locale, "settings")}
        onClick={() => go("settings")}
      >
        <Settings />
      </button>
      <main className="workspace">
        <Suspense fallback={<div className="loading" aria-busy="true" />}>
        <div className="page-view" key={tab}>
        {tab === "today" && (
          <Today
            profile={profile}
            accountCreatedAt={syncState.session?.user.created_at}
            areas={areas}
            projects={projects}
            habits={habits}
            logs={logs}
            bestStreak={habitStreakRecord}
            finances={finances}
            restPeriods={restPeriods}
            dueTasks={dueTasks}
            quarter={quarter}
            onHabit={() => setHabitDialog("new")}
            onManual={() => setMovementDialog("new")}
            onNavigate={go}
          />
        )}
        {tab === "goals" && (
          <GoalsPage
            locale={locale}
            areas={areas}
            projects={projects}
            onArea={setAreaDialog}
            onGoal={(areaId, goal, selectedQuarter) =>
              setGoalDialog({ areaId, goal, quarter: selectedQuarter })
            }
          />
        )}
        {tab === "tasks" && (
          <TasksPage
            locale={locale}
            areas={areas}
            projects={projects}
            tasks={goalTasks}
            onGoals={() => go("goals")}
          />
        )}
        {tab === "habits" && (
          <HabitsPage
            locale={locale}
            areas={areas}
            projects={projects}
            habits={habits}
            logs={logs}
            bestStreak={habitStreakRecord}
            quarter={quarter}
            restPeriods={restPeriods}
            haptics={profile.hapticsEnabled !== false}
            onHabit={setHabitDialog}
          />
        )}
        {tab === "finance" && (
          <FinancePage
            locale={locale}
            profile={profile}
            accountCreatedAt={syncState.session?.user.created_at}
            items={finances}
            holdings={usdHoldings}
            investments={usdInvestments}
            onManual={() => setMovementDialog("new")}
            onEdit={setMovementDialog}
            onInvestment={setInvestmentDialog}
          />
        )}
        {tab === "progress" && (
          <ProgressPage
            locale={locale}
            areas={areas}
            projects={projects}
            quarter={quarter}
            habits={habits}
            logs={logs}
            restPeriods={restPeriods}
            transactions={finances}
            currency={profile.currency ?? "ARS"}
            onNavigate={go}
          />
        )}
        {tab === "settings" && (
          <>
            <SettingsPage profile={profile} />
            <button className="ghost" onClick={() => void signOut()}>
              {tx(locale, "signOut")}
            </button>
          </>
        )}
        </div>
        </Suspense>
      </main>
      <nav className="bottom-nav" style={{ "--active-index": activeIndex, "--nav-count": nav.length } as React.CSSProperties}>
        {activeIndex >= 0 && <span className="bottom-nav-indicator" aria-hidden="true" />}
        {nav.map((item) => (
          <button
            key={item.tab}
            aria-label={navLabel(locale, item.label, item.badge)}
            className={tab === item.tab ? "active" : ""}
            aria-current={tab === item.tab ? "page" : undefined}
            onClick={() => go(item.tab)}
          >
            {item.icon}
            <NavBadge count={item.badge} />
            <span aria-hidden="true">{tx(locale, item.label)}</span>
          </button>
        ))}
      </nav>
      {areaDialog && (
        <AreaDialog
          locale={locale}
          existing={areaDialog === "new" ? undefined : areaDialog}
          quarterId={quarter.id}
          onClose={() => setAreaDialog(undefined)}
        />
      )}
      {goalDialog && (
        <GoalDialog
          locale={locale}
          areaId={goalDialog.areaId}
          existing={goalDialog.goal}
          quarter={goalDialog.quarter}
          onClose={() => setGoalDialog(undefined)}
        />
      )}
      {habitDialog && (
        <HabitDialog
          locale={locale}
          areas={areas}
          projects={projects}
          existing={habitDialog === "new" ? undefined : habitDialog}
          onClose={() => setHabitDialog(undefined)}
        />
      )}
      {movementDialog && (
        <MovementDialog
          locale={locale}
          currency={profile.currency ?? "ARS"}
          existing={movementDialog === "new" ? undefined : movementDialog}
          onClose={() => setMovementDialog(undefined)}
        />
      )}
      {investmentDialog && (
        <InvestmentDialog
          locale={locale}
          existing={
            investmentDialog === "new" ? undefined : investmentDialog
          }
          onClose={() => setInvestmentDialog(undefined)}
        />
      )}
      <ConfirmHost locale={locale} />
      <ToastHost />
    </div>
  );
}
