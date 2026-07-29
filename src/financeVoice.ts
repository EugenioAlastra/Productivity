import {
  localDate,
  type FinancialClassification,
  type FinancialTransaction,
} from "./domain";

export interface FinancialVoiceDraft {
  type: FinancialTransaction["type"];
  classification?: FinancialClassification;
  amountMinor?: number;
  currency: string;
  date: string;
  categoryName: string;
  description: string;
  paymentMethod?: string;
  recurring: boolean;
  dateWasDefaulted: boolean;
}

const EXPENSE_ACTION =
  "(?:gast[eé]|pagu[eé]|compr[eé]|me\\s+cobraron|abon[eé]|salieron|transfer[ií]\\s+para\\s+pagar|(?:i\\s+)?spent|(?:i\\s+)?paid|(?:i\\s+)?bought|(?:i\\s+)?was\\s+charged)";
const INCOME_ACTION =
  "(?:recib[ií]|cobr[eé]|me\\s+pagaron|me\\s+entraron|depositaron|gan[eé]|vend[ií]|(?:i\\s+)?received|(?:i\\s+)?earned|(?:i\\s+)?got\\s+paid|(?:they\\s+)?deposited|(?:i\\s+)?sold)";
const ANY_ACTION = `(?:${EXPENSE_ACTION}|${INCOME_ACTION})`;

export function parseFinancialSpeech(
  transcript: string,
  defaultCurrency: string,
  now = new Date(),
): FinancialVoiceDraft {
  const original = transcript.trim();
  const text = normalize(original);
  const income = new RegExp(INCOME_ACTION, "u").test(text);
  const type: FinancialTransaction["type"] = income ? "income" : "expense";
  const yesterday = /\b(ayer|anoche|yesterday|last night)\b/.test(text);
  const date = new Date(now);
  if (yesterday) date.setDate(date.getDate() - 1);
  const recurring =
    /\b(cada mes|mensual|todos los meses|monthly|every month|suscripci[oó]n|subscription|alquiler|rent|cuota|insurance|seguro)\b/.test(
      text,
    );
  const categoryName = inferCategory(text, type);
  return {
    type,
    classification: inferClassification(text, type, recurring),
    amountMinor: parseAmountMinor(text),
    currency: inferCurrency(text, defaultCurrency),
    date: localDate(date),
    categoryName,
    description: inferDescription(original, text, categoryName),
    paymentMethod: inferPayment(text),
    recurring,
    dateWasDefaulted:
      !yesterday && !/\b(hoy|today)\b/.test(text),
  };
}

export function parseFinancialMovements(
  transcript: string,
  defaultCurrency: string,
  now = new Date(),
): FinancialVoiceDraft[] {
  return splitFinancialMovements(transcript).map((segment) =>
    parseFinancialSpeech(segment, defaultCurrency, now),
  );
}

export function splitFinancialMovements(transcript: string): string[] {
  const normalized = transcript.trim();
  if (!normalized) return [];
  return normalized
    .split(
      new RegExp(
        `(?:[!?]+|\\.(?=\\s+${ANY_ACTION})|,\\s*(?=${ANY_ACTION})|\\s+(?:tambi[eé]n|despu[eé]s|adem[aá]s|also|then|afterwards|additionally)\\s*,?\\s*|\\s+(?:y|and)\\s+(?=${ANY_ACTION}))`,
        "iu",
      ),
    )
    .map((part) => part.trim().replace(/^[,.;:\s]+|[,.;:\s]+$/g, ""))
    .filter(Boolean);
}

