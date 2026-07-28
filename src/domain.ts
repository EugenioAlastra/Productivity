export type Theme = 'light' | 'dark' | 'system';
export type AreaStatus = 'on-track' | 'at-risk';
export type CalendarViewMode = 'day' | 'four-days' | 'week' | 'month' | 'year' | 'agenda';

export interface Profile {
  id: string;
  nickname: string;
  onboardingDone: boolean;
  setupVersion: number;
  theme: Theme;
  accent: string;
  language: 'es' | 'en';
  notificationsEnabled: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  googleEmail?: string;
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
}

export interface Project {
  id: string;
  areaId: string;
  name: string;
  reason?: string;
  measurableResult: string;
  completionCriteria: string;
  progressOverride?: number;
  endDate: string;
  completed: boolean;
  archived: boolean;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  areaId?: string;
  projectId?: string;
  dueDate?: string;
  reminderAt?: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface Habit {
  id: string;
  name: string;
  areaId: string;
  projectId?: string;
  frequency: 'daily' | 'weekdays' | 'weekly-count';
  daysOfWeek?: number[];
  weeklyTarget?: number;
  archived: boolean;
  createdAt: string;
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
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
}

export interface FocusSession {
  id: string;
  taskId?: string;
  plannedMinutes: number;
  actualMinutes: number;
  quality: 'full' | 'partial' | 'insufficient';
  completedAt: string;
}

export function quarterFor(date = new Date()) {
  const startMonth = Math.floor(date.getMonth() / 3) * 3;
  const start = new Date(date.getFullYear(), startMonth, 1);
  const end = new Date(date.getFullYear(), startMonth + 3, 0);
  return {
    id: `${date.getFullYear()}-Q${Math.floor(startMonth / 3) + 1}`,
    startsAt: localDate(start),
    endsAt: localDate(end)
  };
}

export function localDate(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

export function taskCompletionRate(tasks: Task[]) {
  if (!tasks.length) return 0;
  return Math.round(tasks.filter(task => task.completed).length / tasks.length * 100);
}

export function completionRate(tasks: Task[]) {
  return taskCompletionRate(tasks);
}

export function objectiveProgress(project: Project, tasks: Task[]) {
  if (project.completed) return 100;
  if (project.progressOverride !== undefined) return project.progressOverride;
  return taskCompletionRate(tasks.filter(task => task.projectId === project.id));
}

export function areaProgress(areaId: string, projects: Project[], tasks: Task[]) {
  const related = projects.filter(project => project.areaId === areaId);
  if (!related.length) return 0;
  return Math.round(related.reduce((sum, project) => sum + objectiveProgress(project, tasks), 0) / related.length);
}

export function expectedQuarterProgress(startsAt: string, endsAt: string, now = new Date()) {
  const start = new Date(`${startsAt}T00:00:00`);
  const end = new Date(`${endsAt}T23:59:59`);
  if (now <= start) return 0;
  if (now >= end) return 100;
  return Math.round((now.getTime() - start.getTime()) / (end.getTime() - start.getTime()) * 100);
}

export function areaStatus(areaId: string, projects: Project[], tasks: Task[], expected: number): AreaStatus {
  const related = projects.filter(project => project.areaId === areaId);
  const overdue = related.some(project => !project.completed && new Date(`${project.endDate}T23:59:59`) < new Date());
  return overdue || areaProgress(areaId, projects, tasks) + 15 < expected ? 'at-risk' : 'on-track';
}

export function isHabitScheduled(habit: Habit, date: Date) {
  if (habit.frequency === 'daily') return true;
  if (habit.frequency === 'weekdays') return (habit.daysOfWeek ?? [1, 2, 3, 4, 5]).includes(date.getDay());
  return true;
}

export function activeProjects(projects: Project[]) {
  return projects.filter(project => !project.archived);
}

export function referencesAfterAreaDeletion(areaId: string, tasks: Task[]) {
  return tasks
    .filter(task => task.areaId === areaId)
    .map(task => ({ ...task, areaId: undefined, projectId: undefined }));
}

export function referencesAfterProjectDeletion(projectId: string, tasks: Task[], habits: Habit[]) {
  return {
    tasks: tasks.filter(task => task.projectId === projectId).map(task => ({ ...task, projectId: undefined })),
    habits: habits.filter(habit => habit.projectId === projectId).map(habit => ({ ...habit, projectId: undefined }))
  };
}
