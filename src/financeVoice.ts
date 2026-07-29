import {
  localDate,
  type FinancialClassification,
  type FinancialTransaction,
} from "./domain";

export interface FinancialVoiceDraft {
  draftId: string;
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
  "(?:me\\s+gast[eé]|gast[eé]|pagu[eé]|compr[eé]|me\\s+cobraron|abon[eé]|salieron|transfer[ií]\\s+para\\s+pagar|desembols[eé]|(?:i\\s+)?spent|(?:i\\s+)?paid|(?:i\\s+)?bought|(?:i\\s+)?was\\s+charged)";
const INCOME_ACTION =
  "(?:me\\s+entraron|recib[ií]|cobr[eé]|me\\s+pagaron|me\\s+depositaron|depositaron|me\\s+transfirieron|gan[eé]|vend[ií]|me\\s+devolvieron|me\\s+reembolsaron|me\\s+regalaron|me\\s+dieron|ingresaron|percib[ií]|(?:i\\s+)?received|(?:i\\s+)?earned|(?:i\\s+)?got\\s+paid|(?:they\\s+)?deposited|(?:i\\s+)?sold|(?:i\\s+)?was\\s+refunded|(?:i\\s+)?was\\s+given)";
const ANY_ACTION = `(?:${EXPENSE_ACTION}|${INCOME_ACTION})`;

export interface FinancialMovementAnalysis {
  drafts: FinancialVoiceDraft[];
  detectedAnchorCount: number;
  detectedAmountCount: number;
  unassociatedAmountCount: number;
  unassociatedFragments: string[];
}

export function parseFinancialSpeech(
  transcript: string,
  defaultCurrency: string,
  now = new Date(),
  draftId = "draft-0",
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
    draftId,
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
  return analyzeFinancialMovements(transcript, defaultCurrency, now).drafts;
}

export function analyzeFinancialMovements(
  transcript: string,
  defaultCurrency: string,
  now = new Date(),
): FinancialMovementAnalysis {
  const segments = splitFinancialMovements(transcript);
  const drafts = segments.map((segment, index) =>
    parseFinancialSpeech(
      segment,
      defaultCurrency,
      now,
      createDraftId(index, segment),
    ),
  );
  const anchors = findAnchors(transcript);
  const amounts = findAmounts(normalize(transcript));
  const usedAnchors = new Set<number>();
  const unassociated = amounts.filter((amount) => {
    let anchorIndex = -1;
    for (let index = 0; index < anchors.length; index++) {
      if ((anchors[index].index ?? 0) <= amount.index) anchorIndex = index;
      else break;
    }
    if (anchorIndex < 0 || usedAnchors.has(anchorIndex)) return true;
    usedAnchors.add(anchorIndex);
    return false;
  });
  return {
    drafts,
    detectedAnchorCount: anchors.length,
    detectedAmountCount: amounts.length,
    unassociatedAmountCount: unassociated.length,
    unassociatedFragments: unassociated.map((amount) =>
      transcript
        .slice(
          Math.max(0, amount.index - 24),
          Math.min(transcript.length, amount.index + amount.length + 24),
        )
        .trim(),
    ),
  };
}

export function splitFinancialMovements(transcript: string): string[] {
  const normalized = transcript.trim();
  if (!normalized) return [];
  const anchors = findAnchors(normalized);
  return anchors.map((anchor, index) => {
    const start = anchor.index ?? 0;
    const end = anchors[index + 1]?.index ?? normalized.length;
    return normalized
      .slice(start, end)
      .trim()
      .replace(/^[,.;:\s]+|[,.;:\s]+$/g, "");
  });
}

function findAnchors(text: string) {
  return [...text.matchAll(new RegExp(ANY_ACTION, "giu"))];
}

function createDraftId(index: number, segment: string) {
  let hash = 2166136261;
  for (const character of segment)
    hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return `draft-${index}-${(hash >>> 0).toString(16)}`;
}

function normalize(value: string) {
  return value
    .toLocaleLowerCase("und")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[’']/g, "");
}

function parseAmountMinor(text: string) {
  const amount = findAmounts(text)[0];
  if (!amount) return undefined;
  if (amount.numeric) {
    const raw = amount.numeric.replace(/\s/g, "");
    const thousands = /^[0-9]{1,3}(?:[.,][0-9]{3})+$/.test(raw);
    const major = Number(thousands ? raw.replace(/[.,]/g, "") : raw);
    const multiplier = amount.multiplier ? 1000 : 1;
    const cents = thousands
      ? 0
      : Number((amount.cents ?? "").padEnd(2, "0") || 0);
    return major * multiplier * 100 + cents;
  }
  return amount.wordValue! * 100;
}

interface DetectedAmount {
  index: number;
  length: number;
  numeric?: string;
  multiplier?: string;
  cents?: string;
  wordValue?: number;
}

function findAmounts(text: string): DetectedAmount[] {
  const amounts: DetectedAmount[] = [];
  const numericPattern =
    /(?:us\$|\$)?\s*(\d+(?:[.,\s]\d{3})*|\d+)\s*(k|mil|thousand)?(?:[.,](\d{1,2}))?\s*(?:pesos?|d[oó]lares?|dollars?|ars|usd)?\b/giu;
  for (const match of text.matchAll(numericPattern))
    amounts.push({
      index: match.index ?? 0,
      length: match[0].length,
      numeric: match[1],
      multiplier: match[2],
      cents: match[3],
    });
  const wordValues: [RegExp, number][] = [
    [/\b(cien mil|one hundred thousand)\b/giu, 100_000],
    [/\b(cincuenta mil|fifty thousand)\b/giu, 50_000],
    [/\b(treinta mil|thirty thousand)\b/giu, 30_000],
    [/\b(veinte mil|twenty thousand)\b/giu, 20_000],
    [/\b(diez mil|ten thousand)\b/giu, 10_000],
    [/\b(cinco mil|five thousand)\b/giu, 5_000],
    [/\b(mil|one thousand)\b/giu, 1_000],
  ];
  for (const [pattern, wordValue] of wordValues)
    for (const match of text.matchAll(pattern))
      if (
        !amounts.some(
          (amount) =>
            amount.index <= (match.index ?? 0) &&
            amount.index + 20 > (match.index ?? 0),
        )
      )
        amounts.push({
          index: match.index ?? 0,
          length: match[0].length,
          wordValue,
        });
  return amounts.sort((a, b) => a.index - b.index);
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
    /\b(sueldo|salario|salary|wage|cobr[eé]|comida|food|almuerzo|lunch|desayuno|breakfast)\b/.test(text)
  )
    return "fixed";
  if (type === "income")
    return /\b(vend[ií]|venta|regal|me dieron|i sold|sale|gift|was given)\w*/.test(text)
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
  if (/\b(sueldo|salario|salary|wage|cobr[eé])\b/.test(text)) return "salary";
  if (type === "income" && /\b(regal|me dieron|gift|was given)\w*/.test(text))
    return "gift";
  if (type === "income" && /\b(vend[ií]|venta|i sold|sale)\b/.test(text))
    return "sale";
  if (
    /\b(caf[eé]|coffee|medialuna|supermercado|groceries|comida|food|almuerzo|lunch|desayuno|breakfast)\b/.test(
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
  if (/\b(almuerzo|lunch)\b/.test(text)) return "lunch";
  if (/\b(desayuno|breakfast)\b/.test(text)) return "breakfast";
  if (/\b(sueldo|salario|salary|wage|cobr[eé])\b/.test(text)) return "salary";
  if (/\b(regal|me dieron|gift|was given)\w*/.test(text)) return "giftReceived";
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
