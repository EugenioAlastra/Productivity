import type { FinancialClassification, FinancialTransaction } from "./domain";

export interface MonthTotals {
  month: string;
  incomeMinor: number;
  expenseMinor: number;
  byClassification: Partial<Record<FinancialClassification | "unclassified", number>>;
  byCategory: Record<string, number>;
}

export interface CategoryTrend {
  name: string;
  totalMinor: number;
  share: number;
  perMonth: number[];
}

export interface ClassificationShare {
  key: FinancialClassification | "unclassified";
  totalMinor: number;
  share: number;
}

/** The fewest movements that add up to `threshold` of the money (80/20). */
export interface ParetoGroup {
  items: FinancialTransaction[];
  /** All movements of that type in the period. */
  totalCount: number;
  itemsMinor: number;
  totalMinor: number;
}

export interface PeriodReport {
  months: MonthTotals[];
  incomeMinor: number;
  expenseMinor: number;
  averageExpenseMinor: number;
  balanceMinor: number;
  categories: CategoryTrend[];
  byClassification: ClassificationShare[];
  incomeByClassification: ClassificationShare[];
  largestExpenses: ParetoGroup;
  largestIncome: ParetoGroup;
}

/**
 * Pareto cut: the biggest movements, in order, until together they reach
 * `threshold` of the total. Usually few movements explain most of the money.
 */
export function paretoGroup(items: FinancialTransaction[], threshold = 0.8): ParetoGroup {
  const sorted = [...items].sort((a, b) => b.amountMinor - a.amountMinor);
  const totalMinor = sorted.reduce((sum, item) => sum + item.amountMinor, 0);
  const picked: FinancialTransaction[] = [];
  let itemsMinor = 0;
  for (const item of sorted) {
    if (totalMinor <= 0 || itemsMinor >= totalMinor * threshold) break;
    picked.push(item);
    itemsMinor += item.amountMinor;
  }
  return { items: picked, totalCount: sorted.length, itemsMinor, totalMinor };
}

function classificationShares(items: FinancialTransaction[]): ClassificationShare[] {
  const total = items.reduce((sum, item) => sum + item.amountMinor, 0);
  const totals = new Map<FinancialClassification | "unclassified", number>();
  for (const item of items) {
    const key = item.classification ?? "unclassified";
    totals.set(key, (totals.get(key) ?? 0) + item.amountMinor);
  }
  return [...totals.entries()]
    .map(([key, totalMinor]) => ({ key, totalMinor, share: total ? totalMinor / total : 0 }))
    .sort((a, b) => b.totalMinor - a.totalMinor);
}

