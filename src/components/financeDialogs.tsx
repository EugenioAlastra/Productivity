import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Calculator } from "lucide-react";
import { createId, db } from "../db";
import {
  type FinancialClassification,
  type FinancialTransaction,
  type MoneyKind,
  type UsdInvestment,
  localDate,
} from "../domain";
import { calculateExpression } from "../calculator";
import { frequentDescriptions } from "../movementMemory";
import { classificationLabel } from "../app/format";
import { type Locale } from "../app/shared";
import { DateInput, Modal } from "./ui";
import { tx } from "../i18n/copy";

export function MovementDialog({
  locale,
  currency,
  existing,
  onClose,
}: {
  locale: Locale;
  currency: string;
  existing?: FinancialTransaction;
  onClose: () => void;
}) {
  const [type, setType] = useState<"income" | "expense" | undefined>(
    existing?.type,
  );
  const [moneyKind, setMoneyKind] = useState<MoneyKind | undefined>(
    existing ? (existing.moneyKind ?? "digital") : undefined,
  );
  const [date, setDate] = useState(
    () => existing?.date ?? localDate(new Date()),
  );
  const [classification, setClassification] = useState<
    FinancialClassification | undefined
  >(existing?.classification);
  const [amount, setAmount] = useState(
    existing ? String(existing.amountMinor / 100) : "",
  );
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [description, setDescription] = useState(existing?.description ?? "");
  const chooseType = (value: "income" | "expense") => {
    if (value === type) return;
    setType(value);
    // Cada paso lo elige la persona: nada se completa con lo usado antes.
    if (!existing) {
      setMoneyKind(undefined);
      setClassification(undefined);
    }
  };
  // El monto aparece recién cuando se eligió la clasificación (al editar un
  // movimiento antiguo sin clasificación, se muestra igual).
  const showAmount = Boolean(type && moneyKind && (classification || existing));
  const descriptions =
    useLiveQuery(() => db.financialTransactions.toArray(), []) ?? [];
  const descriptionOptions = [
    ...new Set(
      descriptions
        .map((item) => item.description?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ];
  const suggestions =
    type && !existing
      ? frequentDescriptions(descriptions, type, 6, localDate(new Date()))
      : [];
  const classifications: FinancialClassification[] =
    type === "income"
      ? ["fixed", "variable", "occasional"]
      : ["fixed", "variable", "smallExpense"];
  useEffect(() => {
    if (!type) return;
    const allowed: FinancialClassification[] =
      type === "income"
        ? ["fixed", "variable", "occasional"]
        : ["fixed", "variable", "smallExpense"];
    if (classification && !allowed.includes(classification))
      setClassification(undefined);
  }, [type, classification]);
  return (
    <Modal onClose={onClose} initialFocus="dialog">
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (!type || !moneyKind || !showAmount) return;
          const data = new FormData(event.currentTarget);
          await db.financialTransactions.put({
            id: existing?.id ?? createId(),
            type,
            moneyKind,
            amountMinor: Math.round(Number(data.get("amount")) * 100),
            currency,
            date,
            categoryName: existing?.categoryName,
            classification,
            description: description.trim() || undefined,
            paymentMethod: existing?.paymentMethod,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>
          {existing ? tx(locale, "editMovement") : tx(locale, "newMovement")}
        </h2>
        <label>
          {tx(locale, "date")}
          <DateInput value={date} onChange={setDate} />
        </label>
        <fieldset className="segmented-field">
          <legend>{tx(locale, "type")}</legend>
          <div className="segmented-buttons">
            {(["income", "expense"] as const).map((value) => (
              <button
                key={value}
                type="button"
                className={type === value ? "active" : ""}
                aria-pressed={type === value}
                onClick={() => chooseType(value)}
              >
                {tx(locale, value === "income" ? "incomeOne" : "expense")}
              </button>
            ))}
          </div>
        </fieldset>
        {type && (
          <fieldset className="segmented-field">
            <legend>{tx(locale, "money")}</legend>
            <div className="segmented-buttons">
              {(["cash", "digital"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  className={moneyKind === value ? "active" : ""}
                  aria-pressed={moneyKind === value}
                  onClick={() => setMoneyKind(value)}
                >
                  {tx(locale, value === "cash" ? "cash" : "digitalMoney")}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {type && moneyKind && (
          <fieldset className="segmented-field">
            <legend>{tx(locale, "classification")}</legend>
            <div className="segmented-buttons classification-buttons">
              {classifications.map((value) => (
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
            </div>
          </fieldset>
        )}
        {showAmount && (
          <>
            <label>
              {tx(locale, "amount")}
              <div className="amount-calculator-control">
                <input
                  required
                  autoFocus={!existing}
                  name="amount"
                  type="number"
                  inputMode="decimal"
                  min=".01"
                  step=".01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
                <button
                  type="button"
                  className="calculator-trigger"
                  aria-label={tx(locale, "openCalculator")}
                  title={tx(locale, "openCalculator")}
                  onClick={() => setCalculatorOpen(true)}
                >
                  <Calculator />
                </button>
              </div>
            </label>
            <label>
              {tx(locale, "descriptionField")}
              <input
                name="description"
                list="transaction-description-history"
                autoComplete="off"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
              <datalist id="transaction-description-history">
                {descriptionOptions.map((description) => (
                  <option value={description} key={description} />
                ))}
              </datalist>
            </label>
            {suggestions.length > 0 && (
              <div
                className="quick-descriptions"
                role="group"
                aria-label={tx(locale, "frequentDescriptions")}
              >
                {suggestions.map((item) => (
                  <button
                    type="button"
                    key={item.description}
                    className={description === item.description ? "active" : ""}
                    onClick={() => {
                      setDescription(item.description);
                    }}
                  >
                    {item.description}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        <footer>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button
            className="primary"
            disabled={!type || !moneyKind || !showAmount}
          >
            {tx(locale, "confirmMovement")}
          </button>
        </footer>
      </form>
      {calculatorOpen && (
        <CalculatorDialog
          locale={locale}
          initialValue={amount}
          onApply={(value) => {
            setAmount(value);
            setCalculatorOpen(false);
          }}
          onClose={() => setCalculatorOpen(false)}
        />
      )}
    </Modal>
  );
}
export function CalculatorDialog({
  locale,
  initialValue,
  onApply,
  onClose,
}: {
  locale: Locale;
  initialValue: string;
  onApply: (value: string) => void;
  onClose: () => void;
}) {
  const [expression, setExpression] = useState(initialValue);
  const [error, setError] = useState(false);
  const useTouchCalculator = useTouchCalculatorInput();
  const calculate = () => {
    try {
      const result = calculateExpression(expression);
      if (result <= 0) throw new Error("non-positive");
      const value = String(Number(result.toFixed(10)));
      setExpression(value);
      setError(false);
      return value;
    } catch {
      setError(true);
      return undefined;
    }
  };
  const appendKey = (key: string) => {
    setError(false);
    if (key === "C") return setExpression("");
    if (key === "⌫") return setExpression((value) => value.slice(0, -1));
    if (key === "()") {
      return setExpression((value) => {
        const opens = [...value].filter(
          (character) => character === "(",
        ).length;
        const closes = [...value].filter(
          (character) => character === ")",
        ).length;
        const previous = value.trimEnd().at(-1);
        const shouldOpen =
          opens === closes || previous === "(" || /[+−×÷]/.test(previous ?? "");
        return `${value}${shouldOpen ? "(" : ")"}`;
      });
    }
    setExpression((value) => `${value}${key}`);
  };
  const keys = [
    "C",
    "()",
    "%",
    "÷",
    "7",
    "8",
    "9",
    "×",
    "4",
    "5",
    "6",
    "−",
    "1",
    "2",
    "3",
    "+",
    "0",
    ".",
    "⌫",
  ];

  return (
    <Modal onClose={onClose}>
      <section className="calculator-dialog">
        <div className="panel-heading">
          <h2>{tx(locale, "calculator")}</h2>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
        </div>
        <input
          autoFocus
          className="calculator-display"
          value={expression}
          aria-label={tx(locale, "calculator")}
          inputMode={useTouchCalculator ? "none" : "decimal"}
          readOnly={useTouchCalculator}
          onChange={(event) => {
            setExpression(event.target.value);
            setError(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              calculate();
            }
          }}
        />
        {error && (
          <small className="field-error">
            {tx(locale, "invalidCalculation")}
          </small>
        )}
        <div className="calculator-keys">
          {keys.map((key) => (
            <button type="button" key={key} onClick={() => appendKey(key)}>
              {key}
            </button>
          ))}
          <button
            type="button"
            className="primary calculator-apply"
            aria-label={tx(locale, "useResult")}
            title={tx(locale, "useResult")}
            onClick={() => {
              const value = calculate();
              if (value) onApply(value);
            }}
          >
            =
          </button>
        </div>
      </section>
    </Modal>
  );
}
function useTouchCalculatorInput() {
  const query = "(max-width: 900px) and (pointer: coarse)";
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setMatches(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return matches;
}
export function InvestmentDialog({
  locale,
  existing,
  onClose,
}: {
  locale: Locale;
  existing?: UsdInvestment;
  onClose: () => void;
}) {
  const [date, setDate] = useState(
    () => existing?.updatedDate ?? localDate(new Date()),
  );
  return (
    <Modal onClose={onClose}>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          await db.usdInvestments.put({
            id: existing?.id ?? createId(),
            name: String(data.get("name")).trim(),
            category: String(data.get("category") || "") || undefined,
            investedMinor: Math.round(Number(data.get("invested")) * 100),
            currentMinor: Math.round(Number(data.get("current")) * 100),
            updatedDate: date,
            note: String(data.get("note") || "") || undefined,
            createdAt: existing?.createdAt ?? new Date().toISOString(),
          });
          onClose();
        }}
      >
        <h2>
          {existing
            ? tx(locale, "editInvestment")
            : tx(locale, "addInvestment")}
        </h2>
        <label>
          {tx(locale, "name")}
          <input required name="name" defaultValue={existing?.name} />
        </label>
        <label>
          {tx(locale, "investmentType")}
          <input name="category" defaultValue={existing?.category} />
        </label>
        <label>
          {tx(locale, "investedCapital")}
          <input
            required
            name="invested"
            type="number"
            min="0"
            step=".01"
            defaultValue={existing ? existing.investedMinor / 100 : undefined}
          />
        </label>
        <label>
          {tx(locale, "currentValue")}
          <input
            required
            name="current"
            type="number"
            min="0"
            step=".01"
            defaultValue={existing ? existing.currentMinor / 100 : undefined}
          />
        </label>
        <label>
          {tx(locale, "lastUpdated")}
          <DateInput value={date} onChange={setDate} />
        </label>
        <label>
          {tx(locale, "note")}
          <textarea name="note" defaultValue={existing?.note} />
        </label>
        <footer>
          <button type="button" className="ghost" onClick={onClose}>
            {tx(locale, "cancel")}
          </button>
          <button className="primary">{tx(locale, "save")}</button>
        </footer>
      </form>
    </Modal>
  );
}
