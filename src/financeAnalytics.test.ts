import { describe, expect, it } from "vitest";
import {
  applyUsdAdjustment,
  categoryDistribution,
  classificationDistribution,
  descriptionBreakdown,
  newestTransactionsFirst,
  usdHoldingsSummary,
  visibleUsdInvestments,
} from "./financeAnalytics";
import type { FinancialTransaction, UsdInvestment } from "./domain";

const transaction = (
  id: string,
  type: "income" | "expense",
  amountMinor: number,
  categoryName: string,
): FinancialTransaction => ({
  id,
  type,
  amountMinor,
  categoryName,
  currency: "ARS",
  date: "2026-07-29",
  createdAt: "2026-07-29T12:00:00Z",
});

describe("orden de movimientos financieros", () => {
  it("usa el instante de registro, del mas reciente al mas antiguo", () => {
    const oldest = { ...transaction("oldest", "expense", 100, "A"), createdAt: "2026-08-05T10:15:00Z" };
    const newest = { ...transaction("newest", "income", 200, "B"), createdAt: "2026-08-05T10:17:00Z" };
    const middle = { ...transaction("middle", "expense", 300, "C"), createdAt: "2026-08-05T10:16:00Z" };

    expect(newestTransactionsFirst([oldest, newest, middle]).map((item) => item.id))
      .toEqual(["newest", "middle", "oldest"]);
  });
});

describe("analítica financiera manual", () => {
  it("suma aportes USD y resta retiros en la categoría elegida", () => {
    expect(applyUsdAdjustment(100_000, 250)).toBe(125_000);
    expect(applyUsdAdjustment(100_000, -250)).toBe(75_000);
    expect(applyUsdAdjustment(100_000, 0)).toBe(100_000);
  });

  it("oculta ajustes rápidos sin excluirlos del total invertido", () => {
    const investments: UsdInvestment[] = [
      {
        id: "visible",
        name: "ETF",
        investedMinor: 50_000,
        currentMinor: 50_000,
        updatedDate: "2026-07-31",
        createdAt: "2026-07-31T00:00:00Z",
      },
      {
        id: "adjustment",
        name: "Inversión registrada",
        balanceAdjustment: true,
        investedMinor: -10_000,
        currentMinor: -10_000,
        updatedDate: "2026-07-31",
        createdAt: "2026-07-31T00:00:00Z",
      },
    ];
    expect(visibleUsdInvestments(investments).map((item) => item.id)).toEqual([
      "visible",
    ]);
    expect(usdHoldingsSummary(undefined, investments).currentInvestments).toBe(
      40_000,
    );
  });

  it("agrupa categorías y calcula porcentajes", () => {
    expect(
      categoryDistribution(
        [
          transaction("1", "income", 6000, "Sueldo"),
          transaction("2", "income", 4000, "Venta"),
          transaction("3", "expense", 9000, "Comida"),
        ],
        "income",
      ),
    ).toEqual([
      { category: "Sueldo", amountMinor: 6000, percentage: 60 },
      { category: "Venta", amountMinor: 4000, percentage: 40 },
    ]);
  });

  it("no muestra categorías sin movimientos", () => {
    expect(categoryDistribution([], "expense")).toEqual([]);
  });

  it("agrupa por clasificación y asigna movimientos sin clasificar a variable", () => {
    expect(
      classificationDistribution(
        [
          { ...transaction("1", "expense", 1000, "Comida"), classification: "fixed" },
          { ...transaction("2", "expense", 2000, "Transporte"), classification: "smallExpense" },
          transaction("3", "expense", 1000, "Otros"),
        ],
        "expense",
      ),
    ).toEqual([
      { category: "fixed", amountMinor: 1000, percentage: 25 },
      { category: "variable", amountMinor: 1000, percentage: 25 },
      { category: "smallExpense", amountMinor: 2000, percentage: 50 },
    ]);
  });

  it("desglosa una clasificacion por descripcion y ordena por aporte", () => {
    expect(
      descriptionBreakdown(
        [
          { ...transaction("1", "income", 3000, "Otros"), classification: "occasional", description: "Venta" },
          { ...transaction("2", "income", 2000, "Otros"), classification: "occasional", description: " Clase " },
          { ...transaction("3", "income", 1000, "Otros"), classification: "occasional", description: "Venta" },
          { ...transaction("4", "income", 500, "Otros"), classification: "fixed", description: "Sueldo" },
        ],
        "income",
        "occasional",
        "Sin descripcion",
      ),
    ).toEqual([
      { description: "Venta", amountMinor: 4000 },
      { description: "Clase", amountMinor: 2000 },
    ]);
  });

  it("mantiene USD separado y calcula patrimonio", () => {
    const investments: UsdInvestment[] = [
      {
        id: "1",
        name: "ETF",
        investedMinor: 100_000,
        currentMinor: 125_000,
        updatedDate: "2026-07-29",
        createdAt: "2026-07-01T00:00:00Z",
      },
      {
        id: "2",
        name: "Bono",
        investedMinor: 50_000,
        currentMinor: 40_000,
        updatedDate: "2026-07-28",
        createdAt: "2026-07-01T00:00:00Z",
      },
    ];
    expect(
      usdHoldingsSummary(
        {
          id: "usd-holdings",
          savingsMinor: 200_000,
          cashSavingsMinor: 75_000,
          digitalSavingsMinor: 125_000,
          updatedAt: "2026-07-27",
        },
        investments,
      ),
    ).toEqual({
      savings: 200_000,
      cashSavings: 75_000,
      digitalSavings: 125_000,
      investedCapital: 150_000,
      currentInvestments: 165_000,
      gainLoss: 15_000,
      totalHoldings: 365_000,
      lastUpdated: "2026-07-29",
    });
  });

  it("conserva el ahorro USD histórico como ahorro digital", () => {
    const summary = usdHoldingsSummary(
      { id: "usd-holdings", savingsMinor: 90_000, updatedAt: "2026-07-27" },
      [],
    );
    expect(summary.cashSavings).toBe(0);
    expect(summary.digitalSavings).toBe(90_000);
    expect(summary.savings).toBe(90_000);
  });
});
