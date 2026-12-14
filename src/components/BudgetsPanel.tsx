import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CirclePlus, PiggyBank } from "lucide-react";
import { createId, db } from "../db";
import type { Budget, FinancialClassification, FinancialTransaction } from "../domain";
import { budgetStatus, RECURRING_PERIOD } from "../budgets";
import { frequentDescriptions } from "../movementMemory";
import { classificationLabel, codedMoneyFormatter } from "../app/format";
import type { Locale } from "../app/shared";
import { runWithUndo } from "../app/undo";
import { Empty, Modal } from "./ui";
import { tx, txf } from "../i18n/copy";

const EXPENSE_CLASSIFICATIONS: FinancialClassification[] = ["fixed", "variable", "smallExpense"];

function budgetScopeLabel(locale: Locale, budget: Budget) {
  if (budget.description) return budget.description;
  if (budget.classification) return classificationLabel(locale, budget.classification);
  return tx(locale, "allExpenses");
}

export function BudgetsPanel({
  locale,
  currency,
  monthKey,
  transactions,
}: {
  locale: Locale;
  currency: string;
  monthKey: string;
  transactions: FinancialTransaction[];
}) {
  const budgets = useLiveQuery(() => db.budgets.toArray(), []) ?? [];
  const [dialog, setDialog] = useState<Budget | "new">();
  const money = codedMoneyFormatter(locale, currency);
  const statuses = budgetStatus(
    budgets.filter((budget) => budget.currency === currency),
    transactions,
    monthKey,
  );
  return (
    <section className="panel budgets-panel" aria-labelledby="budgets-title">
      <div className="panel-heading">
        <h2 id="budgets-title">
          <PiggyBank aria-hidden="true" />
          {tx(locale, "budgets")}
        </h2>
        <button className="ghost" onClick={() => setDialog("new")}>
          <CirclePlus aria-hidden="true" />
          {tx(locale, "addBudget")}
        </button>
      </div>
      {statuses.length ? (
        <ul className="budget-list">
          {statuses.map((status) => (
            <li key={status.budget.id} className={`budget-row ${status.state}`}>
              <button
                type="button"
                className="budget-main"
                onClick={() => setDialog(status.budget)}
                aria-label={`${tx(locale, "edit")} ${budgetScopeLabel(locale, status.budget)}`}
              >
                <span className="budget-top">
                  <strong>{budgetScopeLabel(locale, status.budget)}</strong>
                  <span>
                    {money(status.spentMinor)} / {money(status.budget.amountMinor)}
                  </span>
                </span>
                <i className="budget-bar" aria-hidden="true">
                  <b style={{ width: `${Math.min(100, status.percent)}%` }} />
                </i>
                <small>
                  {status.state === "over"
                    ? txf(locale, "budgetOver", { amount: money(-status.remainingMinor) })
                    : txf(locale, "budgetLeft", {
                        amount: money(status.remainingMinor),
                        percent: String(status.percent),
                      })}
                </small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty
          text={tx(locale, "noBudgets")}
          action={tx(locale, "addBudget")}
          onAction={() => setDialog("new")}
        />
      )}
      {dialog && (
        <BudgetDialog
          locale={locale}
          currency={currency}
          transactions={transactions}
          existing={dialog === "new" ? undefined : dialog}
          onClose={() => setDialog(undefined)}
        />
      )}
    </section>
  );
}

function BudgetDialog({
  locale,
  currency,
  transactions,
  existing,
  onClose,
}: {
  locale: Locale;
  currency: string;
  transactions: FinancialTransaction[];
  existing?: Budget;
  onClose: () => void;
}) {
  const [scope, setScope] = useState<"all" | "classification" | "description">(
    existing?.description ? "description" : existing?.classification ? "classification" : "description",
  );
  const [classification, setClassification] = useState<FinancialClassification>(
    existing?.classification ?? "variable",
  );
  const [description, setDescription] = useState(existing?.description ?? "");
  const [amount, setAmount] = useState(existing ? String(existing.amountMinor / 100) : "");
  const [warning, setWarning] = useState(String(existing?.warningPercent ?? 80));
  const suggestions = frequentDescriptions(transactions, "expense", 8);
  const valid = Number(amount) > 0 && (scope !== "description" || description.trim());
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!valid) return;
          const label =
            scope === "description"
              ? description.trim()
              : scope === "classification"
                ? classificationLabel(locale, classification)
                : tx(locale, "allExpenses");
          await db.budgets.put({
            id: existing?.id ?? createId(),
            name: label,
            period: "monthly",
            periodKey: RECURRING_PERIOD,
            amountMinor: Math.round(Number(amount) * 100),
            currency,
            classification: scope === "classification" ? classification : undefined,
            description: scope === "description" ? description.trim() : undefined,
            warningPercent: Math.min(100, Math.max(1, Number(warning) || 80)),
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>{tx(locale, existing ? "editBudget" : "newBudget")}</h2>
        <p className="dialog-help">{tx(locale, "budgetHelp")}</p>
        <fieldset className="choice-chips">
          <legend>{tx(locale, "budgetScope")}</legend>
          {(["description", "classification", "all"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={scope === value ? "active" : ""}
              aria-pressed={scope === value}
              onClick={() => setScope(value)}
            >
              {tx(locale, `budgetScope_${value}` as const)}
            </button>
          ))}
        </fieldset>
        {scope === "description" && (
          <>
            <label>
              {tx(locale, "budgetCategory")}
              <input
                required
                list="budget-category-history"
                value={description}
                placeholder={tx(locale, "budgetCategoryPlaceholder")}
                onChange={(event) => setDescription(event.target.value)}
              />
              <datalist id="budget-category-history">
                {suggestions.map((item) => (
                  <option key={item.description} value={item.description} />
                ))}
              </datalist>
            </label>
            {suggestions.length > 0 && (
              <div className="quick-descriptions" role="group" aria-label={tx(locale, "frequentDescriptions")}>
                {suggestions.map((item) => (
                  <button
                    key={item.description}
                    type="button"
                    className={description === item.description ? "active" : ""}
                    onClick={() => setDescription(item.description)}
                  >
                    {item.description}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {scope === "classification" && (
          <fieldset className="choice-chips">
            <legend>{tx(locale, "classification")}</legend>
            {EXPENSE_CLASSIFICATIONS.map((value) => (
              <button
                key={value}
                type="button"
                className={classification === value ? "active" : ""}
                aria-pressed={classification === value}
                onClick={() => setClassification(value)}
              >
                {classificationLabel(locale, value)}
              </button>
            ))}
          </fieldset>
        )}
        <div className="habit-target-fields">
          <label>
            {tx(locale, "monthlyLimit")}
            <input
              required
              type="number"
              inputMode="decimal"
              min=".01"
              step=".01"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </label>
          <label>
            {tx(locale, "warnAt")}
            <input
              type="number"
              min="1"
              max="100"
              value={warning}
              onChange={(event) => setWarning(event.target.value)}
            />
          </label>
        </div>
        <footer>
          {existing && (
            <button
              type="button"
              className="danger-button"
              onClick={() => {
                onClose();
                void runWithUndo(locale, tx(locale, "budgetRemovedToast"), async () => {
                  await db.budgets.delete(existing.id);
                  return () => db.budgets.put(existing);
                });
              }}
            >
              {tx(locale, "remove")}
            </button>
          )}
          <span className="footer-spacer" />
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary" disabled={!valid}>
            {tx(locale, "save")}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
