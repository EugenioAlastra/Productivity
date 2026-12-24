import { useState } from "react";
import { CirclePlus } from "lucide-react";
import { createId, db } from "../db";
import {
  type FinancialTransaction,
  type Profile,
  type UsdHoldings,
  type UsdInvestment,
  financialSummary,
  localDate,
  shouldOfferLegacyFinanceReset,
} from "../domain";
import {
  applyUsdAdjustment,
  classificationDistribution,
  newestTransactionsFirst,
  usdHoldingsSummary,
  visibleUsdInvestments,
} from "../financeAnalytics";
import { formatDisplayTime } from "../dates";
import {
  classificationLabel,
  codedMoneyFormatter,
  formatDate,
  usdFormatter,
} from "../app/format";
import { type Locale, financeOpeningState } from "../app/shared";
import { DistributionPie } from "../components/charts";
import {
  Empty,
  LegacyFinanceOpeningNotice,
  Metric,
  MonthSelector,
} from "../components/ui";
import { tx } from "../i18n/copy";
import { runWithUndo } from "../app/undo";
import { AfterPaint } from "../components/AfterPaint";
import { BudgetsPanel } from "../components/BudgetsPanel";
import { FinanceReports } from "../components/FinanceReports";

export function FinancePage({
  locale,
  profile,
  accountCreatedAt,
  items,
  holdings,
  investments,
  onManual,
  onEdit,
  onInvestment,
}: {
  locale: Locale;
  profile: Profile;
  accountCreatedAt?: string;
  items: FinancialTransaction[];
  holdings?: UsdHoldings;
  investments: UsdInvestment[];
  onManual: () => void;
  onEdit: (item: FinancialTransaction) => void;
  onInvestment: (item: UsdInvestment | "new") => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const periodKey = `${year}-${String(month).padStart(2, "0")}`;
  const currency = profile.currency ?? "ARS";
  const money = codedMoneyFormatter(locale, profile.currency ?? "ARS");
  const periodItems = items.filter(
    (item) => item.date.startsWith(periodKey) && item.currency === currency,
  );
  const summary = financialSummary(periodItems);
  const opening = financeOpeningState(profile);
  const accountSummary = financialSummary(
    items.filter(
      (item) => item.currency === currency && item.createdAt >= opening.startsAt,
    ),
    opening.balances,
  );
  const offerLegacyFinanceReset = shouldOfferLegacyFinanceReset(
    profile,
    items.length,
    accountCreatedAt,
  );
  const incomeDistribution = classificationDistribution(periodItems, "income");
  const expenseDistribution = classificationDistribution(periodItems, "expense");
  return (
    <>
      <div className="finance-first-screen">
      <header className="page-header compact-header">
        <div>
          <p className="eyebrow">{tx(locale, "personalFinance")}</p>
          <h1>{tx(locale, "finance")}</h1>
          <p>{tx(locale, "financeHelp")}</p>
        </div>
        <div className="toolbar-actions">
          <button className="primary" onClick={onManual}>
            <CirclePlus />
            {tx(locale, "addTransaction")}
          </button>
        </div>
      </header>
      <MonthSelector
        locale={locale}
        year={year}
        month={month}
        now={now}
        allowFuture
        onChange={(nextYear, nextMonth) => {
          setYear(nextYear);
          setMonth(nextMonth);
        }}
      />
      <div className="metric-grid compact-metrics finance-balance-metrics">
        <Metric
          label={tx(locale, "income")}
          value={money(summary.income)}
          tone="positive"
        />
        <Metric
          label={tx(locale, "expenses")}
          value={money(summary.expense)}
          tone="negative"
        />
        <Metric
          label={tx(locale, "cash")}
          value={money(accountSummary.cashBalance)}
          tone="balance"
        />
        <Metric
          label={tx(locale, "digitalMoney")}
          value={money(accountSummary.digitalBalance)}
          tone="balance"
        />
      </div>
      <LegacyFinanceOpeningNotice
        locale={locale}
        visible={offerLegacyFinanceReset}
      />
      <div className="finance-chart-grid">
        <DistributionPie
          locale={locale}
          title={tx(locale, "incomeDistribution")}
          empty={tx(locale, "noIncomeRecorded")}
          items={incomeDistribution}
          money={money}
          transactions={periodItems}
          type="income"
        />
        <DistributionPie
          locale={locale}
          title={tx(locale, "expenseDistribution")}
          empty={tx(locale, "noExpensesRecorded")}
          items={expenseDistribution}
          money={money}
          transactions={periodItems}
          type="expense"
        />
      </div>
      </div>
      <AfterPaint>
      <BudgetsPanel
        locale={locale}
        currency={currency}
        monthKey={periodKey}
        transactions={items}
      />
      <UsdHoldingsSection
        locale={locale}
        holdings={holdings}
        investments={investments}
        onInvestment={onInvestment}
      />
      <FinanceReports
        locale={locale}
        currency={currency}
        endMonth={periodKey}
        transactions={items}
      />
      <section className="panel transaction-section">
        <h2>{tx(locale, "movements")}</h2>
        {periodItems.length ? (
          <div className="transaction-table" role="table">
            <div className="transaction-head" role="row">
              <strong role="columnheader">{tx(locale, "date")}</strong>
              <strong role="columnheader">{tx(locale, "movement")}</strong>
              <strong role="columnheader">{tx(locale, "amount")}</strong>
              <strong role="columnheader">{tx(locale, "type")}</strong>
              <strong role="columnheader">{tx(locale, "money")}</strong>
              <strong role="columnheader">{tx(locale, "actions")}</strong>
            </div>
            {newestTransactionsFirst(periodItems)
              .map((item) => (
                <div className="transaction-row" role="row" key={item.id}>
                  <span className="transaction-date" data-label={tx(locale, "date")} role="cell">
                    <span>{formatDate(item.date, locale)}</span>
                    <small>{formatDisplayTime(item.createdAt)}</small>
                  </span>
                  <strong
                    data-label={tx(locale, "movement")}
                    role="cell"
                    className={item.type}
                  >
                    {tx(locale, item.type === "income" ? "incomeOne" : "expense")}
                  </strong>
                  <span data-label={tx(locale, "amount")} role="cell">
                    {money(item.amountMinor)}
                  </span>
                  <span data-label={tx(locale, "type")} role="cell">
                    {classificationLabel(locale, item.classification)}
                  </span>
                  <span data-label={tx(locale, "money")} role="cell">
                    {tx(
                      locale,
                      (item.moneyKind ?? "digital") === "cash"
                        ? "cash"
                        : "digitalMoney",
                    )}
                  </span>
                  <div className="transaction-actions" role="cell">
                    <button className="text-button" onClick={() => onEdit(item)}>
                      {tx(locale, "edit")}
                    </button>
                    <button
                      className="text-button"
                      onClick={() =>
                        void db.financialTransactions.add({
                          ...item,
                          id: createId(),
                          createdAt: new Date().toISOString(),
                        })
                      }
                    >
                      {tx(locale, "duplicate")}
                    </button>
                    <button
                      className="danger-button"
                      onClick={() =>
                        void runWithUndo(
                          locale,
                          tx(locale, "movementRemovedToast"),
                          async () => {
                            await db.financialTransactions.delete(item.id);
                            return () => db.financialTransactions.put(item);
                          },
                        )
                      }
                    >
                      {tx(locale, "remove")}
                    </button>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <Empty text={tx(locale, "noMovements")} />
        )}
      </section>
      </AfterPaint>
    </>
  );
}
export function UsdHoldingsSection({
  locale,
  holdings,
  investments,
  onInvestment,
}: {
  locale: Locale;
  holdings?: UsdHoldings;
  investments: UsdInvestment[];
  onInvestment: (item: UsdInvestment | "new") => void;
}) {
  const [cashSavings, setCashSavings] = useState("");
  const [digitalSavings, setDigitalSavings] = useState("");
  const [investment, setInvestment] = useState("");
  const summary = usdHoldingsSummary(holdings, investments);
  const listedInvestments = visibleUsdInvestments(investments);
  const usd = usdFormatter(locale);
  return (
    <section className="panel usd-holdings">
      <div className="panel-heading">
        <div>
          <h2>{tx(locale, "usdHoldings")}</h2>
          <p>{tx(locale, "usdManualNotice")}</p>
        </div>
      </div>
      <div className="usd-quick-editors">
        <div className="usd-savings-editor">
          <strong>{tx(locale, "usdSavings")}</strong>
          <div className="usd-savings-editor-grid">
            {([
              ["cashUsdSavings", cashSavings, setCashSavings, "cash"],
              [
                "digitalUsdSavings",
                digitalSavings,
                setDigitalSavings,
                "digital",
              ],
            ] as const).map(([label, value, setValue, kind]) => (
              <label key={kind}>
                {tx(locale, label)}
                <span className="usd-register-row">
                  <input
                    type="number"
                    inputMode="decimal"
                    step=".01"
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                  />
                  <button
                    type="button"
                    className="primary"
                    onClick={() => {
                      const adjustment = Number(value);
                      if (!Number.isFinite(adjustment) || adjustment === 0)
                        return;
                      const current = usdHoldingsSummary(holdings, investments);
                      const nextCash =
                        kind === "cash"
                          ? applyUsdAdjustment(current.cashSavings, adjustment)
                          : current.cashSavings;
                      const nextDigital =
                        kind === "digital"
                          ? applyUsdAdjustment(current.digitalSavings, adjustment)
                          : current.digitalSavings;
                      void db.usdHoldings
                        .put({
                          id: "usd-holdings",
                          savingsMinor: nextCash + nextDigital,
                          cashSavingsMinor: nextCash,
                          digitalSavingsMinor: nextDigital,
                          updatedAt: new Date().toISOString(),
                        })
                        .then(() => setValue(""));
                    }}
                  >
                    {tx(locale, "register")}
                  </button>
                </span>
              </label>
            ))}
          </div>
        </div>
        <label className="usd-investment-editor">
          {tx(locale, "usdInvestments")}
          <span className="usd-register-row">
            <input
              type="number"
              inputMode="decimal"
              step=".01"
              value={investment}
              onChange={(event) => setInvestment(event.target.value)}
            />
            <button
              type="button"
              className="primary"
              onClick={() => {
                const adjustment = Number(investment);
                if (!Number.isFinite(adjustment) || adjustment === 0) return;
                const now = new Date();
                void db.usdInvestments
                  .put({
                    id: createId(),
                    name: tx(locale, "registeredInvestment"),
                    balanceAdjustment: true,
                    investedMinor: Math.round(adjustment * 100),
                    currentMinor: Math.round(adjustment * 100),
                    updatedDate: localDate(now),
                    createdAt: now.toISOString(),
                  })
                  .then(() => setInvestment(""));
              }}
            >
              {tx(locale, "register")}
            </button>
          </span>
        </label>
      </div>
      <div className="holdings-metrics">
        <div className="metric usd-savings-metric">
          <span>{tx(locale, "usdSavings")}</span>
          <strong>{usd(summary.savings)}</strong>
          <div className="usd-savings-breakdown">
            <small>
              {tx(locale, "cashUsdSavings")}
              <b>{usd(summary.cashSavings)}</b>
            </small>
            <small>
              {tx(locale, "digitalUsdSavings")}
              <b>{usd(summary.digitalSavings)}</b>
            </small>
          </div>
        </div>
        <Metric
          label={tx(locale, "usdInvestments")}
          value={usd(summary.currentInvestments)}
        />
        <Metric
          label={tx(locale, "totalHoldings")}
          value={usd(summary.totalHoldings)}
        />
      </div>
      <div className="investment-list">
        {listedInvestments.length ? listedInvestments.map((investment) => (
          <div className="stat-row" key={investment.id}>
            <span>
              <strong>{investment.name}</strong>
              {investment.category ? ` · ${investment.category}` : ""}
            </span>
            <span>{usd(investment.investedMinor)}</span>
            <strong>{usd(investment.currentMinor)}</strong>
            <button
              className="text-button"
              onClick={() => onInvestment(investment)}
            >
              {tx(locale, "edit")}
            </button>
            <button
              className="danger-button"
              onClick={() =>
                void runWithUndo(
                  locale,
                  tx(locale, "investmentRemovedToast"),
                  async () => {
                    await db.usdInvestments.delete(investment.id);
                    return () => db.usdInvestments.put(investment);
                  },
                )
              }
            >
              {tx(locale, "remove")}
            </button>
          </div>
        )) : <Empty text={tx(locale, "noInvestments")} />}
      </div>
    </section>
  );
}
