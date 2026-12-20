import type {
  FinancialClassification,
  FinancialTransaction,
  MoneyKind,
} from "./domain";

export interface FrequentDescription {
  description: string;
  count: number;
  classification?: FinancialClassification;
  moneyKind?: MoneyKind;
}

/**
 * Most used descriptions for a movement type, with the classification and
 * money kind used the last time, so one tap fills the form.
 */
export function frequentDescriptions(
  transactions: FinancialTransaction[],
  type: FinancialTransaction["type"],
  limit = 6,
): FrequentDescription[] {
  const byKey = new Map<string, FrequentDescription & { lastAt: string }>();
  for (const item of transactions) {
    if (item.type !== type) continue;
    const description = item.description?.trim();
    if (!description) continue;
    const key = description.toLocaleLowerCase();
    const stamp = `${item.date}|${item.createdAt ?? ""}`;
    const current = byKey.get(key);
    if (!current) {
      byKey.set(key, {
        description,
        count: 1,
        classification: item.classification,
        moneyKind: item.moneyKind,
        lastAt: stamp,
      });
      continue;
    }
    current.count += 1;
    if (stamp > current.lastAt) {
      current.lastAt = stamp;
      current.description = description;
      current.classification = item.classification;
      current.moneyKind = item.moneyKind;
    }
  }
  return [...byKey.values()]
    .sort((a, b) => b.count - a.count || b.lastAt.localeCompare(a.lastAt))
    .slice(0, limit)
    .map((item) => ({
      description: item.description,
      count: item.count,
      classification: item.classification,
      moneyKind: item.moneyKind,
    }));
}

const MEMORY_KEY = "productivity:last-movement";

export interface MovementMemory {
  moneyKind?: MoneyKind;
}

export function readMovementMemory(
  type: FinancialTransaction["type"],
): MovementMemory {
  try {
    const stored = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "{}");
    const moneyKind = stored?.[type]?.moneyKind;
    // Sólo el tipo de dinero: la clasificación nunca se completa sola.
    return moneyKind === "cash" || moneyKind === "digital" ? { moneyKind } : {};
  } catch {
    return {};
  }
}

export function rememberMovement(
  type: FinancialTransaction["type"],
  memory: MovementMemory,
) {
  try {
    const stored = JSON.parse(localStorage.getItem(MEMORY_KEY) ?? "{}");
    localStorage.setItem(MEMORY_KEY, JSON.stringify({ ...stored, [type]: memory }));
  } catch {
    // Storage may be unavailable (private mode): the form still works.
  }
}
