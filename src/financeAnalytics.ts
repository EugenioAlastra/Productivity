import type {
  FinancialClassification,
  FinancialTransaction,
  UsdHoldings,
  UsdInvestment,
} from "./domain";

export interface DistributionItem {
  category: string;
  amountMinor: number;
  percentage: number;
}

export interface DescriptionBreakdownItem {
  description: string;
  amountMinor: number;
}

export function descriptionBreakdown(
  items: FinancialTransaction[],
  type: FinancialTransaction["type"],
  classification: FinancialClassification,
  emptyDescription: string,
): DescriptionBreakdownItem[] {
  const totals = new Map<string, number>();
  for (const item of items) {
    if (item.type !== type) continue;
    if ((item.classification ?? "variable") !== classification) continue;
    const description = item.description?.trim() || emptyDescription;
    totals.set(description, (totals.get(description) ?? 0) + item.amountMinor);
  }
  return [...totals]
    .map(([description, amountMinor]) => ({ description, amountMinor }))
    .sort(
      (a, b) =>
        b.amountMinor - a.amountMinor ||
        a.description.localeCompare(b.description),
    );
}

export function applyUsdAdjustment(currentMinor: number, adjustment: number) {
  if (!Number.isFinite(adjustment) || adjustment === 0) return currentMinor;
  return currentMinor + Math.round(adjustment * 100);
}

export function newestTransactionsFirst(items: FinancialTransaction[]) {
  return [...items].sort((a, b) => {
    const createdDifference = Date.parse(b.createdAt) - Date.parse(a.createdAt);
    if (Number.isFinite(createdDifference) && createdDifference !== 0)
      return createdDifference;
    return b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
  });
}

export function visibleUsdInvestments(investments: UsdInvestment[]) {
  return investments.filter(
    (investment) =>
      !investment.balanceAdjustment &&
      investment.name !== "Inversión registrada" &&
      investment.name !== "Registered investment",
  );
}

export function categoryDistribution(
  items: FinancialTransaction[],
  type: FinancialTransaction["type"],
): DistributionItem[] {
  const totals = new Map<string, number>();
  for (const item of items) {
    if (item.type !== type) continue;
    const category = item.categoryName?.trim() || "Uncategorized";
    totals.set(category, (totals.get(category) ?? 0) + item.amountMinor);
  }
  const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
  return [...totals]
    .map(([category, amountMinor]) => ({
      category,
      amountMinor,
      percentage: total ? (amountMinor / total) * 100 : 0,
    }))
    .sort((a, b) => b.amountMinor - a.amountMinor);
}

export function classificationDistribution(
  items: FinancialTransaction[],
  type: FinancialTransaction["type"],
): DistributionItem[] {
  const order: FinancialClassification[] =
    type === "income"
      ? ["fixed", "variable", "occasional"]
      : ["fixed", "variable", "smallExpense"];
  const totals = new Map<FinancialClassification, number>();
  for (const item of items) {
    if (item.type !== type) continue;
    const classification = order.includes(item.classification as FinancialClassification)
      ? (item.classification as FinancialClassification)
      : "variable";
    totals.set(
      classification,
      (totals.get(classification) ?? 0) + item.amountMinor,
    );
  }
  const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
  return order
    .filter((classification) => totals.has(classification))
    .map((classification) => {
      const amountMinor = totals.get(classification) ?? 0;
      return {
        category: classification,
        amountMinor,
        percentage: total ? (amountMinor / total) * 100 : 0,
      };
    });
}

export function usdHoldingsSummary(
  holdings: UsdHoldings | undefined,
  investments: UsdInvestment[],
) {
  const cashSavings = holdings?.cashSavingsMinor ?? 0;
  const digitalSavings =
    holdings?.digitalSavingsMinor ?? holdings?.savingsMinor ?? 0;
  const savings = cashSavings + digitalSavings;
  const investedCapital = investments.reduce(
    (sum, investment) => sum + investment.investedMinor,
    0,
  );
  const currentInvestments = investments.reduce(
    (sum, investment) => sum + investment.currentMinor,
    0,
  );
  return {
    savings,
    cashSavings,
    digitalSavings,
    investedCapital,
    currentInvestments,
    gainLoss: currentInvestments - investedCapital,
    totalHoldings: savings + currentInvestments,
    lastUpdated: [holdings?.updatedAt, ...investments.map((item) => item.updatedDate)]
      .filter((value): value is string => Boolean(value))
      .sort()
      .at(-1),
  };
}
