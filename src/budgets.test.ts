import { describe, expect, it } from "vitest";
import type { Budget, FinancialTransaction } from "./domain";
import { budgetStatus, RECURRING_PERIOD } from "./budgets";
import { axisTicks, compareMonths, monthRange, paretoGroup, periodReport, shiftMonth } from "./financeReports";

const item = (
  date: string,
  amountMinor: number,
  extra: Partial<FinancialTransaction> = {},
) =>
  ({
    id: `${date}-${amountMinor}-${extra.description ?? ""}`,
    type: "expense",
    amountMinor,
    currency: "ARS",
    date,
    createdAt: date,
    ...extra,
  }) as FinancialTransaction;

const budget = (extra: Partial<Budget>): Budget => ({
  id: "b",
  name: "b",
  period: "monthly",
  periodKey: RECURRING_PERIOD,
  amountMinor: 10_000,
  currency: "ARS",
  warningPercent: 80,
  createdAt: "2026-01-01",
  ...extra,
});

describe("presupuestos mensuales por categoría", () => {
  const items = [
    item("2026-08-02", 5_000, { description: "Supermercado", classification: "variable" }),
    item("2026-08-10", 4_000, { description: "supermercado ", classification: "variable" }),
    item("2026-08-11", 3_000, { description: "Café", classification: "smallExpense" }),
    item("2026-07-11", 9_000, { description: "Supermercado" }),
    item("2026-08-12", 50_000, { type: "income", description: "Supermercado" }),
    item("2026-08-12", 1_000, { description: "Supermercado", currency: "USD" }),
  ];

  it("suma sólo los gastos del mes, moneda y categoría del presupuesto", () => {
    const [status] = budgetStatus([budget({ description: "Supermercado" })], items, "2026-08");
    expect(status).toMatchObject({ spentMinor: 9_000, remainingMinor: 1_000, percent: 90, state: "warning" });
  });

  it("puede limitar por clasificación y marca cuándo se excede", () => {
    const [status] = budgetStatus(
      [budget({ classification: "smallExpense", amountMinor: 2_000 })],
      items,
      "2026-08",
    );
    expect(status).toMatchObject({ spentMinor: 3_000, state: "over", percent: 150 });
  });

  it("aplica los recurrentes a cada mes y los puntuales sólo a su mes", () => {
    const budgets = [budget({ id: "r" }), budget({ id: "once", periodKey: "2026-07" })];
    expect(budgetStatus(budgets, items, "2026-08").map((s) => s.budget.id)).toEqual(["r"]);
    expect(budgetStatus(budgets, items, "2026-07")).toHaveLength(2);
  });
});

describe("reportes de gastos", () => {
  it("calcula rangos de meses cruzando años", () => {
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
    expect(monthRange("2026-02", 3)).toEqual(["2025-12", "2026-01", "2026-02"]);
  });

  it("resume el período por mes, categoría y clasificación", () => {
    const report = periodReport(
      [
        item("2026-07-05", 2_000, { description: "Super", classification: "variable" }),
        item("2026-08-05", 6_000, { description: "super", classification: "variable" }),
        item("2026-08-06", 2_000, { classification: "fixed" }),
        item("2026-08-07", 20_000, { type: "income" }),
        item("2026-05-07", 99_000, { description: "Fuera de rango" }),
      ],
      "ARS",
      "2026-08",
      3,
      "Sin descripción",
    );
    expect(report.months.map((m) => m.month)).toEqual(["2026-06", "2026-07", "2026-08"]);
    expect(report.expenseMinor).toBe(10_000);
    expect(report.incomeMinor).toBe(20_000);
    expect(report.balanceMinor).toBe(10_000);
    expect(report.averageExpenseMinor).toBe(3_333);
    expect(report.categories[0]).toMatchObject({ name: "Super", totalMinor: 8_000, share: 0.8, perMonth: [0, 2_000, 6_000] });
    expect(report.categories[1].name).toBe("Sin descripción");
    expect(report.byClassification[0]).toMatchObject({ key: "variable", totalMinor: 8_000 });
    expect(report.largestExpenses.items[0]).toEqual({ name: "Super", totalMinor: 8_000, count: 2 });
    expect(report.incomeByClassification).toEqual([
      { key: "unclassified", totalMinor: 20_000, share: 1 },
    ]);
    expect(report.largestIncome.items.map((m) => m.totalMinor)).toEqual([20_000]);
  });

  it("clasifica ingresos aparte de los gastos", () => {
    const report = periodReport(
      [
        item("2026-08-01", 30_000, { type: "income", classification: "fixed" }),
        item("2026-08-02", 10_000, { type: "income", classification: "occasional" }),
        item("2026-08-03", 5_000, { classification: "variable" }),
      ],
      "ARS",
      "2026-08",
      1,
    );
    expect(report.incomeByClassification).toEqual([
      { key: "fixed", totalMinor: 30_000, share: 0.75 },
      { key: "occasional", totalMinor: 10_000, share: 0.25 },
    ]);
    expect(report.byClassification).toEqual([
      { key: "variable", totalMinor: 5_000, share: 1 },
    ]);
  });

  it("80/20: agrupa por descripción y toma las más grandes hasta el 80%", () => {
    const group = paretoGroup([
      item("2026-08-01", 30_000, { description: "Nafta" }),
      item("2026-08-02", 20_000, { description: "nafta" }),
      item("2026-08-03", 30_000, { description: "Mamá" }),
      item("2026-08-04", 5_000, { description: "Café" }),
      item("2026-08-05", 5_000, { description: "Café" }),
      item("2026-08-06", 4_000, { description: "Farmacia" }),
      item("2026-08-07", 3_000, { description: "Kiosco" }),
      item("2026-08-08", 3_000, { description: "Diario" }),
    ]);
    expect(group.items).toEqual([
      { name: "Nafta", totalMinor: 50_000, count: 2 },
      { name: "Mamá", totalMinor: 30_000, count: 1 },
    ]);
    expect(group).toMatchObject({ totalCount: 6, itemsMinor: 80_000, totalMinor: 100_000 });
    expect(paretoGroup([]).items).toEqual([]);
    expect(paretoGroup([item("2026-08-01", 1_000)], "Sin descripción").items).toEqual([
      { name: "Sin descripción", totalMinor: 1_000, count: 1 },
    ]);
  });

  it("compara categorías entre dos meses", () => {
    const comparison = compareMonths(
      [
        item("2026-07-01", 1_000, { description: "Café" }),
        item("2026-08-01", 1_500, { description: "café" }),
        item("2026-08-02", 4_000, { description: "Nafta" }),
      ],
      "ARS",
      "2026-07",
      "2026-08",
    );
    expect(comparison).toEqual([
      { name: "Nafta", aMinor: 0, bMinor: 4_000, deltaMinor: 4_000, deltaPercent: null },
      { name: "Café", aMinor: 1_000, bMinor: 1_500, deltaMinor: 500, deltaPercent: 50 },
    ]);
  });
});

describe("eje de dinero", () => {
  it("marca valores redondos desde cero hasta cubrir el máximo", () => {
    expect(axisTicks(162_140_503)).toEqual([0, 50_000_000, 100_000_000, 150_000_000, 200_000_000]);
    expect(axisTicks(1_000)).toEqual([0, 250, 500, 750, 1_000]);
    expect(axisTicks(0)).toEqual([0]);
  });
});
