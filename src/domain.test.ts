import { describe, expect, it } from "vitest";
import {
  activeProjects,
  activeHabitsForAreas,
  areaProgress,
  areaStatus,
  budgetUsage,
  carriedAreaProgress,
  classifyPendingTasks,
  completionRate,
  equalWeights,
  expectedQuarterProgress,
  financialSummary,
  generalProgressStatus,
  goalCompletionSummary,
  goalsByDateForArea,
  goalsByDateForAreas,
  goalsDueWithin,
  objectiveProgress,
  inferLegacyClassification,
  isHabitScheduled,
  isValidFinancialClassification,
  migrateLegacyTask,
  milestoneToProject,
  newUserFinanceOpeningFields,
  quarterIdForDate,
  quarterFor,
  quartersForYear,
  referencesAfterAreaDeletion,
  referencesAfterProjectDeletion,
  shouldOfferLegacyFinanceReset,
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

describe("resumen de próximos objetivos", () => {
  const goal = (id: string, endDate: string, patch: Partial<Project> = {}): Project => ({
    id,
    areaId: patch.areaId ?? "work",
    name: id,
    measurableResult: "Resultado",
    completionCriteria: "Criterio",
    endDate,
    completed: false,
    archived: false,
    createdAt: "2026-08-01T00:00:00Z",
    ...patch,
  });

  it("incluye pendientes en cualquier ventana y ordena por vencimiento", () => {
    const projects = [
      goal("later", "2026-08-17"),
      goal("pending", "2026-08-09"),
      goal("soon", "2026-08-11"),
      goal("completed", "2026-08-12", { completed: true }),
      goal("archived", "2026-08-13", { archived: true }),
    ];

    expect(goalsDueWithin(projects, "2026-08-10", 7)).toEqual({
      pending: [expect.objectContaining({ id: "pending" })],
      upcoming: [
        expect.objectContaining({ id: "soon" }),
        expect.objectContaining({ id: "later" }),
      ],
    });
    expect(goalsDueWithin(projects, "2026-08-10", 1).pending).toHaveLength(1);
  });

  it("cuenta solamente objetivos de áreas visibles", () => {
    const projects = [
      goal("visible", "2026-08-12", { areaId: "work" }),
      goal("archived-area", "2026-08-13", { areaId: "archived" }),
      goal("orphan", "2026-08-14", { areaId: "deleted" }),
    ];

    expect(goalsDueWithin(projects, "2026-08-10", 7, ["work"])).toEqual({
      pending: [],
      upcoming: [expect.objectContaining({ id: "visible" })],
    });
  });
});

describe("calendario trimestral de objetivos por área", () => {
  const goal = (id: string, areaId: string, endDate: string, patch: Partial<Project> = {}): Project => ({
    id,
    areaId,
    name: patch.name ?? id,
    measurableResult: "Resultado",
    completionCriteria: "Criterio",
    endDate,
    completed: false,
    archived: false,
    createdAt: "2026-07-01T00:00:00Z",
    ...patch,
  });

  it("agrupa objetivos del área por fecha dentro del trimestre", () => {
    const grouped = goalsByDateForArea(
      [
        goal("segundo", "work", "2026-08-15"),
        goal("primero", "work", "2026-08-15"),
        goal("completado", "work", "2026-09-10", { completed: true }),
        goal("otra-area", "health", "2026-08-15"),
        goal("archivado", "work", "2026-08-20", { archived: true }),
        goal("otro-trimestre", "work", "2026-10-01"),
      ],
      "work",
      "2026-07-01",
      "2026-09-30",
    );

    expect([...grouped.keys()]).toEqual(["2026-08-15", "2026-09-10"]);
    expect(grouped.get("2026-08-15")?.map((item) => item.id)).toEqual([
      "primero",
      "segundo",
    ]);
    expect(grouped.get("2026-09-10")?.[0]).toMatchObject({
      id: "completado",
      completed: true,
    });
  });

  it("agrupa en un mismo día los objetivos de todas las áreas visibles", () => {
    const grouped = goalsByDateForAreas(
      [
        goal("trabajo", "work", "2026-08-15"),
        goal("salud", "health", "2026-08-15"),
        goal("area-oculta", "hidden", "2026-08-15"),
        goal("archivado", "work", "2026-08-15", { archived: true }),
      ],
      ["work", "health"],
      "2026-07-01",
      "2026-09-30",
    );

    expect(grouped.get("2026-08-15")?.map((item) => item.id)).toEqual([
      "salud",
      "trabajo",
    ]);
  });

  it("resume objetivos cumplidos sobre el total visible de un día", () => {
    expect(
      goalCompletionSummary([
        goal("uno", "work", "2026-08-15", { completed: true }),
        goal("dos", "work", "2026-08-15", { completed: true }),
        goal("tres", "health", "2026-08-15"),
        goal("archivado", "work", "2026-08-15", {
          completed: true,
          archived: true,
        }),
      ]),
    ).toEqual({ completed: 2, total: 3 });
  });
});

describe("nuevo bloque anual y sensible", () => {
  it("inicializa en cero las finanzas de un usuario nuevo", () => {
    const createdAt = "2026-08-25T12:00:00.000Z";

    expect(newUserFinanceOpeningFields(createdAt)).toEqual({
      cashOpeningBalanceMinor: 0,
      digitalOpeningBalanceMinor: 0,
      financeOpeningBalanceAt: createdAt,
      financeOpeningBalanceRevision: 2,
      financeOpeningBalanceOrigin: "zero-default",
    });
  });

  it("ofrece corregir sólo un perfil reciente contaminado y sin movimientos", () => {
    const contaminated = {
      id: "local-user",
      nickname: "Nuevo",
      onboardingDone: true,
      setupVersion: 2,
      theme: "dark" as const,
      accent: "#c7a75a",
      language: "es" as const,
      notificationsEnabled: true,
      cashOpeningBalanceMinor: 2_468_000,
      digitalOpeningBalanceMinor: 12_985_000,
      financeOpeningBalanceAt: "2026-08-25T21:00:00.000Z",
      financeOpeningBalanceRevision: 2,
    };

    expect(shouldOfferLegacyFinanceReset(contaminated, 0)).toBe(true);
    expect(shouldOfferLegacyFinanceReset(contaminated, 1)).toBe(false);
    expect(
      shouldOfferLegacyFinanceReset({
        ...contaminated,
        financeOpeningBalanceAt: "2026-08-24T21:00:00.000Z",
      }, 0),
    ).toBe(false);
    expect(
      shouldOfferLegacyFinanceReset({
        ...contaminated,
        financeOpeningBalanceOrigin: "legacy-preserved",
      }, 0),
    ).toBe(false);
  });

  it("programa un hábito weekly-count sólo en los días opcionales elegidos", () => {
    const habit: Habit = {
      id: "weekly",
      name: "Entrenar",
      areaId: "health",
      frequency: "weekly-count",
      weeklyTarget: 2,
      daysOfWeek: [1, 4],
      archived: false,
      createdAt: "2026-08-01T00:00:00Z",
    };

    expect(isHabitScheduled(habit, new Date(2026, 7, 3))).toBe(true);
    expect(isHabitScheduled(habit, new Date(2026, 7, 4))).toBe(false);
    expect(isHabitScheduled(habit, new Date(2026, 7, 6))).toBe(true);
  });

  it("mantiene flexible un weekly-count cuando no se eligieron días", () => {
    const habit: Habit = {
      id: "flexible",
      name: "Leer",
      areaId: "study",
      frequency: "weekly-count",
      weeklyTarget: 3,
      archived: false,
      createdAt: "2026-08-01T00:00:00Z",
    };

    expect(isHabitScheduled(habit, new Date(2026, 7, 4))).toBe(true);
  });

  it("excluye del conteo los hábitos eliminados o sin un área activa", () => {
    const habits: Habit[] = [
      {
        id: "visible",
        name: "Visible",
        areaId: "health",
        frequency: "daily",
        archived: false,
        createdAt: "2026-07-01T00:00:00Z",
      },
      {
        id: "deleted",
        name: "Eliminado",
        areaId: "health",
        frequency: "daily",
        archived: true,
        createdAt: "2026-07-01T00:00:00Z",
      },
      {
        id: "orphan",
        name: "Huérfano",
        areaId: "archived-area",
        frequency: "daily",
        archived: false,
        createdAt: "2026-07-01T00:00:00Z",
      },
    ];
    expect(
      activeHabitsForAreas(habits, [
        {
          id: "health",
          quarterId: "2026-Q3",
          name: "Salud",
          desiredState: "Bienestar",
          color: "#fff",
          archived: false,
          createdAt: "2026-07-01T00:00:00Z",
        },
      ]).map((habit) => habit.id),
    ).toEqual(["visible"]);
  });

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

  it("asigna cada fecha al trimestre calendario correspondiente", () => {
    expect(quarterIdForDate("2026-06-30")).toBe("2026-Q2");
    expect(quarterIdForDate("2026-07-01")).toBe("2026-Q3");
    expect(quarterIdForDate("2026-09-30")).toBe("2026-Q3");
    expect(quarterIdForDate("2026-10-01")).toBe("2026-Q4");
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
        moneyKind: "cash",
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
      cashBalance: 10005,
      digitalBalance: -2501,
    });
    expect(financialSummary(items, { cash: 2_468_000, digital: 2_985_000 })).toEqual({
      income: 10005,
      expense: 2501,
      balance: 7504,
      cashBalance: 2_478_005,
      digitalBalance: 2_982_499,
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

  it("usa avance manual y lleva los objetivos completados a 100", () => {
    const goal = project({ weight: 50 });
    expect(
      objectiveProgress(goal, [{ ...task(true), projectId: goal.id }]),
    ).toBe(0);
    expect(objectiveProgress({ ...goal, progressOverride: 37 })).toBe(37);
    expect(objectiveProgress({ ...goal, progressOverride: 140 })).toBe(100);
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

  it("promedia por igual el avance real de todos los objetivos del área", () => {
    expect(
      areaProgress("health", [
        project({ id: "a", progressOverride: 20 }),
        project({ id: "b", progressOverride: 60 }),
      ]),
    ).toBe(40);
  });

  it("hereda el cierre anterior y descuenta cada objetivo vencido del trimestre", () => {
    const previousGoals = Array.from({ length: 4 }, (_, index) =>
      project({
        id: `previous-${index}`,
        endDate: `2026-09-${20 + index}`,
        completed: true,
        completedAt: `2026-09-${20 + index}T12:00:00`,
      }),
    );
    const currentGoals = [
      project({ id: "current-1", endDate: "2026-10-05" }),
      project({ id: "current-2", endDate: "2026-10-10" }),
      project({ id: "current-3", endDate: "2026-11-15" }),
      project({ id: "current-4", endDate: "2026-12-20" }),
    ];
    const quarter = { id: "2026-Q4", endsAt: "2026-12-31" };
    const projects = [...previousGoals, ...currentGoals];

    expect(
      carriedAreaProgress(
        "health",
        projects,
        quarter,
        new Date("2026-10-05T23:59:59"),
      ),
    ).toBe(100);
    expect(
      carriedAreaProgress(
        "health",
        projects,
        quarter,
        new Date("2026-10-06T00:00:00"),
      ),
    ).toBe(75);
    expect(
      carriedAreaProgress(
        "health",
        projects,
        quarter,
        new Date("2026-10-11T00:00:00"),
      ),
    ).toBe(50);
    expect(
      carriedAreaProgress(
        "health",
        projects,
        quarter,
        new Date("2027-01-01T00:00:00"),
      ),
    ).toBe(0);
  });

  it("permite recuperar el valor heredado completando objetivos anteriores", () => {
    const previousPending = project({
      id: "previous-pending",
      endDate: "2026-09-20",
    });
    const previousCompleted = project({
      id: "previous-completed",
      endDate: "2026-09-25",
      completed: true,
      completedAt: "2026-09-25T12:00:00",
    });
    const currentGoals = Array.from({ length: 4 }, (_, index) =>
      project({
        id: `current-${index}`,
        endDate: `2026-12-${20 + index}`,
      }),
    );
    const quarter = { id: "2026-Q4", endsAt: "2026-12-31" };
    const cutoff = new Date("2026-10-15T12:00:00");

    expect(
      carriedAreaProgress(
        "health",
        [previousPending, previousCompleted, ...currentGoals],
        quarter,
        cutoff,
      ),
    ).toBe(50);
    expect(
      carriedAreaProgress(
        "health",
        [
          {
            ...previousPending,
            completed: true,
            completedAt: "2026-10-10T12:00:00",
          },
          previousCompleted,
          ...currentGoals,
        ],
        quarter,
        cutoff,
      ),
    ).toBe(100);
  });

  it("resta una fracción fija de 100 sobre el valor heredado", () => {
    const projects = [
      project({
        id: "previous-completed",
        endDate: "2026-09-10",
        completed: true,
        completedAt: "2026-09-10T12:00:00",
      }),
      project({ id: "previous-pending", endDate: "2026-09-20" }),
      project({
        id: "current-overdue",
        endDate: "2026-10-01",
        progressOverride: 80,
      }),
      project({ id: "current-future-1", endDate: "2026-11-01" }),
      project({ id: "current-future-2", endDate: "2026-12-01" }),
      project({ id: "current-future-3", endDate: "2026-12-20" }),
    ];
    const quarter = { id: "2026-Q4", endsAt: "2026-12-31" };

    expect(
      carriedAreaProgress(
        "health",
        projects,
        quarter,
        new Date("2026-10-02T12:00:00"),
      ),
    ).toBe(25);
    expect(
      carriedAreaProgress(
        "money",
        projects,
        quarter,
        new Date("2026-10-02T12:00:00"),
      ),
    ).toBe(0);
  });

  it("parte de 100 en la primera planificación y sólo descuenta al vencer", () => {
    const quarter = { id: "2026-Q4", endsAt: "2026-12-31" };
    expect(
      carriedAreaProgress(
        "health",
        [
          project({
            id: "first-quarter-goal",
            endDate: "2026-12-01",
          }),
        ],
        quarter,
        new Date("2026-10-02T12:00:00"),
      ),
    ).toBe(100);
  });

  it("marca un área en riesgo sólo después de vencer un objetivo incumplido", () => {
    const projects = [
      project({
        id: "a",
        endDate: "2026-07-20",
        weight: 40,
        completed: true,
        completedAt: "2026-07-20T00:00:00Z",
      }),
      project({ id: "b", endDate: "2026-07-31", weight: 60 }),
    ];
    expect(areaProgress("health", projects, [])).toBe(50);
    expect(
      areaStatus(
        "health",
        projects,
        [],
        90,
        new Date("2026-07-31T23:59:59"),
      ),
    ).toBe("on-track");
    expect(
      areaStatus(
        "health",
        projects,
        [],
        10,
        new Date("2026-08-01T00:00:00"),
      ),
    ).toBe("at-risk");
  });

  it("mantiene verde un área sin vencidos y una completamente cumplida", () => {
    expect(
      areaStatus(
        "health",
        [project({ endDate: "2026-09-30" })],
        [],
        99,
        new Date("2026-08-01T12:00:00"),
      ),
    ).toBe("on-track");
    expect(
      areaStatus(
        "health",
        [
          project({
            endDate: "2026-07-01",
            completed: true,
            completedAt: "2026-07-01T12:00:00",
          }),
        ],
        [],
        100,
        new Date("2026-08-01T12:00:00"),
      ),
    ).toBe("completed");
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
