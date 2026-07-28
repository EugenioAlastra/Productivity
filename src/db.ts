import Dexie, { type EntityTable } from 'dexie';
import type { Area, CalendarEvent, FocusSession, Habit, HabitLog, Profile, Project, Quarter, Task } from './domain';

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
  }
}

export const db = new ProductivityDatabase();
export const createId = () => crypto.randomUUID();
