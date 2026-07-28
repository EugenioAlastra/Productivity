import Dexie, { type EntityTable } from 'dexie';
import type { Area, AreaQuarterPlan, Budget, CalendarEvent, ExerciseSession, FinancialCategory, FinancialGoal, FinancialTransaction, FocusSession, Habit, HabitLog, Milestone, MonthlyAreaRating, MonthlyLifeReview, NutritionLog, Profile, Project, Quarter, SleepLog, Task, WellbeingLog, WorkoutRoutine } from './domain';
import { inferLegacyClassification, migrateLegacyTask } from './domain';

class ProductivityDatabase extends Dexie {
  profiles!: EntityTable<Profile, 'id'>;
  quarters!: EntityTable<Quarter, 'id'>;
  areas!: EntityTable<Area, 'id'>;
  projects!: EntityTable<Project, 'id'>;
  tasks!: EntityTable<Task, 'id'>;
  habits!: EntityTable<Habit, 'id'>;
  habitLogs!: EntityTable<HabitLog, 'id'>;
  calendarEvents!: EntityTable<CalendarEvent, 'id'>;
  focusSessions!: EntityTable<FocusSession, 'id'>;
  milestones!: EntityTable<Milestone, 'id'>;
  areaQuarterPlans!: EntityTable<AreaQuarterPlan, 'id'>;
  monthlyLifeReviews!: EntityTable<MonthlyLifeReview, 'id'>;
  monthlyAreaRatings!: EntityTable<MonthlyAreaRating, 'id'>;
  workoutRoutines!: EntityTable<WorkoutRoutine, 'id'>;
  exerciseSessions!: EntityTable<ExerciseSession, 'id'>;
  sleepLogs!: EntityTable<SleepLog, 'id'>;
  nutritionLogs!: EntityTable<NutritionLog, 'id'>;
  wellbeingLogs!: EntityTable<WellbeingLog, 'id'>;
  financialCategories!: EntityTable<FinancialCategory, 'id'>;
  financialTransactions!: EntityTable<FinancialTransaction, 'id'>;
  budgets!: EntityTable<Budget, 'id'>;
  financialGoals!: EntityTable<FinancialGoal, 'id'>;

  constructor() {
    super('productivity-local');
    this.version(1).stores({
      profiles: 'id',
      quarters: 'id, startsAt, endsAt',
      areas: 'id, quarterId, name, archived, createdAt',
      projects: 'id, areaId, endDate, completed',
      tasks: 'id, areaId, projectId, dueDate, completed, createdAt',
      habits: 'id, areaId, projectId, archived, createdAt',
      habitLogs: 'id, habitId, date, [habitId+date]',
      calendarEvents: 'id, startsAt, endsAt, googleEventId, updatedAt',
      focusSessions: 'id, taskId, completedAt'
    });
    this.version(2).stores({
      projects: 'id, areaId, endDate, completed, archived'
    }).upgrade(transaction => transaction.table('projects').toCollection().modify(project => {
      if (project.archived === undefined) project.archived = false;
    }));
    this.version(3).stores({
      areas: 'id, year, name, archived, createdAt, archivedAt',
      projects: 'id, areaId, endDate, completed, archived, *quarterIds',
      tasks: 'id, areaId, projectId, quarterId, scheduledDate, dueDate, completed, createdAt',
      milestones: 'id, areaId, projectId, quarterId, plannedDate, completed',
      areaQuarterPlans: 'id, areaId, quarterId, [areaId+quarterId]',
      monthlyLifeReviews: 'id, profileId, [year+month], updatedAt',
      monthlyAreaRatings: 'id, reviewId, areaId, [reviewId+areaId]',
      workoutRoutines: 'id, areaId, archived, createdAt',
      exerciseSessions: 'id, routineId, activity, date, areaId, projectId, habitId',
      sleepLogs: 'id, date, startsAt',
      nutritionLogs: 'id, occurredAt, mealType',
      wellbeingLogs: 'id, date',
      financialCategories: 'id, name, archived',
      financialTransactions: 'id, date, type, categoryId, currency, areaId, projectId',
      budgets: 'id, period, periodKey, categoryId',
      financialGoals: 'id, status, currency'
    }).upgrade(async transaction => {
      const now = new Date();
      await transaction.table('areas').toCollection().modify(area => {
        area.year ??= Number(String(area.quarterId ?? `${now.getFullYear()}-Q1`).slice(0, 4));
      });
      await transaction.table('projects').toCollection().modify(project => {
        project.quarterIds ??= [quarterForDate(project.endDate)];
      });
      await transaction.table('tasks').toCollection().modify(task => {
        Object.assign(task, migrateLegacyTask(task));
      });
    });
    this.version(4).stores({
      financialTransactions: 'id, date, type, classification, categoryId, currency, areaId, projectId'
    }).upgrade(transaction => transaction.table('financialTransactions').toCollection().modify(item => {
      item.classification ??= inferLegacyClassification(item);
    }));
  }
}

function quarterForDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  return `${date.getFullYear()}-Q${Math.floor(date.getMonth() / 3) + 1}`;
}

export const db = new ProductivityDatabase();
export const createId = () => crypto.randomUUID();
