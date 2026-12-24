export type Theme = "light" | "dark" | "system";
export type AreaStatus = "ahead" | "on-track" | "at-risk" | "completed";
export type CalendarViewMode =
  | "day"
  | "four-days"
  | "week"
  | "month"
  | "year"
  | "agenda";

export interface Profile {
  id: string;
  nickname: string;
  onboardingDone: boolean;
  setupVersion: number;
  theme: Theme;
  accent: string;
  background?: string;
  language: "es" | "en";
  notificationsEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  /** Vibrate on habit check (default on). */
  hapticsEnabled?: boolean;
  /** Interface animations (default on; the OS reduced-motion setting still wins). */
  animationsEnabled?: boolean;
  notificationPrefs?: NotificationPrefs;
  googleEmail?: string;
  currency?: string;
  cashOpeningBalanceMinor?: number;
  digitalOpeningBalanceMinor?: number;
  financeOpeningBalanceAt?: string;
  financeOpeningBalanceRevision?: number;
  financeOpeningBalanceOrigin?:
    | "zero-default"
    | "legacy-preserved"
    | "user-reset";
  habitStreakRecord?: number;
}

export const FINANCE_OPENING_BALANCE_REVISION = 2;
export const LEGACY_CASH_OPENING_BALANCE_MINOR = 2_468_000;
export const LEGACY_DIGITAL_OPENING_BALANCE_MINOR = 12_985_000;
export const ZERO_FINANCE_DEFAULT_POLICY_AT = "2026-08-25T20:30:00.000Z";

export function newUserFinanceOpeningFields(createdAt: string) {
  return {
    cashOpeningBalanceMinor: 0,
    digitalOpeningBalanceMinor: 0,
    financeOpeningBalanceAt: createdAt,
    financeOpeningBalanceRevision: FINANCE_OPENING_BALANCE_REVISION,
    financeOpeningBalanceOrigin: "zero-default" as const,
  } satisfies Required<
    Pick<
      Profile,
      | "cashOpeningBalanceMinor"
      | "digitalOpeningBalanceMinor"
      | "financeOpeningBalanceAt"
      | "financeOpeningBalanceRevision"
      | "financeOpeningBalanceOrigin"
    >
  >;
}

export function shouldOfferLegacyFinanceReset(
  profile: Profile,
  transactionCount: number,
  accountCreatedAt?: string,
) {
  if (
    transactionCount > 0 ||
    profile.financeOpeningBalanceOrigin ||
    profile.cashOpeningBalanceMinor !== LEGACY_CASH_OPENING_BALANCE_MINOR ||
    profile.digitalOpeningBalanceMinor !== LEGACY_DIGITAL_OPENING_BALANCE_MINOR
  )
    return false;

  const policyAt = Date.parse(ZERO_FINANCE_DEFAULT_POLICY_AT);
  return [profile.financeOpeningBalanceAt, accountCreatedAt].some(
    (value) => value && Date.parse(value) >= policyAt,
  );
}

export interface Quarter {
  id: string;
  startsAt: string;
  endsAt: string;
  reviewCompleted: boolean;
  createdAt: string;
}

export interface Area {
  id: string;
  quarterId: string;
  name: string;
  desiredState: string;
  color: string;
  archived: boolean;
  createdAt: string;
  year?: number;
  description?: string;
  archivedAt?: string;
}

export interface Project {
  id: string;
  areaId: string;
  name: string;
  reason?: string;
  measurableResult: string;
  completionCriteria: string;
  progressOverride?: number;
  progressBeforeCompletion?: number;
  endDate: string;
  completed: boolean;
  completedAt?: string;
  weight?: number;
  originalEndDate?: string;
  archived: boolean;
  createdAt: string;
  quarterIds?: string[];
}

