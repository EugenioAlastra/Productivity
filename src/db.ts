import Dexie, { type EntityTable } from "dexie";
import type {
  Area,
  AreaProgressSnapshot,
  AreaQuarterPlan,
  Budget,
  CalendarEvent,
  ExerciseSession,
  FinancialCategory,
  FinancialGoal,
  FinancialTransaction,
  FocusSession,
  Habit,
  HabitLog,
  Milestone,
  MonthlyAreaRating,
  MonthlyLifeReview,
  NutritionLog,
  Profile,
  Project,
  Quarter,
  SleepLog,
  Task,
  UsdHoldings,
  UsdInvestment,
  WellbeingLog,
  WorkoutRoutine,
} from "./domain";
import {
  equalWeights,
  inferLegacyClassification,
  migrateLegacyTask,
  milestoneToProject,
} from "./domain";
import { createLocalId } from "./id";
import type { LocalSyncRecord } from "./sync";

export const SYNC_ENTITY_TABLES = [
  "profiles",
  "quarters",
  "areas",
  "projects",
  "habits",
  "habitLogs",
  "financialCategories",
  "financialTransactions",
  "budgets",
  "financialGoals",
  "areaProgressSnapshots",
  "usdHoldings",
  "usdInvestments",
] as const;

let suppressSyncHooks = false;
export function withoutSyncHooks<T>(operation: () => Promise<T>) {
  suppressSyncHooks = true;
  return operation().finally(() => {
    suppressSyncHooks = false;
  });
}

export class ProductivityDatabase extends Dexie {
  profiles!: EntityTable<Profile, "id">;
  quarters!: EntityTable<Quarter, "id">;
  areas!: EntityTable<Area, "id">;
  projects!: EntityTable<Project, "id">;
  tasks!: EntityTable<Task, "id">;
  habits!: EntityTable<Habit, "id">;
  habitLogs!: EntityTable<HabitLog, "id">;
  calendarEvents!: EntityTable<CalendarEvent, "id">;
  focusSessions!: EntityTable<FocusSession, "id">;
  milestones!: EntityTable<Milestone, "id">;
  areaQuarterPlans!: EntityTable<AreaQuarterPlan, "id">;
  monthlyLifeReviews!: EntityTable<MonthlyLifeReview, "id">;
  monthlyAreaRatings!: EntityTable<MonthlyAreaRating, "id">;
  workoutRoutines!: EntityTable<WorkoutRoutine, "id">;
  exerciseSessions!: EntityTable<ExerciseSession, "id">;
  sleepLogs!: EntityTable<SleepLog, "id">;
  nutritionLogs!: EntityTable<NutritionLog, "id">;
  wellbeingLogs!: EntityTable<WellbeingLog, "id">;
  financialCategories!: EntityTable<FinancialCategory, "id">;
  financialTransactions!: EntityTable<FinancialTransaction, "id">;
  budgets!: EntityTable<Budget, "id">;
  financialGoals!: EntityTable<FinancialGoal, "id">;
  areaProgressSnapshots!: EntityTable<AreaProgressSnapshot, "id">;
  syncRecords!: EntityTable<LocalSyncRecord, "key">;
  usdHoldings!: EntityTable<UsdHoldings, "id">;
  usdInvestments!: EntityTable<UsdInvestment, "id">;

