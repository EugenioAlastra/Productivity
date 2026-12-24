import { describe, expect, it } from "vitest";
import type { Area, GoalTask, Project } from "./domain";
import { finishesGoal, goalProgress, taskBoard, validTask } from "./goalTasks";
import { compressToLimit, fitWithin, isImageDataUrl } from "./coverImage";

const goal = (changes: Partial<Project> = {}): Project => ({
  id: "g",
  areaId: "a",
  name: "Inglés",
  measurableResult: "",
  completionCriteria: "",
  endDate: "2026-12-31",
  completed: false,
  archived: false,
  createdAt: "2026-01-01",
  ...changes,
});
const area = { id: "a", name: "Estudios", archived: false } as Area;
const task = (id: string, date: string, completed = false): GoalTask => ({
  id,
  projectId: "g",
  name: id,
  date,
  completed,
  createdAt: "2026-12-01",
});

describe("avance de una meta", () => {
  it("se calcula con sus tareas", () => {
    const tasks = [1, 2, 3, 4, 5].map((n) => task(`${n}`, "2026-12-20", n <= 3));
    expect(goalProgress(goal(), tasks)).toBe(60);
    expect(goalProgress(goal(), [...tasks, task("6", "2026-12-21")])).toBe(50);
  });
  it("sin tareas es 0 o 100, sin usar el porcentaje manual anterior", () => {
    expect(goalProgress(goal({ progressOverride: 55 }), [])).toBe(0);
    expect(goalProgress(goal({ completed: true }), [])).toBe(100);
  });
  it("sólo la última tarea pendiente propone completar la meta", () => {
    const tasks = [task("1", "2026-12-20", true), task("2", "2026-12-20")];
    expect(finishesGoal(goal(), tasks, "2")).toBe(true);
    expect(finishesGoal(goal({ completed: true }), tasks, "2")).toBe(false);
    expect(finishesGoal(goal(), [...tasks, task("3", "2026-12-20")], "2")).toBe(false);
  });
  it("una tarea necesita nombre y no pasa la fecha límite", () => {
    expect(validTask(task("1", "2026-12-31"), "2026-12-31")).toBe(true);
    expect(validTask(task("1", "2027-01-01"), "2026-12-31")).toBe(false);
    expect(validTask({ name: " ", date: "2026-12-01" }, "2026-12-31")).toBe(false);
  });
});

describe("panel de tareas", () => {
  const tasks = [
    task("futura", "2026-12-26"),
    task("hoy", "2026-12-24"),
    task("vieja", "2026-12-20"),
    task("hecha", "2026-12-20", true),
  ];
  const ids = (goals: Project[], areas = [area]) => {
    const board = taskBoard(tasks, goals, areas, "2026-12-24");
    return Object.values(board).map((list) => list.map((entry: { task: GoalTask }) => entry.task.id));
  };
  it("agrupa por día", () => {
    expect(ids([goal()])).toEqual([["vieja"], ["hoy"], ["futura"], ["hecha"]]);
  });
  it("omite metas archivadas o sin área y no reclama las de metas completas", () => {
    expect(ids([goal({ archived: true })]).flat()).toEqual([]);
    expect(ids([goal()], []).flat()).toEqual([]);
    expect(ids([goal({ completed: true })])).toEqual([[], [], [], ["hecha"]]);
  });
});

describe("foto de portada", () => {
  it("reduce sin deformar ni agrandar", () => {
    expect(fitWithin(4000, 3000, 1000)).toEqual({ width: 1000, height: 750 });
    expect(fitWithin(300, 200, 1000)).toEqual({ width: 300, height: 200 });
  });
  it("baja calidad y tamaño hasta respetar el límite", () => {
    const result = compressToLimit((side, quality) => "x".repeat(side * quality), 500);
    expect(result.length).toBeLessThanOrEqual(500);
  });
  it("sólo acepta imágenes incrustadas", () => {
    expect(isImageDataUrl("data:image/jpeg;base64,AAAA")).toBe(true);
    expect(isImageDataUrl("https://example.com/a.jpg")).toBe(false);
    expect(isImageDataUrl("data:image/svg+xml;base64,AAAA")).toBe(false);
  });
});
