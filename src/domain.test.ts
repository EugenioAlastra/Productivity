import { describe, expect, it } from "vitest";
import {
  activeProjects,
  areaProgress,
  areaStatus,
  budgetUsage,
  classifyPendingTasks,
  completionRate,
  equalWeights,
  expectedQuarterProgress,
  financialSummary,
  generalProgressStatus,
  objectiveProgress,
  inferLegacyClassification,
  isValidFinancialClassification,
  migrateLegacyTask,
  milestoneToProject,
  quarterFor,
  quartersForYear,
  referencesAfterAreaDeletion,
  referencesAfterProjectDeletion,
  sleepDurationMinutes,
  validLifeScore,
  type Budget,
  type FinancialTransaction,
  type Habit,
  type Project,
  type Task,
} from "./domain";

const task = (completed: boolean): Task => ({
  id: crypto.randomUUID(),
  title: "Test",
  completed,
  createdAt: new Date().toISOString(),
});

describe("progreso provisional", () => {
  it("calcula el porcentaje simple de tareas completadas", () => {
    expect(completionRate([task(true), task(false)])).toBe(50);
  });
});

describe("nuevo bloque anual y sensible", () => {
  it("clasifica tareas sin perder su fecha original", () => {
    const tasks = [
      { ...task(false), id: "late", scheduledDate: "2026-07-01" },
      { ...task(false), id: "today", scheduledDate: "2026-07-28" },
      { ...task(false), id: "future", scheduledDate: "2026-08-01" },
      { ...task(false), id: "none" },
      { ...task(true), id: "done", scheduledDate: "2026-07-28" },
    ];
    const groups = classifyPendingTasks(tasks, "2026-07-28");
    expect(groups.overdue[0]).toMatchObject({
      id: "late",
      scheduledDate: "2026-07-01",
    });
    expect(groups.today.map((item) => item.id)).toEqual(["today"]);
    expect(groups.upcoming.map((item) => item.id)).toEqual(["future"]);
    expect(groups.unscheduled.map((item) => item.id)).toEqual(["none"]);
  });

  it("migra dueDate histórico a fecha de ejecución sin perder el límite", () => {
    expect(
      migrateLegacyTask({ id: "legacy", dueDate: "2026-08-15" }),
    ).toMatchObject({
      id: "legacy",
      dueDate: "2026-08-15",
      scheduledDate: "2026-08-15",
      quarterId: "2026-Q3",
    });
  });

  it("define los cuatro trimestres calendario", () => {
    expect(
      quartersForYear(2026).map((item) => [item.startsAt, item.endsAt]),
    ).toEqual([
      ["2026-01-01", "2026-03-31"],
      ["2026-04-01", "2026-06-30"],
      ["2026-07-01", "2026-09-30"],
      ["2026-10-01", "2026-12-31"],
    ]);
  });

  it("valida la rueda y calcula sueño al cruzar medianoche", () => {
    expect(validLifeScore(10)).toBe(true);
    expect(validLifeScore(5.5)).toBe(false);
    expect(validLifeScore(11)).toBe(false);
    expect(sleepDurationMinutes("2026-07-28T23:00", "2026-07-29T07:30")).toBe(
      510,
    );
  });

  it("mantiene importes monetarios en unidades menores enteras", () => {
    const items: FinancialTransaction[] = [
      {
        id: "i",
        type: "income",
        amountMinor: 10005,
        currency: "ARS",
        date: "2026-07-01",
        createdAt: "",
      },
      {
        id: "e",
        type: "expense",
        amountMinor: 2501,
        currency: "ARS",
        date: "2026-07-02",
        categoryId: "food",
        createdAt: "",
      },
    ];
    expect(financialSummary(items)).toEqual({
      income: 10005,
      expense: 2501,
      balance: 7504,
    });
    const budget: Budget = {
      id: "b",
      name: "Comida",
      period: "monthly",
      periodKey: "2026-07",
      amountMinor: 5000,
      currency: "ARS",
      categoryId: "food",
      warningPercent: 80,
      createdAt: "",
    };
    expect(budgetUsage(budget, items)).toEqual({
      used: 2501,
      remaining: 2499,
      percent: 50,
    });
  });

  it("valida clasificaciones según el tipo y migra sólo inferencias seguras", () => {
    expect(isValidFinancialClassification("expense", "smallExpense")).toBe(
      true,
    );
    expect(isValidFinancialClassification("expense", "occasional")).toBe(false);
    expect(isValidFinancialClassification("income", "occasional")).toBe(true);
    expect(
      inferLegacyClassification({ type: "expense", recurring: true }),
    ).toBe("fixed");
    expect(inferLegacyClassification({ type: "expense" })).toBeUndefined();
  });
});

