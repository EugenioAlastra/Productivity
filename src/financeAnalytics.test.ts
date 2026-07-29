import { describe, expect, it } from "vitest";
import {
  categoryDistribution,
  classificationDistribution,
  usdHoldingsSummary,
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

describe("analítica financiera manual", () => {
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
        { id: "usd-holdings", savingsMinor: 200_000, updatedAt: "2026-07-27" },
        investments,
      ),
    ).toEqual({
      savings: 200_000,
      investedCapital: 150_000,
      currentInvestments: 165_000,
      gainLoss: 15_000,
      totalHoldings: 365_000,
      lastUpdated: "2026-07-29",
    });
  });
});