export function shiftMonth(monthKey: string, delta: number) {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(year, month - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

/** The `count` months ending in `endMonth`, oldest first. */
export function monthRange(endMonth: string, count: number) {
  return Array.from({ length: count }, (_, index) => shiftMonth(endMonth, index - count + 1));
}

/** Label used to group expenses: the description, or the classification when there is none. */
export function categoryName(item: FinancialTransaction, fallback: string) {
  const text = item.description?.trim() || item.categoryName?.trim();
  if (!text) return fallback;
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

export function monthTotals(
  transactions: FinancialTransaction[],
  currency: string,
  months: string[],
  fallbackCategory = "—",
): MonthTotals[] {
  return months.map((month) => {
    const items = transactions.filter(
      (item) => item.currency === currency && item.date.startsWith(month),
    );
    const totals: MonthTotals = {
      month,
      incomeMinor: 0,
      expenseMinor: 0,
      byClassification: {},
      byCategory: {},
    };
    for (const item of items) {
      if (item.type === "income") {
        totals.incomeMinor += item.amountMinor;
        continue;
      }
      totals.expenseMinor += item.amountMinor;
      const key = item.classification ?? "unclassified";
      totals.byClassification[key] = (totals.byClassification[key] ?? 0) + item.amountMinor;
      const name = categoryName(item, fallbackCategory);
      const existing = Object.keys(totals.byCategory).find(
        (candidate) => candidate.toLocaleLowerCase() === name.toLocaleLowerCase(),
      );
      const label = existing ?? name;
      totals.byCategory[label] = (totals.byCategory[label] ?? 0) + item.amountMinor;
    }
    return totals;
  });
}

export function periodReport(
  transactions: FinancialTransaction[],
  currency: string,
  endMonth: string,
  monthsCount: number,
  fallbackCategory = "—",
): PeriodReport {
  const months = monthTotals(
    transactions,
    currency,
    monthRange(endMonth, monthsCount),
    fallbackCategory,
  );
  const incomeMinor = months.reduce((sum, month) => sum + month.incomeMinor, 0);
  const expenseMinor = months.reduce((sum, month) => sum + month.expenseMinor, 0);
  const names = new Map<string, string>();
  for (const month of months)
    for (const name of Object.keys(month.byCategory))
      if (!names.has(name.toLocaleLowerCase())) names.set(name.toLocaleLowerCase(), name);
  const categories = [...names.entries()]
    .map(([key, name]) => {
      const perMonth = months.map((month) =>
        Object.entries(month.byCategory)
          .filter(([candidate]) => candidate.toLocaleLowerCase() === key)
          .reduce((sum, [, value]) => sum + value, 0),
      );
      const totalMinor = perMonth.reduce((sum, value) => sum + value, 0);
      return {
        name,
        totalMinor,
        share: expenseMinor ? totalMinor / expenseMinor : 0,
        perMonth,
      };
    })
    .sort((a, b) => b.totalMinor - a.totalMinor);
  const monthKeys = new Set(months.map((month) => month.month));
  const inPeriod = transactions.filter(
    (item) => item.currency === currency && monthKeys.has(item.date.slice(0, 7)),
  );
  const expenses = inPeriod.filter((item) => item.type === "expense");
  const income = inPeriod.filter((item) => item.type === "income");
  return {
    months,
    incomeMinor,
    expenseMinor,
    averageExpenseMinor: Math.round(expenseMinor / Math.max(1, monthsCount)),
    balanceMinor: incomeMinor - expenseMinor,
    categories,
    byClassification: classificationShares(expenses),
    incomeByClassification: classificationShares(income),
    largestExpenses: paretoGroup(expenses),
    largestIncome: paretoGroup(income),
  };
}

export interface CategoryComparison {
  name: string;
  aMinor: number;
  bMinor: number;
  deltaMinor: number;
  /** null when the first month had no spending in this category. */
  deltaPercent: number | null;
}

/** Spending per category in two months, biggest changes first. */
export function compareMonths(
  transactions: FinancialTransaction[],
  currency: string,
  monthA: string,
  monthB: string,
  fallbackCategory = "—",
): CategoryComparison[] {
  const [a, b] = monthTotals(transactions, currency, [monthA, monthB], fallbackCategory);
  const names = new Map<string, string>();
  for (const name of [...Object.keys(a.byCategory), ...Object.keys(b.byCategory)])
    if (!names.has(name.toLocaleLowerCase())) names.set(name.toLocaleLowerCase(), name);
  const valueIn = (totals: MonthTotals, key: string) =>
    Object.entries(totals.byCategory)
      .filter(([name]) => name.toLocaleLowerCase() === key)
      .reduce((sum, [, value]) => sum + value, 0);
  return [...names.entries()]
    .map(([key, name]) => {
      const aMinor = valueIn(a, key);
      const bMinor = valueIn(b, key);
      return {
        name,
        aMinor,
        bMinor,
        deltaMinor: bMinor - aMinor,
        deltaPercent: aMinor ? Math.round(((bMinor - aMinor) / aMinor) * 100) : null,
      };
    })
    .sort((x, y) => Math.abs(y.deltaMinor) - Math.abs(x.deltaMinor));
}
