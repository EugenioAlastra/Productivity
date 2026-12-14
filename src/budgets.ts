import type { Budget, FinancialTransaction } from "./domain";

export const RECURRING_PERIOD = "recurring";

export type BudgetState = "ok" | "warning" | "over";

export interface BudgetStatus {
  budget: Budget;
  spentMinor: number;
  remainingMinor: number;
  percent: number;
  state: BudgetState;
}

const normalize = (value?: string) => value?.trim().toLocaleLowerCase() ?? "";

export function budgetMatches(budget: Budget, item: FinancialTransaction) {
  if (item.type !== "expense" || item.currency !== budget.currency) return false;
  if (budget.classification && item.classification !== budget.classification) return false;
  if (budget.description && normalize(item.description) !== normalize(budget.description))
    return false;
  if (budget.categoryId && item.categoryId !== budget.categoryId) return false;
  return true;
}

/** Budgets that apply to a month: recurring monthly ones plus those for that exact month. */
export function budgetsForMonth(budgets: Budget[], monthKey: string) {
  return budgets.filter(
    (budget) =>
      budget.period === "monthly" &&
      (budget.periodKey === RECURRING_PERIOD || budget.periodKey === monthKey),
  );
}

export function budgetStatus(
  budgets: Budget[],
  transactions: FinancialTransaction[],
  monthKey: string,
): BudgetStatus[] {
  const monthItems = transactions.filter((item) => item.date.startsWith(monthKey));
  return budgetsForMonth(budgets, monthKey)
    .map((budget) => {
      const spentMinor = monthItems
        .filter((item) => budgetMatches(budget, item))
        .reduce((sum, item) => sum + item.amountMinor, 0);
      const percent = budget.amountMinor
        ? Math.round((spentMinor / budget.amountMinor) * 100)
        : 0;
      const state: BudgetState =
        percent >= 100 ? "over" : percent >= budget.warningPercent ? "warning" : "ok";
      return {
        budget,
        spentMinor,
        remainingMinor: budget.amountMinor - spentMinor,
        percent,
        state,
      };
    })
    .sort((a, b) => b.percent - a.percent);
}
