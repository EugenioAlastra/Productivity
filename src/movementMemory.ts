import type { FinancialClassification, FinancialTransaction, MoneyKind } from "./domain";

export interface FrequentDescription {
  description: string;
  count: number;
  classification?: FinancialClassification;
  moneyKind?: MoneyKind;
}

/** Days after which a past use counts half as much as one made today. */
export const DESCRIPTION_HALF_LIFE_DAYS = 30;

function daysBetween(from: string, to: string) {
  return (
    (Date.parse(`${to.slice(0, 10)}T12:00:00Z`) -
      Date.parse(`${from.slice(0, 10)}T12:00:00Z`)) /
    86_400_000
  );
}

/**
 * The descriptions the person picks most for a movement type, weighting
 * recent uses more: each use counts half after `DESCRIPTION_HALF_LIFE_DAYS`,
 * so a description that stops being used gives way to the new habit.
 * Each one carries the classification and money kind used the last time.
 */
export function frequentDescriptions(
  transactions: FinancialTransaction[],
  type: FinancialTransaction["type"],
  limit = 6,
  today?: string,
): FrequentDescription[] {
  const reference =
    today ??
    transactions.reduce((latest, item) => (item.date > latest ? item.date : latest), "");
  const byKey = new Map<string, FrequentDescription & { lastAt: string; score: number }>();
  for (const item of transactions) {
    if (item.type !== type) continue;
    const description = item.description?.trim();
    if (!description) continue;
    const key = description.toLocaleLowerCase();
    const stamp = `${item.date}|${item.createdAt ?? ""}`;
    const age = Math.max(0, daysBetween(item.date, reference));
    const weight = 0.5 ** (age / DESCRIPTION_HALF_LIFE_DAYS);
    const current = byKey.get(key);
    if (!current) {
      byKey.set(key, {
        description,
        count: 1,
        score: weight,
        classification: item.classification,
        moneyKind: item.moneyKind,
        lastAt: stamp,
      });
      continue;
    }
    current.count += 1;
    current.score += weight;
    if (stamp > current.lastAt) {
      current.lastAt = stamp;
      current.description = description;
      current.classification = item.classification;
      current.moneyKind = item.moneyKind;
    }
  }
  return [...byKey.values()]
    .sort(
      (a, b) =>
        b.score - a.score || b.count - a.count || b.lastAt.localeCompare(a.lastAt),
    )
    .slice(0, limit)
    .map((item) => ({
      description: item.description,
      count: item.count,
      classification: item.classification,
      moneyKind: item.moneyKind,
    }));
}
