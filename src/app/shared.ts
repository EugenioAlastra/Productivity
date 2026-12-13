import { useEffect, useState } from "react";
import { db } from "../db";
import {
  type Area,
  type Profile,
  type Project,
  areaStatus,
  carriedAreaProgress,
  equalWeights,
  expectedQuarterProgress,
  FINANCE_OPENING_BALANCE_REVISION,
  LEGACY_CASH_OPENING_BALANCE_MINOR,
  LEGACY_DIGITAL_OPENING_BALANCE_MINOR,
  localDate,
  newUserFinanceOpeningFields,
  objectiveProgress,
  quarterIdForDate,
} from "../domain";

export type Tab = "today" | "goals" | "habits" | "finance" | "progress" | "settings";
export type Locale = Profile["language"];
export const PROFILE_ID = "local-user";
export const SETUP_VERSION = 2;
export const EMPTY_PROJECTS: Project[] = [];
export function useCurrentLocalDate() {
  const [today, setToday] = useState(() => localDate(new Date()));

  useEffect(() => {
    let timeout = 0;
    const refresh = () => setToday(localDate(new Date()));
    const scheduleMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      timeout = window.setTimeout(() => {
        refresh();
        scheduleMidnight();
      }, nextMidnight.getTime() - now.getTime() + 50);
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };

    scheduleMidnight();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  return today;
}
export const colors = [
  "#c7a75a",
  "#5b9cf6",
  "#52b788",
  "#d66d75",
  "#a78bfa",
  "#f59e0b",
];
export function createDefaultProfile(): Profile {
  return {
    id: PROFILE_ID,
    nickname: "",
    onboardingDone: false,
    setupVersion: 0,
    theme: "dark",
    accent: "#c7a75a",
    background: "#11120f",
    language: navigator.language.startsWith("en") ? "en" : "es",
    notificationsEnabled: true,
    ...newUserFinanceOpeningFields(new Date().toISOString()),
  };
}
export const CASH_OPENING_BALANCE_MINOR = LEGACY_CASH_OPENING_BALANCE_MINOR;
export const PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR = 2_985_000;
export const DIGITAL_OPENING_BALANCE_MINOR = LEGACY_DIGITAL_OPENING_BALANCE_MINOR;
export const FINANCE_OPENING_BALANCE_AT = new Date().toISOString();
export function financeOpeningState(profile: Profile) {
  const storedDigital = profile.digitalOpeningBalanceMinor;
  return {
    balances: {
      cash: profile.cashOpeningBalanceMinor ?? CASH_OPENING_BALANCE_MINOR,
      digital:
        storedDigital === undefined ||
        (profile.financeOpeningBalanceRevision !==
          FINANCE_OPENING_BALANCE_REVISION &&
          storedDigital === PREVIOUS_DIGITAL_OPENING_BALANCE_MINOR)
          ? DIGITAL_OPENING_BALANCE_MINOR
          : storedDigital,
    },
    startsAt: profile.financeOpeningBalanceAt ?? FINANCE_OPENING_BALANCE_AT,
  };
}
export function areaMetric(
  area: Area,
  projects: Project[],
  quarter: { id: string; startsAt: string; endsAt: string },
  cutoff: Date,
) {
  const goals = projects.filter(
    (project) =>
      project.areaId === area.id &&
      !project.archived &&
      quarterIdForDate(project.endDate) === quarter.id,
  );
  const completed = goals.filter(
    (goal) => goal.completed && objectiveProgress(goal, [], cutoff) === 100,
  ).length;
  const actual = carriedAreaProgress(area.id, projects, quarter, cutoff);
  const expected = expectedQuarterProgress(
    quarter.startsAt,
    quarter.endsAt,
    cutoff,
    goals.map((goal) => ({ ...goal, weight: 100 / goals.length })),
  );
  return {
    actual,
    expected,
    status: areaStatus(
      area.id,
      projects.filter(
        (project) =>
          !project.archived &&
          project.areaId === area.id &&
          project.endDate <= quarter.endsAt,
      ),
      [],
      expected,
      cutoff,
    ),
    completed,
    total: goals.length,
  };
}
export function withTimeout<T>(operation: Promise<T>, milliseconds: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("Onboarding storage timed out")),
      milliseconds,
    );
  });
  return Promise.race([operation, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}
export async function updateProfile(patch: Partial<Profile>) {
  await db.profiles.update(PROFILE_ID, patch);
}
export async function rebalanceGoalWeights(areaId: string, quarterId?: string) {
  const goals = await db.projects
    .where("areaId")
    .equals(areaId)
    .filter(
      (goal) =>
        !goal.archived &&
        (!quarterId || quarterIdForDate(goal.endDate) === quarterId),
    )
    .toArray();
  const weights = equalWeights(goals.length);
  await Promise.all(
    goals.map((goal, index) =>
      db.projects.update(goal.id, { weight: weights[index] }),
    ),
  );
}
export async function exportData() {
  const [
    areas,
    goals,
    habits,
    logs,
    finances,
    usdHoldings,
    usdInvestments,
    snapshots,
  ] = await Promise.all([
      db.areas.toArray(),
      db.projects.toArray(),
      db.habits.toArray(),
      db.habitLogs.toArray(),
      db.financialTransactions.toArray(),
      db.usdHoldings.toArray(),
      db.usdInvestments.toArray(),
      db.areaProgressSnapshots.toArray(),
    ]);
  const blob = new Blob(
    [
      JSON.stringify(
        {
          areas,
          goals,
          habits,
          habitLogs: logs,
          finances,
          usdHoldings,
          usdInvestments,
          progressSnapshots: snapshots,
        },
        null,
        2,
      ),
    ],
    { type: "application/json" },
  );
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `productivity-${localDate(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}
export async function shareProductivity(locale: Locale) {
  const data = {
    title: "Productivity",
    text:
      locale === "es"
        ? "Organizá tus objetivos, hábitos y finanzas con Productivity."
        : "Organize your goals, habits and finances with Productivity.",
    url: location.origin,
  };
  if (navigator.share) await navigator.share(data);
  else await navigator.clipboard.writeText(location.origin);
}
