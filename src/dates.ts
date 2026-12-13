const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;
const DISPLAY_DATE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export function formatDisplayDate(value: string | Date): string {
  if (value instanceof Date) {
    return `${pad(value.getDate())}/${pad(value.getMonth() + 1)}/${value.getFullYear()}`;
  }
  const dateOnly = value.match(DATE_ONLY);
  if (dateOnly) return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : formatDisplayDate(parsed);
}

export function formatDisplayTime(value: string | Date): string {
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime())
    ? ""
    : `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

export function parseDisplayDate(value: string): string | undefined {
  const match = value.trim().match(DISPLAY_DATE);
  if (!match) return undefined;
  const [, day, month, year] = match;
  const normalized = `${year}-${month}-${day}`;
  const candidate = new Date(`${normalized}T12:00:00`);
  return candidate.getFullYear() === Number(year) &&
    candidate.getMonth() + 1 === Number(month) &&
    candidate.getDate() === Number(day)
    ? normalized
    : undefined;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}