function normalize(value: string) {
  return value.toLocaleLowerCase("und").replace(/[’']/g, "");
}

function parseAmountMinor(text: string) {
  const numeric = text.match(
    /(?:us\$|\$)?\s*(\d+(?:[.,\s]\d{3})*|\d+)(k)?(?:[.,](\d{1,2}))?\s*(?:pesos?|d[oó]lares?|dollars?|ars|usd)?\b/i,
  );
  if (numeric) {
    const raw = numeric[1].replace(/\s/g, "");
    const thousands = /^[0-9]{1,3}(?:[.,][0-9]{3})+$/.test(raw);
    const major = Number(thousands ? raw.replace(/[.,]/g, "") : raw);
    const multiplier = numeric[2] ? 1000 : 1;
    const cents = thousands
      ? 0
      : Number((numeric[3] ?? "").padEnd(2, "0") || 0);
    return major * multiplier * 100 + cents;
  }
  const wordAmounts: [RegExp, number][] = [
    [/\b(cien mil|one hundred thousand)\b/, 100_000],
    [/\b(diez mil|ten thousand)\b/, 10_000],
    [/\b(cincuenta mil|fifty thousand)\b/, 50_000],
    [/\b(veinte mil|twenty thousand)\b/, 20_000],
    [/\b(cinco mil|five thousand)\b/, 5_000],
    [/\b(mil|one thousand)\b/, 1_000],
  ];
  const found = wordAmounts.find(([pattern]) => pattern.test(text));
  return found ? found[1] * 100 : undefined;
}

function inferCurrency(text: string, fallback: string) {
  if (/\b(d[oó]lares?|dollars?|usd)\b|us\$/.test(text)) return "USD";
  if (/\b(pesos?|ars)\b/.test(text)) return "ARS";
  return fallback;
}

function inferClassification(
  text: string,
  type: FinancialTransaction["type"],
  recurring: boolean,
): FinancialClassification | undefined {
  if (
    recurring ||
    /\b(sueldo|salario|salary|wage|comida|food)\b/.test(text)
  )
    return "fixed";
  if (type === "income")
    return /\b(vend[ií]|venta|regalo|i sold|sale|gift)\b/.test(text)
      ? "occasional"
      : /\b(comisi[oó]n|commission)\b/.test(text)
        ? "variable"
        : undefined;
  if (/\b(caf[eé]|coffee|medialuna|snack|golosina)\b/.test(text))
    return "smallExpense";
  if (
    /\b(cena|dinner|salida|supermercado|groceries|combustible|fuel|ropa|clothes)\b/.test(
      text,
    )
  )
    return "variable";
  return undefined;
}

function inferCategory(
  text: string,
  type: FinancialTransaction["type"],
) {
  if (/\b(sueldo|salario|salary|wage)\b/.test(text)) return "salary";
  if (type === "income" && /\b(vend[ií]|venta|i sold|sale)\b/.test(text))
    return "sale";
  if (
    /\b(caf[eé]|coffee|medialuna|supermercado|groceries|comida|food)\b/.test(
      text,
    )
  )
    return "food";
  if (/\b(cena|dinner|salida|cine|cinema)\b/.test(text)) return "leisure";
  if (/\b(alquiler|rent|seguro|insurance|cuota)\b/.test(text))
    return "housing";
  return "review";
}

function inferDescription(original: string, text: string, category: string) {
  if (/\b(comida|food)\b/.test(text)) return "food";
  if (/\b(sueldo|salario|salary|wage)\b/.test(text)) return "salary";
  if (/\b(cena|dinner)\b/.test(text))
    return /\b(amigos|friends)\b/.test(text) ? "dinnerWithFriends" : "dinner";
  if (/\b(caf[eé]|coffee)\b/.test(text))
    return /\b(medialuna|croissant)\b/.test(text)
      ? "coffeeAndPastry"
      : "coffee";
  if (/\b(bicicleta|bicycle|bike)\b/.test(text)) return "bicycleSale";
  return category === "review" ? original.slice(0, 80) : category;
}

function inferPayment(text: string) {
  if (/\b(tarjeta|cr[eé]dito|d[eé]bito|card|credit|debit)\b/.test(text))
    return "card";
  if (/\b(efectivo|cash)\b/.test(text)) return "cash";
  if (/\b(transferencia|transfer|depositaron|deposited)\b/.test(text))
    return "transfer";
  return undefined;
}
