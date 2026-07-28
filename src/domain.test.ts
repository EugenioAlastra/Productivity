import { describe, expect, it } from 'vitest';
import {
  areaProgress, areaStatus, completionRate, expectedQuarterProgress, objectiveProgress,
  quarterFor, type Project, type Task
} from './domain';

const task = (completed: boolean): Task => ({ id: crypto.randomUUID(), title: 'Test', completed, createdAt: new Date().toISOString() });

describe('progreso provisional', () => {
  it('calcula el porcentaje simple de tareas completadas', () => {
    expect(completionRate([task(true), task(false)])).toBe(50);
  });
});

const project = (patch: Partial<Project> = {}): Project => ({
  id: crypto.randomUUID(), areaId: 'health', name: 'Objetivo', measurableResult: 'Resultado',
  completionCriteria: 'Criterio', endDate: '2026-09-30', completed: false,
  createdAt: '2026-07-01T00:00:00.000Z', ...patch
});

describe('planificación trimestral', () => {
  it('usa trimestres calendario fijos', () => {
    expect(quarterFor(new Date('2026-07-23T12:00:00'))).toEqual({
      id: '2026-Q3', startsAt: '2026-07-01', endsAt: '2026-09-30'
    });
  });

  it('calcula el objetivo por tareas y permite una corrección manual', () => {
    const goal = project();
    const tasks = [
      { ...task(true), projectId: goal.id },
      { ...task(false), projectId: goal.id }
    ];
    expect(objectiveProgress(goal, tasks)).toBe(50);
    expect(objectiveProgress({ ...goal, progressOverride: 65 }, tasks)).toBe(65);
  });

  it('promedia objetivos y marca riesgo si el avance queda 15 puntos detrás', () => {
    const projects = [project({ id: 'a', progressOverride: 20 }), project({ id: 'b', progressOverride: 40 })];
    expect(areaProgress('health', projects, [])).toBe(30);
    expect(areaStatus('health', projects, [], 50)).toBe('at-risk');
    expect(areaStatus('health', projects, [], 44)).toBe('on-track');
  });

  it('calcula el progreso temporal entre inicio y cierre', () => {
    expect(expectedQuarterProgress('2026-07-01', '2026-09-30', new Date('2026-07-01T00:00:00'))).toBe(0);
    expect(expectedQuarterProgress('2026-07-01', '2026-09-30', new Date('2026-10-01T00:00:00'))).toBe(100);
  });
});