  constructor(databaseName = "productivity-local") {
    super(databaseName);
    this.version(1).stores({
      profiles: "id",
      quarters: "id, startsAt, endsAt",
      areas: "id, quarterId, name, archived, createdAt",
      projects: "id, areaId, endDate, completed",
      tasks: "id, areaId, projectId, dueDate, completed, createdAt",
      habits: "id, areaId, projectId, archived, createdAt",
      habitLogs: "id, habitId, date, [habitId+date]",
      calendarEvents: "id, startsAt, endsAt, googleEventId, updatedAt",
      focusSessions: "id, taskId, completedAt",
    });
    this.version(2)
      .stores({
        projects: "id, areaId, endDate, completed, archived",
      })
      .upgrade((transaction) =>
        transaction
          .table("projects")
          .toCollection()
          .modify((project) => {
            if (project.archived === undefined) project.archived = false;
          }),
      );
    this.version(3)
      .stores({
        areas: "id, year, name, archived, createdAt, archivedAt",
        projects: "id, areaId, endDate, completed, archived, *quarterIds",
        tasks:
          "id, areaId, projectId, quarterId, scheduledDate, dueDate, completed, createdAt",
        milestones: "id, areaId, projectId, quarterId, plannedDate, completed",
        areaQuarterPlans: "id, areaId, quarterId, [areaId+quarterId]",
        monthlyLifeReviews: "id, profileId, [year+month], updatedAt",
        monthlyAreaRatings: "id, reviewId, areaId, [reviewId+areaId]",
        workoutRoutines: "id, areaId, archived, createdAt",
        exerciseSessions:
          "id, routineId, activity, date, areaId, projectId, habitId",
        sleepLogs: "id, date, startsAt",
        nutritionLogs: "id, occurredAt, mealType",
        wellbeingLogs: "id, date",
        financialCategories: "id, name, archived",
        financialTransactions:
          "id, date, type, categoryId, currency, areaId, projectId",
        budgets: "id, period, periodKey, categoryId",
        financialGoals: "id, status, currency",
      })
      .upgrade(async (transaction) => {
        const now = new Date();
        await transaction
          .table("areas")
          .toCollection()
          .modify((area) => {
            area.year ??= Number(
              String(area.quarterId ?? `${now.getFullYear()}-Q1`).slice(0, 4),
            );
          });
        await transaction
          .table("projects")
          .toCollection()
          .modify((project) => {
            project.quarterIds ??= [quarterForDate(project.endDate)];
          });
        await transaction
          .table("tasks")
          .toCollection()
          .modify((task) => {
            Object.assign(task, migrateLegacyTask(task));
          });
      });
    this.version(4)
      .stores({
        financialTransactions:
          "id, date, type, classification, categoryId, currency, areaId, projectId",
      })
      .upgrade((transaction) =>
        transaction
          .table("financialTransactions")
          .toCollection()
          .modify((item) => {
            item.classification ??= inferLegacyClassification(item);
          }),
      );
    this.version(5)
      .stores({
        projects:
          "id, areaId, endDate, completed, completedAt, archived, *quarterIds",
        tasks:
          "id, areaId, projectId, quarterId, scheduledDate, dueDate, completed, source, [remoteAccount+remoteId], createdAt",
        calendarEvents:
          "id, startsAt, endsAt, source, googleEventId, [remoteAccount+googleEventId], updatedAt",
        areaProgressSnapshots:
          "id, areaId, [year+month], [areaId+year+month], createdAt",
      })
      .upgrade(async (transaction) => {
        const projects = transaction.table("projects");
        const milestones = await transaction.table("milestones").toArray();
        for (const milestone of milestones) {
          const existing = await projects.get(milestone.id);
          if (!existing) await projects.put(milestoneToProject(milestone));
        }
        const allProjects = await projects.toArray();
        const byArea = new Map<string, typeof allProjects>();
        for (const project of allProjects) {
          const list = byArea.get(project.areaId) ?? [];
          list.push(project);
          byArea.set(project.areaId, list);
          if (project.completed && !project.completedAt)
            project.completedAt = project.createdAt;
          project.originalEndDate ??= project.endDate;
          await projects.put(project);
        }
        for (const list of byArea.values()) {
          if (list.every((project) => project.weight === undefined)) {
            const weights = equalWeights(list.length);
            await Promise.all(
              list.map((project, index) =>
                projects.update(project.id, { weight: weights[index] }),
              ),
            );
          }
        }
        await transaction
          .table("tasks")
          .toCollection()
          .modify((task) => {
            task.source ??= "local";
          });
        await transaction
          .table("calendarEvents")
          .toCollection()
          .modify((event) => {
            event.source ??= event.googleEventId ? "google" : "local";
          });
      });
    this.version(6)
      .stores({
        projects:
          "id, areaId, endDate, completed, completedAt, archived, *quarterIds",
        tasks:
          "id, areaId, projectId, quarterId, scheduledDate, dueDate, completed, source, [remoteAccount+remoteId], createdAt",
        calendarEvents:
          "id, startsAt, endsAt, source, googleEventId, [remoteAccount+googleEventId], updatedAt",
      })
      .upgrade(async (transaction) => {
        const projects = await transaction.table("projects").toArray();
        const groups = new Map<string, typeof projects>();
        for (const project of projects) {
          const quarterIds = project.quarterIds?.length
            ? project.quarterIds
            : [quarterForDate(project.endDate)];
          for (const quarterId of quarterIds) {
            const key = `${project.areaId}:${quarterId}`;
            const group = groups.get(key) ?? [];
            if (!project.archived) group.push(project);
            groups.set(key, group);
          }
        }
        for (const group of groups.values()) {
          const weights = equalWeights(group.length);
          await Promise.all(
            group.map((project, index) =>
              transaction
                .table("projects")
                .update(project.id, { weight: weights[index] }),
            ),
          );
        }
      });
    this.version(7).stores({
      syncRecords:
        "key, entityType, id, ownerId, syncStatus, updatedAt, deletedAt",
    });
    this.version(8).stores({
      usdHoldings: "id, updatedAt",
      usdInvestments: "id, name, category, updatedDate, createdAt",
    });
    this.installSyncHooks();
  }

  private installSyncHooks() {
    for (const tableName of SYNC_ENTITY_TABLES) {
      const table = this.table(tableName);
      table.hook("creating", (id, object) => {
        if (!suppressSyncHooks)
          queueSyncRecord(tableName, String(id ?? object.id), object);
      });
      table.hook("updating", (changes, id, object) => {
        if (!suppressSyncHooks)
          queueSyncRecord(tableName, String(id), { ...object, ...changes });
      });
      table.hook("deleting", (id, object) => {
        if (!suppressSyncHooks)
          queueSyncRecord(tableName, String(id), object, true);
      });
    }
  }
}

function queueSyncRecord(
  entityType: string,
  id: string,
  payload: unknown,
  deleted = false,
) {
  const timestamp = new Date().toISOString();
  setTimeout(() => {
    void db.syncRecords
      .get(`${entityType}:${id}`)
      .then((existing) =>
        db.syncRecords.put({
          key: `${entityType}:${id}`,
          entityType,
          id,
          ownerId: existing?.ownerId ?? "",
          payload,
          createdAt: existing?.createdAt ?? timestamp,
          updatedAt: timestamp,
          deletedAt: deleted ? timestamp : undefined,
          syncStatus: "pending",
        }),
      )
      .then(() => window.dispatchEvent(new Event("productivity:sync-request")));
  }, 0);
}

function quarterForDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}`;
}

export let db = new ProductivityDatabase();

export function localDatabaseName(scope?: string) {
  return scope
    ? `productivity-local-${encodeURIComponent(scope)}`
    : "productivity-signed-out";
}

export async function switchLocalDatabase(scope?: string) {
  const databaseName = localDatabaseName(scope);
  if (db.name === databaseName) return databaseName;
  const previous = db;
  const next = new ProductivityDatabase(databaseName);
  await next.open();
  db = next;
  previous.close();
  return databaseName;
}
export const createId = createLocalId;
