import { memo, useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, FileDown, Moon, Sun } from "lucide-react";
import type { FinancialTransaction } from "../domain";
import {
  compareMonths,
  monthRange,
  periodReport,
  shiftMonth,
} from "../financeReports";
import {
  type PdfLabels,
  type PdfMode,
  currentPalette,
  exportReportPdf,
  paletteFor,
  paletteMode,
  renderReportPreview,
} from "../reportPdf";
import { Modal } from "./ui";
import {
  classificationLabel,
  codedMoneyFormatter,
  formatDate,
  monthName,
} from "../app/format";
import type { Locale } from "../app/shared";
import { showToast } from "./toast";
import { tx, txf } from "../i18n/copy";

const PERIODS = [1, 3, 6, 12] as const;

function monthLabel(monthKey: string, locale: Locale, withYear = false) {
  const [year, month] = monthKey.split("-").map(Number);
  return withYear
    ? `${monthName(month, locale)} ${year}`
    : monthName(month, locale);
}

export const FinanceReports = memo(function FinanceReports({
  locale,
  currency,
  endMonth,
  transactions,
}: {
  locale: Locale;
  currency: string;
  endMonth: string;
  transactions: FinancialTransaction[];
}) {
  const [months, setMonths] = useState<(typeof PERIODS)[number]>(3);
  const [expanded, setExpanded] = useState<string>();
  const [monthA, setMonthA] = useState(shiftMonth(endMonth, -1));
  const [monthB, setMonthB] = useState(endMonth);
  const [exporting, setExporting] = useState(false);
  const money = codedMoneyFormatter(locale, currency);
  const fallback = tx(locale, "noDescription");
  const report = useMemo(
    () => periodReport(transactions, currency, endMonth, months, fallback),
    [transactions, currency, endMonth, months, fallback],
  );
  const maxBar = Math.max(
    1,
    ...report.months.flatMap((m) => [m.incomeMinor, m.expenseMinor]),
  );
  const choices = monthRange(endMonth, 12).reverse();
  const comparison = useMemo(
    () => compareMonths(transactions, currency, monthA, monthB, fallback),
    [transactions, currency, monthA, monthB, fallback],
  );
  const classificationName = (key: string) =>
    key === "unclassified"
      ? tx(locale, "unclassified")
      : classificationLabel(locale, key as never);
  const periodText = `${monthLabel(report.months[0].month, locale, true)} – ${monthLabel(endMonth, locale, true)}`;

  const pdfLabels = (): PdfLabels => ({
    title: tx(locale, "spendingReport"),
    subtitle:
      months === 1
        ? monthLabel(endMonth, locale, true)
        : periodText.replace("–", "-"),
    generated: `${tx(locale, "generatedOn")} ${formatDate(new Date().toISOString().slice(0, 10), locale)}`,
    income: tx(locale, "income"),
    expenses: tx(locale, "expenses"),
    balance: tx(locale, "balance"),
    average: tx(locale, "monthlyAverage"),
    byMonth: tx(locale, "byMonth"),
    categories: tx(locale, "spendingByCategory"),
    share: tx(locale, "participation"),
    classifications: tx(locale, "classification"),
    largestExpenses: tx(locale, "largestExpenses"),
    largestIncome: tx(locale, "largestIncome"),
    noData: tx(locale, "noExpensesPeriod"),
    footer: "Productivity",
    paretoSummary: (kind, picked, total, countShare, moneyShare) =>
      txf(locale, kind === "expense" ? "paretoExpenses" : "paretoIncome", {
        picked,
        total,
        countShare,
        moneyShare,
      }),
    more: (count) => txf(locale, "moreMovements", { count }),
    times: (count) =>
      count === 1
        ? tx(locale, "timesOne")
        : txf(locale, "timesMany", { count }),
    axisMoney: (minor) =>
      `${currency} ${new Intl.NumberFormat(
        locale === "es" ? "es-AR" : "en-US",
        {
          notation: "compact",
          maximumFractionDigits: 1,
        },
      ).format(minor / 100)}`,
    monthName: (key) => monthLabel(key, locale),
    classificationName,
    date: (value) => formatDate(value, locale),
  });
  const [preview, setPreview] = useState(false);

  const exportPdf = async (mode: PdfMode) => {
    setExporting(true);
    try {
      await exportReportPdf(
        report,
        paletteFor(currentPalette(), mode),
        pdfLabels(),
        money,
        `productivity-${tx(locale, "reportFile")}-${endMonth}-${months}m.pdf`,
      );
      showToast({ message: tx(locale, "pdfReady") });
      setPreview(false);
    } catch {
      showToast({ message: tx(locale, "pdfFailed") });
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="panel finance-reports" aria-labelledby="reports-title">
      <div className="panel-heading">
        <div>
          <h2 id="reports-title">
            <BarChart3 aria-hidden="true" />
            {tx(locale, "spendingAnalysis")}
          </h2>
          <small>{periodText}</small>
        </div>
        <button className="primary" onClick={() => setPreview(true)}>
          <FileDown aria-hidden="true" />
          {tx(locale, "exportPdf")}
        </button>
      </div>
      <div
        className="choice-chips"
        role="group"
        aria-label={tx(locale, "reportPeriod")}
      >
        {PERIODS.map((value) => (
          <button
            key={value}
            type="button"
            className={months === value ? "active" : ""}
            aria-pressed={months === value}
            onClick={() => setMonths(value)}
          >
            {value === 1
              ? tx(locale, "lastMonth")
              : txf(locale, "lastMonths", { count: String(value) })}
          </button>
        ))}
      </div>
      <div className="report-kpis">
        <div>
          <span>{tx(locale, "income")}</span>
          <strong className="positive">{money(report.incomeMinor)}</strong>
        </div>
        <div>
          <span>{tx(locale, "expenses")}</span>
          <strong className="negative">{money(report.expenseMinor)}</strong>
        </div>
        <div>
          <span>{tx(locale, "balance")}</span>
          <strong>{money(report.balanceMinor)}</strong>
        </div>
        <div>
          <span>{tx(locale, "monthlyAverage")}</span>
          <strong>{money(report.averageExpenseMinor)}</strong>
        </div>
      </div>
      {months > 1 && (
        <div
          className="report-bars"
          role="list"
          aria-label={tx(locale, "byMonth")}
        >
          {report.months.map((month) => (
            <div
              className="report-bar"
              role="listitem"
              key={month.month}
              aria-label={`${monthLabel(month.month, locale, true)}: ${tx(locale, "income")} ${money(month.incomeMinor)}, ${tx(locale, "expenses")} ${money(month.expenseMinor)}`}
            >
              <div className="report-bar-pair" aria-hidden="true">
                <i
                  className="income"
                  style={{ height: `${(month.incomeMinor / maxBar) * 100}%` }}
                />
                <i
                  className="expense"
                  style={{ height: `${(month.expenseMinor / maxBar) * 100}%` }}
                />
              </div>
              <span aria-hidden="true">{monthLabel(month.month, locale)}</span>
            </div>
          ))}
        </div>
      )}
      <h3>{tx(locale, "spendingByCategory")}</h3>
      {report.categories.length ? (
        <ul className="report-categories">
          {report.categories.slice(0, 12).map((category) => {
            const last = category.perMonth[category.perMonth.length - 1];
            const previous = category.perMonth[category.perMonth.length - 2];
            const open = expanded === category.name;
            return (
              <li key={category.name}>
                <button
                  type="button"
                  aria-expanded={months > 1 ? open : undefined}
                  onClick={() =>
                    months > 1 && setExpanded(open ? undefined : category.name)
                  }
                >
                  <span className="report-category-name">{category.name}</span>
                  <i aria-hidden="true">
                    <b style={{ width: `${category.share * 100}%` }} />
                  </i>
                  <small>{Math.round(category.share * 100)}%</small>
                  <strong>{money(category.totalMinor)}</strong>
                  {months > 1 && previous !== undefined && previous > 0 && (
                    <em
                      className={
                        last > previous ? "up" : last < previous ? "down" : ""
                      }
                    >
                      {last >= previous ? "+" : ""}
                      {Math.round(((last - previous) / previous) * 100)}%
                    </em>
                  )}
                </button>
                {open && (
                  <div className="report-category-months">
                    {category.perMonth.map((value, index) => (
                      <div key={report.months[index].month}>
                        <span>
                          {monthLabel(report.months[index].month, locale)}
                        </span>
                        <i aria-hidden="true">
                          <b
                            style={{
                              width: `${(value / Math.max(1, ...category.perMonth)) * 100}%`,
                            }}
                          />
                        </i>
                        <strong>{money(value)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted-text">{tx(locale, "noExpensesPeriod")}</p>
      )}
      <h3>{tx(locale, "compareMonths")}</h3>
      <div className="compare-selectors">
        <select
          aria-label={tx(locale, "firstMonth")}
          value={monthA}
          onChange={(event) => setMonthA(event.target.value)}
        >
          {choices.map((value) => (
            <option key={value} value={value}>
              {monthLabel(value, locale, true)}
            </option>
          ))}
        </select>
        <span aria-hidden="true">→</span>
        <select
          aria-label={tx(locale, "secondMonth")}
          value={monthB}
          onChange={(event) => setMonthB(event.target.value)}
        >
          {choices.map((value) => (
            <option key={value} value={value}>
              {monthLabel(value, locale, true)}
            </option>
          ))}
        </select>
      </div>
      {comparison.length ? (
        <table className="compare-table">
          <thead>
            <tr>
              <th scope="col">{tx(locale, "category")}</th>
              <th scope="col">{monthLabel(monthA, locale)}</th>
              <th scope="col">{monthLabel(monthB, locale)}</th>
              <th scope="col">{tx(locale, "change")}</th>
            </tr>
          </thead>
          <tbody>
            {comparison.slice(0, 10).map((row) => (
              <tr key={row.name}>
                <th scope="row">{row.name}</th>
                <td>{money(row.aMinor)}</td>
                <td>{money(row.bMinor)}</td>
                <td
                  className={
                    row.deltaMinor > 0 ? "up" : row.deltaMinor < 0 ? "down" : ""
                  }
                >
                  {row.deltaMinor > 0 ? "+" : ""}
                  {money(row.deltaMinor)}
                  {row.deltaPercent !== null &&
                    ` (${row.deltaPercent > 0 ? "+" : ""}${row.deltaPercent}%)`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted-text">{tx(locale, "noExpensesPeriod")}</p>
      )}
      {preview && (
        <PdfPreview
          locale={locale}
          exporting={exporting}
          initialMode={paletteMode(currentPalette())}
          render={(mode) =>
            renderReportPreview(
              report,
              paletteFor(currentPalette(), mode),
              pdfLabels(),
              money,
            )
          }
          onDownload={(mode) => void exportPdf(mode)}
          onClose={() => setPreview(false)}
        />
      )}
    </section>
  );
});

/** Shows the report pages as images before downloading: works on every phone. */
function PdfPreview({
  locale,
  exporting,
  initialMode,
  render,
  onDownload,
  onClose,
}: {
  locale: Locale;
  exporting: boolean;
  initialMode: PdfMode;
  render: (mode: PdfMode) => HTMLCanvasElement[];
  onDownload: (mode: PdfMode) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<PdfMode>(initialMode);
  const [pages, setPages] = useState<string[]>([]);
  const renderRef = useRef(render);
  useEffect(() => {
    // Se dibuja al abrir y al cambiar de modo, fuera del render de React.
    const id = window.setTimeout(() => {
      setPages(
        renderRef.current(mode).map((canvas) => canvas.toDataURL("image/png")),
      );
    }, 0);
    return () => window.clearTimeout(id);
  }, [mode]);
  return (
    <Modal onClose={onClose}>
      <div className="pdf-preview">
        <h2>{tx(locale, "pdfPreview")}</h2>
        <div
          className="segmented-buttons pdf-mode"
          role="group"
          aria-label={tx(locale, "pdfAppearance")}
        >
          {(["dark", "light"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={mode === value ? "active" : ""}
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
            >
              {value === "dark" ? (
                <Moon aria-hidden="true" />
              ) : (
                <Sun aria-hidden="true" />
              )}
              {tx(locale, value)}
            </button>
          ))}
        </div>
        <div className="pdf-preview-pages" aria-busy={!pages.length}>
          {pages.map((src, index) => (
            <img
              key={index}
              src={src}
              alt={txf(locale, "pdfPreviewPage", {
                page: index + 1,
                pages: pages.length,
              })}
            />
          ))}
        </div>
        <footer>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "close")}
          </button>
          <button
            type="button"
            className="primary"
            disabled={exporting || !pages.length}
            aria-busy={exporting}
            onClick={() => onDownload(mode)}
          >
            <FileDown aria-hidden="true" />
            {tx(locale, "downloadPdf")}
          </button>
        </footer>
      </div>
    </Modal>
  );
}