const project = (patch: Partial<Project> = {}): Project => ({
  id: crypto.randomUUID(),
  areaId: "health",
  name: "Objetivo",
  measurableResult: "Resultado",
  completionCriteria: "Criterio",
  endDate: "2026-09-30",
  completed: false,
  archived: false,
  createdAt: "2026-07-01T00:00:00.000Z",
  ...patch,
});

describe("planificación trimestral", () => {
  it("usa trimestres calendario fijos", () => {
    expect(quarterFor(new Date("2026-07-23T12:00:00"))).toEqual({
      id: "2026-Q3",
      startsAt: "2026-07-01",
      endsAt: "2026-09-30",
    });
  });

  it("el objetivo es binario y las tareas no lo completan", () => {
    const goal = project({ weight: 50 });
    expect(
      objectiveProgress(goal, [{ ...task(true), projectId: goal.id }]),
    ).toBe(0);
    expect(
      objectiveProgress({
        ...goal,
        completed: true,
        completedAt: "2026-07-20T00:00:00Z",
      }),
    ).toBe(100);
    expect(
      objectiveProgress(
        { ...goal, completed: true, completedAt: "2026-08-20T00:00:00Z" },
        [],
        new Date("2026-07-31T23:59:59Z"),
      ),
    ).toBe(0);
  });

  it("da el mismo peso a todos los objetivos activos", () => {
    const projects = [
      project({
        id: "a",
        weight: 40,
        completed: true,
        completedAt: "2026-07-20T00:00:00Z",
      }),
      project({ id: "b", weight: 60 }),
    ];
    expect(areaProgress("health", projects, [])).toBe(50);
    expect(areaStatus("health", projects, [], 50)).toBe("on-track");
    expect(areaStatus("health", projects, [], 44)).toBe("ahead");
  });

  it("clasifica el estado general con umbrales 5 y 20", () => {
    expect(generalProgressStatus(100, 100)).toBe("completed");
    expect(generalProgressStatus(45, 50)).toBe("good");
    expect(generalProgressStatus(30, 50)).toBe("fair");
    expect(generalProgressStatus(29, 50)).toBe("poor");
  });

  it("redistribuye pesos con suma exacta de 100", () => {
    expect(equalWeights(3)).toEqual([33.33, 33.33, 33.34]);
  });

  it("convierte hitos en objetivos sin perder identidad ni historial", () => {
    expect(
      milestoneToProject({
        id: "m1",
        name: "Diez entrevistas",
        areaId: "work",
        quarterId: "2026-Q3",
        plannedDate: "2026-08-31",
        completed: true,
        completedAt: "2026-08-20T12:00:00Z",
        createdAt: "2026-07-01T12:00:00Z",
      }),
    ).toMatchObject({
      id: "m1",
      areaId: "work",
      endDate: "2026-08-31",
      completedAt: "2026-08-20T12:00:00Z",
      quarterIds: ["2026-Q3"],
    });
  });

  it("calcula el progreso temporal entre inicio y cierre", () => {
    expect(
      expectedQuarterProgress(
        "2026-07-01",
        "2026-09-30",
        new Date("2026-07-01T00:00:00"),
      ),
    ).toBe(0);
    expect(
      expectedQuarterProgress(
        "2026-07-01",
        "2026-09-30",
        new Date("2026-10-01T00:00:00"),
      ),
    ).toBe(100);
  });

  it("interpola el progreso esperado entre fechas ponderadas", () => {
    const expected = expectedQuarterProgress(
      "2026-07-01",
      "2026-09-30",
      new Date("2026-07-31T23:59:59"),
      [
        project({ endDate: "2026-07-31", weight: 40 }),
        project({ endDate: "2026-09-30", weight: 60 }),
      ],
    );
    expect(expected).toBeCloseTo(40, 1);
  });

  it("excluye objetivos archivados sin destruirlos", () => {
    expect(
      activeProjects([project(), project({ archived: true })]),
    ).toHaveLength(1);
  });

  it("desvincula referencias al eliminar áreas u objetivos", () => {
    const linkedTask = { ...task(false), areaId: "health", projectId: "goal" };
    const habit: Habit = {
      id: "habit",
      name: "Caminar",
      areaId: "health",
      projectId: "goal",
      frequency: "daily",
      archived: false,
      createdAt: "2026-07-01T00:00:00.000Z",
    };
    expect(
      referencesAfterAreaDeletion("health", [linkedTask])[0],
    ).toMatchObject({ areaId: undefined, projectId: undefined });
    const references = referencesAfterProjectDeletion(
      "goal",
      [linkedTask],
      [habit],
    );
    expect(references.tasks[0].projectId).toBeUndefined();
    expect(references.habits[0].projectId).toBeUndefined();
  });
});
