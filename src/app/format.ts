import { intlLocale } from "../i18n/copy";
import { type AreaStatus, type FinancialClassification, type RestReason } from "../domain";
import { formatDisplayDate } from "../dates";
import { type SyncViewState } from "../supabase";
import { type Locale } from "./shared";
import { type CopyKey, tx, txf } from "../i18n/copy";

export function quarterCalendarMonths(startsAt: string) {
  const [year, month] = startsAt.split("-").map(Number);
  return Array.from({ length: 3 }, (_, offset) => {
    const date = new Date(year, month - 1 + offset, 1, 12);
    const monthYear = date.getFullYear();
    const monthIndex = date.getMonth();
    return {
      id: `${monthYear}-${String(monthIndex + 1).padStart(2, "0")}`,
      date,
      year: monthYear,
      monthIndex,
      days: new Date(monthYear, monthIndex + 1, 0, 12).getDate(),
      leadingDays: (date.getDay() + 6) % 7,
    };
  });
}
export function calendarWeekdays(locale: Locale) {
  const formatter = new Intl.DateTimeFormat(
    intlLocale(locale),
    { weekday: "short" },
  );
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(new Date(2024, 0, index + 1, 12)).replace(".", ""),
  );
}
export function formatCalendarMonth(value: Date, locale: Locale) {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    month: "long",
    year: "numeric",
  }).format(value);
}
export function formatCalendarDate(value: string, locale: Locale) {
  return new Intl.DateTimeFormat(intlLocale(locale), {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00`));
}
export function areaNameLines(value: string) {
  const name = value.trim();
  if (name.length <= 16) return [name];
  const words = name.split(/\s+/);
  if (words.length === 1) {
    const middle = Math.ceil(name.length / 2);
    return [name.slice(0, middle), name.slice(middle)];
  }
  let best = 1;
  let smallestDifference = Number.POSITIVE_INFINITY;
  for (let index = 1; index < words.length; index += 1) {
    const first = words.slice(0, index).join(" ");
    const second = words.slice(index).join(" ");
    const difference = Math.abs(first.length - second.length);
    if (difference < smallestDifference) {
      best = index;
      smallestDifference = difference;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}
export function statusLabel(status: AreaStatus, locale: Locale) {
  return tx(
    locale,
    status === "on-track"
      ? "onTrack"
      : status === "at-risk"
        ? "atRisk"
        : status === "ahead"
          ? "ahead"
          : "statusCompleted",
  );
}
export function syncLabel(state: SyncViewState, locale: Locale) {
  const labels = {
    es: {
      synced: "Sincronizado",
      syncing: "Sincronizando…",
      offline: "Sin conexión",
      pending: "Cambios pendientes",
      error: "Error · Reintentar",
    },
    en: {
      synced: "Synced",
      syncing: "Syncing…",
      offline: "Offline",
      pending: "Pending changes",
      error: "Error · Retry",
    },
  } as const;
  const label = labels[locale][state.status];
  return state.pending ? `${label} (${state.pending})` : label;
}
export function formatDate(value: string, locale: Locale) {
  void locale;
  return formatDisplayDate(value);
}
export function formatShortDate(value: string, locale: Locale) {
  void locale;
  return formatDisplayDate(value);
}
export function formatLongDate(value: Date, locale: Locale) {
  void locale;
  return formatDisplayDate(value);
}
export function number(value: number, locale: Locale) {
  return new Intl.NumberFormat(intlLocale(locale), {
    maximumFractionDigits: 2,
  }).format(value);
}
export function percent(value: number, locale: Locale) {
  return `${number(value, locale)}%`;
}
export function moneyFormatter(locale: Locale, currency: string) {
  return (minor: number) =>
    new Intl.NumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
    }).format(minor / 100);
}
export function codedMoneyFormatter(locale: Locale, currency: string) {
  return (minor: number) =>
    new Intl.NumberFormat(intlLocale(locale), {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).format(minor / 100);
}
export function usdFormatter(locale: Locale) {
  return (minor: number) =>
    `USD ${new Intl.NumberFormat(intlLocale(locale), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(minor / 100)}`;
}
export function monthName(month: number, locale: Locale) {
  const value = new Intl.DateTimeFormat(intlLocale(locale), {
    month: "short",
  }).format(new Date(2026, month - 1, 1));
  return value.replace(".", "").replace(/^./, (letter) => letter.toUpperCase());
}
export function classificationLabel(
  locale: Locale,
  classification?: FinancialClassification,
) {
  return tx(locale, classification ?? "variable");
}
export function localizedAreaName(name: string, locale: Locale) {
  const normalized = name.trim().toLocaleLowerCase("es");
  const translations: Record<string, { es: string; en: string }> = {
    estudios: { es: "Estudios", en: "Studies" },
    studies: { es: "Estudios", en: "Studies" },
    trabajo: { es: "Trabajo", en: "Work" },
    work: { es: "Trabajo", en: "Work" },
    salud: { es: "Salud", en: "Health" },
    health: { es: "Salud", en: "Health" },
    personal: { es: "Personal", en: "Personal" },
  };
  return translations[normalized]?.[locale] ?? name;
}
export function daysUntil(value: string) {
  return Math.max(
    0,
    Math.ceil(
      (new Date(`${value}T23:59:59`).getTime() - Date.now()) / 86400000,
    ),
  );
}

export function restReasonLabel(locale: Locale, reason: RestReason) {
  return tx(locale, `restReason_${reason}` as const);
}

/** Section name for screen readers, with the number of tasks due if any. */
export function navLabel(locale: Locale, label: CopyKey, badge = 0) {
  return badge
    ? `${tx(locale, label)}: ${txf(locale, "tasksDue", { count: String(badge) })}`
    : tx(locale, label);
}
