import { localDate, type FinancialClassification, type FinancialTransaction } from './domain';

export interface FinancialVoiceDraft {
  type: FinancialTransaction['type'];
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

export function parseFinancialSpeech(transcript: string, defaultCurrency: string, now = new Date()): FinancialVoiceDraft {
  const normalized = transcript.trim();
  const lower = normalized.toLocaleLowerCase('es');
  const income = /(entraron|depositaron|cobr[eé]|recib[ií]|ingres[oó]|sueldo|vend[ií]|venta)/.test(lower);
  const type: FinancialTransaction['type'] = income ? 'income' : 'expense';
  const amountMinor = parseAmountMinor(lower);
  const mentionedCurrency = /\b(d[oó]lares?|usd)\b/.test(lower) ? 'USD' : /\b(euros?|eur)\b/.test(lower) ? 'EUR' : /\b(pesos?|ars)\b/.test(lower) ? 'ARS' : defaultCurrency;
  const yesterday = /\b(ayer|anoche)\b/.test(lower);
  const date = new Date(now); if (yesterday) date.setDate(date.getDate() - 1);
  const recurring = /\b(cada mes|mensual|todos los meses|suscripci[oó]n|alquiler|cuota|seguro)\b/.test(lower);
  const categoryName = inferCategory(lower, type);
  return {
    type, classification: inferClassification(lower, type, recurring), amountMinor,
    currency: mentionedCurrency, date: localDate(date), categoryName,
    description: inferDescription(normalized, lower, categoryName), paymentMethod: inferPayment(lower),
    recurring, dateWasDefaulted: !yesterday && !/\bhoy\b/.test(lower)
  };
}

export function parseFinancialMovements(
  transcript: string,
  defaultCurrency: string,
  now = new Date(),
): FinancialVoiceDraft[] {
  const segments = splitFinancialMovements(transcript);
  return segments.map((segment) =>
    parseFinancialSpeech(segment, defaultCurrency, now),
  );
}

export function splitFinancialMovements(transcript: string): string[] {
  const normalized = transcript.trim();
  if (!normalized) return [""];
  const action =
    "(?:gast(?:é|e)|pagu(?:é|e)|compr(?:é|e)|me\\s+(?:entraron|depositaron)|cobr(?:é|e)|recib(?:í|i)|ingres(?:ó|o)|vend(?:í|i))";
  return normalized
    .split(new RegExp(`(?:[!?]+|\\.(?=\\s+[A-ZÁÉÍÓÚ])|,?\\s+(?:también|después|además)\\s+|\\s+y\\s+(?=${action}\\b))`, "u"))
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseAmountMinor(text: string) {
  const match = text.match(/\b(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d{1,2}))?\s*(?:pesos?|d[oó]lares?|euros?|ars|usd|eur)?\b/);
  if (!match) return undefined;
  const major = Number(match[1].replace(/[.\s]/g, ''));
  const cents = Number((match[2] ?? '').padEnd(2, '0') || 0);
  return major * 100 + cents;
}

function inferClassification(text: string, type: FinancialTransaction['type'], recurring: boolean): FinancialClassification | undefined {
  if (recurring || /\b(sueldo|salario)\b/.test(text)) return 'fixed';
  if (type === 'income') return /(vend[ií]|venta|regalo|trabajo aislado)/.test(text) ? 'occasional' : /(comisi[oó]n|ventas)/.test(text) ? 'variable' : undefined;
  if (/(caf[eé]|medialuna|golosina|snack)/.test(text)) return 'smallExpense';
  if (/\b(comida|alimentaci[oó]n)\b/.test(text)) return 'fixed';
  if (/\b(cena|salida|supermercado|combustible|ropa)\b/.test(text)) return 'variable';
  return undefined;
}

function inferCategory(text: string, type: FinancialTransaction['type']) {
  if (/\b(sueldo|salario)\b/.test(text)) return 'Sueldo';
  if (type === 'income' && /(vend[ií]|venta)/.test(text)) return 'Venta';
  if (/(caf[eé]|medialuna|supermercado|comida)/.test(text)) return 'Alimentación';
  if (/\b(cena|salida|cine)\b/.test(text)) return 'Ocio';
  if (/\b(alquiler|seguro|cuota)\b/.test(text)) return 'Vivienda';
  return 'Revisar';
}

function inferDescription(original: string, lower: string, category: string) {
  if (/\bcena\b/.test(lower)) return /amigos/.test(lower) ? 'Cena con amigos' : 'Cena';
  if (/caf[eé]/.test(lower)) return /medialuna/.test(lower) ? 'Café y medialuna' : 'Café';
  if (/\bsueldo\b/.test(lower)) { const month = lower.match(/sueldo de (\w+)/)?.[1]; return `Sueldo${month ? ` de ${month}` : ''}`; }
  if (/\bbicicleta\b/.test(lower) && /vend[ií]/.test(lower)) return 'Venta de bicicleta';
  return category === 'Revisar' ? original.slice(0, 80) : category;
}

function inferPayment(text: string) {
  if (/\b(tarjeta|cr[eé]dito|d[eé]bito)\b/.test(text)) return 'Tarjeta';
  if (/\b(efectivo)\b/.test(text)) return 'Efectivo';
  if (/\b(transferencia|depositaron)\b/.test(text)) return 'Transferencia';
  return undefined;
}
