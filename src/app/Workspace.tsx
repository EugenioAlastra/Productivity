import type React from "react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { BarChart3, Flame, Settings, Target, WalletCards } from "lucide-react";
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
  localDate,
  quarterFor,
} from "../domain";
import { habitBestStreak } from "../habitAnalytics";
import { deriveThemePalette } from "../color";
import { sendDueGoalReminders } from "../goalNotifications";
import {
  signOut,
  supabaseConfigured,
  synchronize,
  type SyncViewState,
} from "../supabase";
import { syncLabel } from "./format";
import {
  CASH_OPENING_BALANCE_MINOR,
  DIGITAL_OPENING_BALANCE_MINOR,
  EMPTY_PROJECTS,
  FINANCE_OPENING_BALANCE_AT,
  PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR,
  type Tab,
  updateProfile,
} from "./shared";
import { InvestmentDialog, MovementDialog } from "../components/financeDialogs";
import {
  AreaDialog,
  GoalDialog,
  HabitDialog,
} from "../components/planningDialogs";
import { Nav } from "../components/ui";
import { ConfirmHost } from "../components/ConfirmHost";
import { type CopyKey, tx } from "../i18n/copy";
import { Today } from "../pages/Today";

// Today is the landing page; the other pages load on demand (all chunks are
// still precached by the service worker, so they keep working offline).
const GoalsPage = lazy(() =>
  import("../pages/Goals").then((module) => ({ default: module.GoalsPage })),
);
const HabitsPage = lazy(() =>
  import("../pages/Habits").then((module) => ({ default: module.HabitsPage })),
);
const FinancePage = lazy(() =>
  import("../pages/Finance").then((module) => ({ default: module.FinancePage })),
);
const ProgressPage = lazy(() =>
  import("../pages/Progress").then((module) => ({
    default: module.ProgressPage,
  })),
);
const SettingsPage = lazy(() =>
  import("../pages/Settings").then((module) => ({
    default: module.SettingsPage,
  })),
);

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
    ) ?? [];
  const projects =
    useLiveQuery(
      () => db.projects.filter((project) => !project.archived).toArray(),
      [],
    ) ?? EMPTY_PROJECTS;
  const storedHabits =
    useLiveQuery(
      () => db.habits.filter((habit) => !habit.archived).toArray(),
      [],
    ) ?? [];
  const habits = activeHabitsForAreas(storedHabits, areas);
  const logs = useLiveQuery(() => db.habitLogs.toArray(), []) ?? [];
  const calculatedHabitStreakRecord = habitBestStreak(
    habits,
    logs,
    localDate(new Date()),
  );
  const habitStreakRecord = Math.max(
    profile.habitStreakRecord ?? 0,
    calculatedHabitStreakRecord,
  );
  const finances =
    useLiveQuery(() => db.financialTransactions.toArray(), []) ?? [];
  const usdHoldings = useLiveQuery(() => db.usdHoldings.get("usd-holdings"), []);
  const usdInvestments = useLiveQuery(() => db.usdInvestments.toArray(), []) ?? [];
  const quarter = quarterFor();
  useEffect(() => {
    if (calculatedHabitStreakRecord <= (profile.habitStreakRecord ?? 0)) return;
    void updateProfile({ habitStreakRecord: calculatedHabitStreakRecord });
  }, [calculatedHabitStreakRecord, profile.habitStreakRecord]);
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
    const theme =
      profile.theme === "system"
        ? matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : profile.theme;
    document.documentElement.dataset.theme = theme;
    const palette = deriveThemePalette(profile.background ?? (theme === "dark" ? "#11120f" : "#f4f1e9"), profile.accent);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty("--accent", profile.accent);
    rootStyle.setProperty("--accent-text", palette.accentText);
    rootStyle.setProperty("--bg", palette.bg);
    rootStyle.setProperty("--surface", palette.surface);
    rootStyle.setProperty("--surface-2", palette.surface2);
    rootStyle.setProperty("--text", palette.text);
    rootStyle.setProperty("--muted", palette.muted);
    rootStyle.setProperty("--border", palette.border);
    rootStyle.setProperty("--line", palette.line);
    rootStyle.setProperty("--shadow", palette.shadow);
    document.documentElement.lang = locale;
  }, [profile.theme, profile.accent, profile.background, locale]);
  useEffect(() => {
    if (!profile.notificationsEnabled) return;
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
  const nav: { tab: Tab; icon: React.ReactNode; label: CopyKey }[] = [
    { tab: "today", icon: <BarChart3 />, label: "today" },
    { tab: "goals", icon: <Target />, label: "goals" },
    { tab: "habits", icon: <Flame />, label: "habits" },
    { tab: "finance", icon: <WalletCards />, label: "finance" },
    { tab: "progress", icon: <BarChart3 />, label: "progress" },
  ];
  const go = (next: Tab) => {
    setTab(next);
  };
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
        {tab === "habits" && (
          <HabitsPage
            locale={locale}
            areas={areas}
            projects={projects}
            habits={habits}
            logs={logs}
            bestStreak={habitStreakRecord}
            quarter={quarter}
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
        </Suspense>
      </main>
      <nav className="bottom-nav">
        {nav.map((item) => (
          <button
            key={item.tab}
            aria-label={tx(locale, item.label)}
            className={tab === item.tab ? "active" : ""}
            onClick={() => go(item.tab)}
          >
            {item.icon}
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
    </div>
  );
}