/** Step of a goal, assigned to a day. Its area is the goal's. */
export interface GoalTask {
  id: string;
  projectId: string;
  name: string;
  date: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

/** Cover photo, stored apart so editing its owner doesn't resend it. */
export interface CoverImage {
  /** Same id as the area (or goal) it belongs to. */
  id: string;
  dataUrl: string;
  /** Framing (see coverFrame.ts); centered without zoom when missing. */
  x?: number;
  y?: number;
  zoom?: number;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  areaId?: string;
  projectId?: string;
  dueDate?: string;
  scheduledDate?: string;
  scheduledTime?: string;
  quarterId?: string;
  reminderAt?: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  source?: "local" | "google";
  remoteId?: string;
  remoteAccount?: string;
  remoteListId?: string;
  remoteListName?: string;
  remoteUpdatedAt?: string;
  remoteUrl?: string;
  description?: string;
}

export interface Milestone {
  id: string;
  name: string;
  areaId?: string;
  projectId?: string;
  quarterId: string;
  plannedDate: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface AreaQuarterPlan {
  id: string;
  areaId: string;
  quarterId: string;
  desiredState: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyLifeReview {
  id: string;
  profileId: string;
  year: number;
  month: number;
  createdAt: string;
  updatedAt: string;
}
export interface MonthlyAreaRating {
  id: string;
  reviewId: string;
  areaId: string;
  areaNameSnapshot: string;
  areaDescriptionSnapshot?: string;
  score: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}
export interface AreaProgressSnapshot {
  id: string;
  areaId: string;
  year: number;
  month: number;
  areaName: string;
  desiredState: string;
  actual: number;
  expected: number;
  completedGoals: number;
  totalGoals: number;
  status: AreaStatus;
  cutoff: string;
  createdAt: string;
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  areaId?: string;
  archived: boolean;
  createdAt: string;
}
export interface ExerciseSession {
  id: string;
  routineId?: string;
  activity: string;
  date: string;
  durationMinutes: number;
  distanceKm?: number;
  notes?: string;
  areaId?: string;
  projectId?: string;
  habitId?: string;
  createdAt: string;
}
export interface SleepLog {
  id: string;
  date: string;
  startsAt: string;
  endsAt: string;
  quality?: number;
  note?: string;
  createdAt: string;
}
export interface NutritionLog {
  id: string;
  occurredAt: string;
  mealType: string;
  description: string;
  waterMl?: number;
  note?: string;
  attachmentName?: string;
  createdAt: string;
}
export interface WellbeingLog {
  id: string;
  date: string;
  energy: number;
  general: number;
  stress?: number;
  note?: string;
  createdAt: string;
}

export interface FinancialCategory {
  id: string;
  name: string;
  color: string;
  archived: boolean;
  createdAt: string;
}
export type FinancialClassification =
  | "fixed"
  | "variable"
  | "smallExpense"
  | "occasional";
export type MoneyKind = "cash" | "digital";
export interface FinancialTransaction {
  id: string;
  type: "income" | "expense";
  classification?: FinancialClassification;
  moneyKind?: MoneyKind;
  amountMinor: number;
  currency: string;
  date: string;
  time?: string;
  categoryId?: string;
  categoryName?: string;
  description?: string;
  paymentMethod?: string;
  recurring?: boolean;
  areaId?: string;
  projectId?: string;
  createdAt: string;
}
export interface Budget {
  id: string;
  name: string;
  period: "monthly" | "quarterly";
  periodKey: string;
  amountMinor: number;
  currency: string;
  categoryId?: string;
  /** Limits the budget to one expense classification (fixed, variable, ant expense). */
  classification?: FinancialClassification;
  /** Limits the budget to expenses with this description (case-insensitive), e.g. "Supermercado". */
  description?: string;
  /** periodKey "recurring": the same amount applies every month. */
  warningPercent: number;
  createdAt: string;
}
export interface FinancialGoal {
  id: string;
  name: string;
  targetMinor: number;
  currentMinor: number;
  currency: string;
  dueDate?: string;
  status: "active" | "completed" | "archived";
  createdAt: string;
}

export interface UsdHoldings {
  id: "usd-holdings";
  savingsMinor: number;
  cashSavingsMinor?: number;
  digitalSavingsMinor?: number;
  updatedAt: string;
}

export interface UsdInvestment {
  id: string;
  name: string;
  balanceAdjustment?: boolean;
  category?: string;
  investedMinor: number;
  currentMinor: number;
  updatedDate: string;
  note?: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  areaId: string;
  projectId?: string;
  frequency: "daily" | "weekdays" | "weekly-count";
  daysOfWeek?: number[];
  weeklyTarget?: number;
  /** check (default): done/not done. quantity: reach `target`. reduce: stay at or below `target`. */
  kind?: HabitKind;
  /** Number written by the user for quantity/reduce habits. */
  target?: number;
  /** Free-text unit written by the user (pages, minutes, cigarettes…). */
  unit?: string;
  archived: boolean;
  createdAt: string;
}

export interface NotificationPrefs {
  goalReminders: boolean;
  /** Local "HH:MM" for goal deadline reminders. */
  goalReminderTime: string;
  habitReminder: boolean;
  habitReminderTime: string;
  morningSummary: boolean;
  morningSummaryTime: string;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  goalReminders: true,
  goalReminderTime: "09:00",
  habitReminder: false,
  habitReminderTime: "20:00",
  morningSummary: false,
  morningSummaryTime: "07:30",
};

export type HabitKind = "check" | "quantity" | "reduce";

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
  /** Amount recorded for quantity/reduce habits. */
  value?: number;
}

export type RestReason = "rest" | "travel" | "sick" | "exams" | "other";

/** Days (inclusive) on which habits are paused: they neither count nor break streaks. */
export interface RestPeriod {
  id: string;
  startDate: string;
  endDate: string;
  reason: RestReason;
  note?: string;
  createdAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  allDay: boolean;
  recurrence?: string;
  location?: string;
  description?: string;
  attachmentName?: string;
  color: string;
  notificationMinutes?: number;
  timezone: string;
  googleEventId?: string;
  updatedAt: string;
  createdAt: string;
  source?: "local" | "google";
  remoteAccount?: string;
  remoteUrl?: string;
  remoteColorId?: string;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  plannedMinutes: number;
  actualMinutes: number;
  quality: "full" | "partial" | "insufficient";
  completedAt: string;
}

export function quarterFor(date = new Date()) {
  const startMonth = Math.floor(date.getMonth() / 3) * 3;
  const start = new Date(date.getFullYear(), startMonth, 1);
  const end = new Date(date.getFullYear(), startMonth + 3, 0);
  return {
    id: `${date.getFullYear()}-Q${Math.floor(startMonth / 3) + 1}`,
    startsAt: localDate(start),
    endsAt: localDate(end),
  };
}

export function quartersForYear(year: number) {
  return Array.from({ length: 4 }, (_, index) =>
    quarterFor(new Date(year, index * 3, 15)),
  );
}

export function quarterIdForDate(value: string) {
  const [year, month] = value.slice(0, 10).split("-").map(Number);
  return `${year}-Q${Math.floor((month - 1) / 3) + 1}`;
}

export function goalsDueWithin(
  projects: Project[],
  today: string,
  days: number,
  visibleAreaIds?: Iterable<string>,
) {
  const allowedAreas = visibleAreaIds ? new Set(visibleAreaIds) : undefined;
  const end = new Date(`${today}T12:00:00`);
  end.setDate(end.getDate() + days);
  const endDate = localDate(end);
  const open = projects
    .filter(
      (project) =>
        !project.archived &&
        !project.completed &&
        (!allowedAreas || allowedAreas.has(project.areaId)),
    )
    .sort((a, b) =>
      a.endDate.localeCompare(b.endDate) || a.name.localeCompare(b.name),
    );

  return {
    pending: open.filter((project) => project.endDate < today),
    upcoming: open.filter(
      (project) => project.endDate >= today && project.endDate <= endDate,
    ),
  };
}

export function goalsByDateForArea(
  projects: Project[],
  areaId: string,
  startsAt: string,
  endsAt: string,
) {
  return goalsByDateForAreas(projects, [areaId], startsAt, endsAt);
}

export function goalsByDateForAreas(
  projects: Project[],
  areaIds: Iterable<string>,
  startsAt: string,
  endsAt: string,
) {
  const grouped = new Map<string, Project[]>();
  const allowedAreas = new Set(areaIds);
  projects
    .filter((project) => {
      const date = project.endDate.slice(0, 10);
      return (
        allowedAreas.has(project.areaId) &&
        !project.archived &&
        date >= startsAt &&
        date <= endsAt
      );
    })
    .sort(
      (a, b) =>
        a.endDate.localeCompare(b.endDate) ||
        a.name.localeCompare(b.name) ||
        a.id.localeCompare(b.id),
    )
    .forEach((project) => {
      const date = project.endDate.slice(0, 10);
      grouped.set(date, [...(grouped.get(date) ?? []), project]);
    });
  return grouped;
}

export function goalCompletionSummary(
  projects: Pick<Project, "completed" | "archived">[],
) {
  const visible = projects.filter((project) => !project.archived);
  return {
    completed: visible.filter((project) => project.completed).length,
    total: visible.length,
  };
}

export function classifyPendingTasks(tasks: Task[], today: string) {
  const pending = tasks.filter((task) => !task.completed);
  return {
    overdue: pending.filter(
      (task) => task.scheduledDate && task.scheduledDate < today,
    ),
    today: pending.filter((task) => task.scheduledDate === today),
    upcoming: pending
      .filter((task) => task.scheduledDate && task.scheduledDate > today)
      .sort(taskScheduleSort),
    unscheduled: pending.filter((task) => !task.scheduledDate),
  };
}

export function taskScheduleSort(a: Task, b: Task) {
  return `${a.scheduledDate ?? "9999"}T${a.scheduledTime ?? "99:99"}`.localeCompare(
    `${b.scheduledDate ?? "9999"}T${b.scheduledTime ?? "99:99"}`,
  );
}

export function migrateLegacyTask<T extends Partial<Task>>(
  task: T,
): T & Pick<Task, "scheduledDate" | "quarterId"> {
  const scheduledDate = task.scheduledDate ?? task.dueDate;
  const quarterId =
    task.quarterId ??
    (scheduledDate
      ? quarterFor(new Date(`${scheduledDate}T12:00:00`)).id
      : undefined);
  return { ...task, scheduledDate, quarterId };
}

export function validLifeScore(score: number) {
  return Number.isInteger(score) && score >= 0 && score <= 10;
}
export function sleepDurationMinutes(startsAt: string, endsAt: string) {
  return Math.max(
    0,
    Math.round(
      (new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60000,
    ),
  );
}
export function financialSummary(
  items: FinancialTransaction[],
  openingBalances: { cash: number; digital: number } = {
    cash: 0,
    digital: 0,
  },
) {
  const income = items
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + item.amountMinor, 0);
  const expense = items
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + item.amountMinor, 0);
  const movementBalanceFor = (moneyKind: MoneyKind) =>
    items
      .filter((item) => (item.moneyKind ?? "digital") === moneyKind)
      .reduce(
        (balance, item) =>
          balance + (item.type === "income" ? item.amountMinor : -item.amountMinor),
        0,
      );
  return {
    income,
    expense,
    balance: income - expense,
    cashBalance: openingBalances.cash + movementBalanceFor("cash"),
    digitalBalance: openingBalances.digital + movementBalanceFor("digital"),
  };
}
export function budgetUsage(budget: Budget, items: FinancialTransaction[]) {
  const used = items
    .filter(
      (item) =>
        item.type === "expense" &&
        (!budget.categoryId || item.categoryId === budget.categoryId),
    )
    .reduce((sum, item) => sum + item.amountMinor, 0);
  return {
    used,
    remaining: budget.amountMinor - used,
    percent: budget.amountMinor
      ? Math.round((used / budget.amountMinor) * 100)
      : 0,
  };
}

export function isValidFinancialClassification(
  type: FinancialTransaction["type"],
  classification?: FinancialClassification,
) {
  if (!classification) return true;
  return type === "expense"
    ? ["fixed", "variable", "smallExpense"].includes(classification)
    : ["fixed", "variable", "occasional"].includes(classification);
}

export function inferLegacyClassification(
  item: Pick<FinancialTransaction, "type" | "recurring">,
): FinancialClassification | undefined {
  return item.recurring ? "fixed" : undefined;
}

export function milestoneToProject(milestone: Milestone): Project {
  return {
    id: milestone.id,
    areaId: milestone.areaId ?? "",
    name: milestone.name,
    measurableResult: milestone.name,
    completionCriteria: milestone.name,
    endDate: milestone.plannedDate,
    originalEndDate: milestone.plannedDate,
    completed: milestone.completed,
    completedAt: milestone.completedAt,
    archived: false,
    createdAt: milestone.createdAt,
    quarterIds: [milestone.quarterId],
  };
}

export function localDate(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function taskCompletionRate(tasks: Task[]) {
  if (!tasks.length) return 0;
  return Math.round(
    (tasks.filter((task) => task.completed).length / tasks.length) * 100,
  );
}

export function completionRate(tasks: Task[]) {
  return taskCompletionRate(tasks);
}

export const AREA_STATUS_TOLERANCE = 5;
export const GENERAL_PROGRESS_FAIR_GAP = 5;
export const GENERAL_PROGRESS_POOR_GAP = 20;

export function generalProgressStatus(actual: number, expected: number) {
  if (actual >= 100) return "completed" as const;
  const gap = expected - actual;
  if (gap <= GENERAL_PROGRESS_FAIR_GAP) return "good" as const;
  if (gap <= GENERAL_PROGRESS_POOR_GAP) return "fair" as const;
  return "poor" as const;
}

export function equalWeights(count: number) {
  if (count <= 0) return [];
  const base = Math.floor(10000 / count) / 100;
  const values = Array.from({ length: count }, () => base);
  values[values.length - 1] = Number((100 - base * (count - 1)).toFixed(2));
  return values;
}

export function validWeights(projects: Pick<Project, "weight">[]) {
  return (
    Math.abs(
      projects.reduce((sum, project) => sum + (project.weight ?? 0), 0) - 100,
    ) < 0.001
  );
}

export function objectiveProgress(
  project: Project,
  tasks: Task[] = [],
  cutoff?: Date,
) {
  void tasks;
  if (project.completed) {
    if (!project.completedAt) return cutoff ? 0 : 100;
    return !cutoff || new Date(project.completedAt) <= cutoff ? 100 : 0;
  }
  return Math.min(100, Math.max(0, project.progressOverride ?? 0));
}

export function areaProgress(
  areaId: string,
  projects: Project[],
  tasks: Task[] = [],
  cutoff?: Date,
) {
  void tasks;
  const related = projects.filter((project) => project.areaId === areaId);
  if (!related.length) return 0;
  return (
    related.reduce(
      (total, project) => total + objectiveProgress(project, [], cutoff),
      0,
    ) / related.length
  );
}

/**
 * Keeps an area's score continuous across calendar quarters.
 *
 * Every quarter starts from the score inherited from the previous one. Goals
 * that have not reached their deadline preserve that inherited score; once a
 * deadline has passed, every uncompleted goal subtracts 100 divided by the
 * number of goals in its quarter. Completing an overdue goal therefore restores
 * both its original quarter and every score carried forward from it.
 */
export function carriedAreaProgress(
  areaId: string,
  projects: Project[],
  quarter: Pick<Quarter, "id" | "endsAt">,
  cutoff = new Date(),
) {
  const related = projects.filter(
    (project) =>
      project.areaId === areaId &&
      !project.archived &&
      project.endDate <= quarter.endsAt,
  );
  if (!related.length) return 0;

  const goalsByQuarter = new Map<string, Project[]>();
  for (const project of related) {
    const quarterId = quarterIdForDate(project.endDate);
    const goals = goalsByQuarter.get(quarterId) ?? [];
    goals.push(project);
    goalsByQuarter.set(quarterId, goals);
  }

  const cutoffDate = localDate(cutoff);
  let score = 100;
  for (const [, goals] of [...goalsByQuarter.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const penalty =
      goals.reduce(
        (total, goal) =>
          total +
          (goal.endDate >= cutoffDate
            ? 0
            : goal.completed && objectiveProgress(goal, [], cutoff) === 100
              ? 0
              : 100),
        0,
      ) / goals.length;
    score -= penalty;
  }

  return Math.min(100, Math.max(0, score));
}

export function expectedQuarterProgress(
  startsAt: string,
  endsAt: string,
  now = new Date(),
  projects: Pick<Project, "endDate" | "weight">[] = [],
) {
  const start = new Date(`${startsAt}T00:00:00`);
  const end = new Date(`${endsAt}T23:59:59`);
  if (now <= start) return 0;
  if (now >= end) return 100;
  if (!projects.length)
    return (
      ((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) *
      100
    );
  const fallback = equalWeights(projects.length);
  const rawPoints = projects
    .map((project, index) => ({
      at: Math.min(
        end.getTime(),
        Math.max(
          start.getTime(),
          new Date(`${project.endDate || endsAt}T23:59:59`).getTime(),
        ),
      ),
      weight: project.weight ?? fallback[index],
    }))
    .sort((a, b) => a.at - b.at);
  const points = rawPoints.reduce<{ at: number; weight: number }[]>(
    (grouped, point) => {
      const last = grouped[grouped.length - 1];
      if (last?.at === point.at) last.weight += point.weight;
      else grouped.push({ ...point });
      return grouped;
    },
    [],
  );
  let previousAt = start.getTime();
  let previousProgress = 0;
  let cumulative = 0;
  for (const point of points) {
    cumulative += point.weight;
    if (now.getTime() <= point.at) {
      if (point.at === previousAt) return cumulative;
      return (
        previousProgress +
        ((cumulative - previousProgress) * (now.getTime() - previousAt)) /
          (point.at - previousAt)
      );
    }
    previousAt = point.at;
    previousProgress = cumulative;
  }
  return (
    previousProgress +
    ((100 - previousProgress) * (now.getTime() - previousAt)) /
      (end.getTime() - previousAt)
  );
}

export function areaStatus(
  areaId: string,
  projects: Project[],
  tasks: Task[],
  _expected?: number,
  cutoff = new Date(),
): AreaStatus {
  void tasks;
  const related = projects.filter(
    (project) => project.areaId === areaId && !project.archived,
  );
  if (
    related.length > 0 &&
    related.every(
      (project) =>
        project.completed && objectiveProgress(project, [], cutoff) === 100,
    )
  )
    return "completed";
  const cutoffDate = localDate(cutoff);
  if (
    related.some(
      (project) =>
        (!project.completed || objectiveProgress(project, [], cutoff) < 100) &&
        project.endDate < cutoffDate,
    )
  )
    return "at-risk";
  return "on-track";
}

export function progressStatus(actual: number, expected: number): AreaStatus {
  if (actual >= 100) return "completed";
  if (actual > expected + AREA_STATUS_TOLERANCE) return "ahead";
  if (actual < expected - AREA_STATUS_TOLERANCE) return "at-risk";
  return "on-track";
}

export function isHabitScheduled(habit: Habit, date: Date) {
  if (habit.frequency === "daily") return true;
  if (habit.frequency === "weekdays")
    return (habit.daysOfWeek ?? [1, 2, 3, 4, 5]).includes(date.getDay());
  if (habit.daysOfWeek?.length)
    return habit.daysOfWeek.includes(date.getDay());
  return true;
}

export function habitKind(habit: Pick<Habit, "kind">): HabitKind {
  return habit.kind ?? "check";
}

/** Whether a recorded value completes the habit for that day. */
export function habitValueCompletes(
  habit: Pick<Habit, "kind" | "target">,
  value: number,
) {
  if (!Number.isFinite(value) || value < 0) return false;
  const kind = habitKind(habit);
  if (kind === "check") return value > 0;
  const target = habit.target ?? (kind === "reduce" ? 0 : 1);
  return kind === "quantity" ? value >= target : value <= target;
}

/** Builds the log for one habit and day from the recorded value. */
export function habitLogFor(
  habit: Pick<Habit, "id" | "kind" | "target">,
  date: string,
  value: number,
): HabitLog {
  const kind = habitKind(habit);
  return {
    id: `${habit.id}-${date}`,
    habitId: habit.id,
    date,
    completed: habitValueCompletes(habit, value),
    ...(kind === "check" ? {} : { value }),
  };
}

/**
 * Logs that complete every still-pending habit of a day. Quantities reach their
 * target; habits to reduce keep the recorded value unless it exceeds the limit.
 */
export function pendingHabitCompletions(
  habits: Pick<Habit, "id" | "kind" | "target">[],
  logs: HabitLog[],
  date: string,
): HabitLog[] {
  return habits.flatMap((habit) => {
    const dayLogs = logs.filter(
      (log) => log.habitId === habit.id && log.date === date,
    );
    if (dayLogs.some((log) => log.completed)) return [];
    const kind = habitKind(habit);
    const value =
      kind === "reduce"
        ? Math.min(dayLogs[0]?.value ?? 0, habit.target ?? 0)
        : kind === "quantity"
          ? (habit.target ?? 1)
          : 1;
    return [habitLogFor(habit, date, value)];
  });
}

export function restPeriodFor(periods: RestPeriod[], date: string) {
  return periods.find(
    (period) => period.startDate <= date && date <= period.endDate,
  );
}

export function activeHabitsForAreas(habits: Habit[], areas: Area[]) {
  const activeAreaIds = new Set(
    areas.filter((area) => !area.archived).map((area) => area.id),
  );
  return habits.filter(
    (habit) => !habit.archived && activeAreaIds.has(habit.areaId),
  );
}

export function activeProjects(projects: Project[]) {
  return projects.filter((project) => !project.archived);
}

export function referencesAfterAreaDeletion(areaId: string, tasks: Task[]) {
  return tasks
    .filter((task) => task.areaId === areaId)
    .map((task) => ({ ...task, areaId: undefined, projectId: undefined }));
}

export function referencesAfterProjectDeletion(
  projectId: string,
  tasks: Task[],
  habits: Habit[],
) {
  return {
    tasks: tasks
      .filter((task) => task.projectId === projectId)
      .map((task) => ({ ...task, projectId: undefined })),
    habits: habits
      .filter((habit) => habit.projectId === projectId)
      .map((habit) => ({ ...habit, projectId: undefined })),
  };
}
