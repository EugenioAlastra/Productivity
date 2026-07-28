import { createWorker } from 'tesseract.js';
import type { CalendarEvent } from './domain';

export type EventDraft = Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>;

const weekdayPattern = 'lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo';
const weekdays: Record<string, number> = {
  domingo: 0, lunes: 1, martes: 2, miércoles: 3, miercoles: 3,
  jueves: 4, viernes: 5, sábado: 6, sabado: 6
};

export async function extractFileText(file: File) {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const [{ GlobalWorkerOptions, getDocument }, worker] = await Promise.all([
      import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')
    ]);
    GlobalWorkerOptions.workerSrc = worker.default;
    const pdf = await getDocument({ data: await file.arrayBuffer() }).promise;
    const pages: string[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const rows = new Map<number, { x: number; text: string }[]>();
      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const y = Math.round(item.transform[5] / 3) * 3;
        const row = rows.get(y) ?? [];
        row.push({ x: item.transform[4], text: item.str });
        rows.set(y, row);
      }
      pages.push([...rows.entries()].sort((a, b) => b[0] - a[0]).map(([, row]) => row.sort((a, b) => a.x - b.x).map(item => item.text).join('\t')).join('\n'));
    }
    return pages.join('\n');
  }
  if (file.type.startsWith('image/')) {
    const worker = await createWorker('spa');
    try { return (await worker.recognize(file)).data.text; }
    finally { await worker.terminate(); }
  }
  return file.text();
}

export function parseScheduleText(text: string, defaults: { startsOn: string; endsOn: string; timezone: string }): EventDraft[] {
  const normalized = text.replace(/[–—]/g, '-').replace(/\r/g, '');
  const drafts = [
    ...(normalized.includes('\t') ? [] : parseDayRows(normalized, defaults)),
    ...parseGrid(normalized, defaults)
  ];
  return deduplicate(drafts);
}

function parseDayRows(text: string, defaults: { startsOn: string; endsOn: string; timezone: string }) {
  const compact = text.replace(/[ \t]+/g, ' ');
  const fragments = compact.split(new RegExp(`(?=(?:${weekdayPattern})\\b)`, 'gi'));
  return fragments.flatMap(fragment => {
    const dayMatch = fragment.match(new RegExp(`\\b(${weekdayPattern})\\b`, 'i'));
    const timeMatch = findRange(fragment);
    return dayMatch && timeMatch ? [draftFrom(dayMatch[1], timeMatch, cleanTitle(fragment, dayMatch[0], timeMatch[0]), defaults)] : [];
  }).filter((draft): draft is EventDraft => Boolean(draft));
}

function parseGrid(text: string, defaults: { startsOn: string; endsOn: string; timezone: string }) {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  const headerIndex = lines.findIndex(line => new RegExp(`\\b(${weekdayPattern})\\b`, 'gi').test(line) && (line.match(new RegExp(`\\b(${weekdayPattern})\\b`, 'gi'))?.length ?? 0) > 1);
  if (headerIndex < 0) return [];
  const headers = lines[headerIndex].split(/\t+|\s{2,}/).filter(cell => new RegExp(`^(${weekdayPattern})$`, 'i').test(cell.trim()));
  if (headers.length < 2) return [];
  const drafts: EventDraft[] = [];
  for (const line of lines.slice(headerIndex + 1)) {
    const cells = line.split(/\t+|\s{2,}/).map(cell => cell.trim()).filter(Boolean);
    const range = cells.map(findRange).find(Boolean);
    if (!range) continue;
    const rangeIndex = cells.findIndex(cell => Boolean(findRange(cell)));
    const activities = cells.slice(rangeIndex + 1);
    headers.forEach((day, index) => {
      const title = activities[index];
      if (!title || /^[-–—x]$/i.test(title)) return;
      const draft = draftFrom(day, range, title, defaults);
      if (draft) drafts.push(draft);
    });
  }
  return drafts;
}

export function eventsFromSpeech(transcript: string, now = new Date()): EventDraft[] {
  const segments = transcript
    .split(/\s*(?:;|,\s*(?=(?:y\s+)?(?:hoy|mañana|el\s+\w+|tengo|reuni[oó]n))|\by\s+(?=(?:hoy|mañana|el\s+\w+|tengo|reuni[oó]n)))/i)
    .map(segment => segment.trim()).filter(Boolean);
  return deduplicate(segments.map(segment => eventFromSpeech(segment, now)).filter((event): event is EventDraft => Boolean(event)));
}

export function eventFromSpeech(transcript: string, now = new Date()): EventDraft | undefined {
  const raw = transcript.trim();
  const hourMatch = raw.match(/\b(?:a\s+las?|a\s+la)\s+(\d{1,2})(?::([0-5]\d))?\b/i);
  if (!hourMatch) return undefined;
  let hour = Number(hourMatch[1]); const minute = Number(hourMatch[2] || 0);
  if (/de la tarde|de la noche|pm\b/i.test(raw) && hour < 12) hour += 12;
  if (/de la mañana|am\b/i.test(raw) && hour === 12) hour = 0;
  const date = new Date(now);
  if (/\bmañana\b/i.test(raw)) date.setDate(date.getDate() + 1);
  const spokenDay = raw.match(new RegExp(`\\bel\\s+(${weekdayPattern})\\b`, 'i'));
  if (spokenDay) {
    const target = weekdays[spokenDay[1].toLowerCase()];
    date.setDate(date.getDate() + (target - date.getDay() + 7) % 7);
  }
  date.setHours(hour, minute, 0, 0);
  if (!/\bhoy\b|\bmañana\b|\bel\s+/i.test(raw) && date < now) date.setDate(date.getDate() + 1);
  const end = new Date(date); end.setHours(end.getHours() + 1);
  let title = raw
    .replace(/\b(?:a\s+las?|a\s+la)\s+\d{1,2}(?::[0-5]\d)?(?:\s+de la (?:mañana|tarde|noche))?/gi, '')
    .replace(/\bde la (?:mañana|tarde|noche)\b/gi, '')
    .replace(new RegExp(`\\b(?:hoy|mañana|el\\s+(?:${weekdayPattern}))\\b`, 'gi'), '')
    .replace(/^(?:y\s+)?(?:tengo|agend[aá]|cre[aá]|pon[eé])(?:me)?\s+(?:una|un)?\s*/i, '')
    .replace(/\s+/g, ' ').trim();
  title = title.replace(/^reuni[oó]n\s+/i, 'Reunión ');
  title = title ? title[0].toUpperCase() + title.slice(1) : 'Evento';
  return {
    title, startsAt: localInput(date), endsAt: localInput(end), allDay: false,
    color: '#c7a75a', notificationMinutes: 10,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    description: `Creado desde voz. Transcripción: ${raw}`
  };
}

function findRange(text: string) {
  return text.match(/\b([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\s*(?:-|a|hasta)\s*([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\b/i);
}
function cleanTitle(fragment: string, day: string, range: string) {
  return fragment.replace(day, '').replace(range, '').replace(/^[\s:;,|.-]+|[\s:;,|.-]+$/g, '').slice(0, 100) || 'Evento importado';
}
function draftFrom(dayName: string, range: RegExpMatchArray, title: string, defaults: { startsOn: string; endsOn: string; timezone: string }): EventDraft | undefined {
  const day = weekdays[dayName.toLowerCase()];
  const firstDate = nextWeekday(new Date(`${defaults.startsOn}T12:00:00`), day);
  if (firstDate > new Date(`${defaults.endsOn}T23:59:59`)) return;
  return {
    title: title.slice(0, 100), startsAt: withTime(firstDate, Number(range[1]), Number(range[2] || 0)),
    endsAt: withTime(firstDate, Number(range[3]), Number(range[4] || 0)), allDay: false,
    recurrence: `RRULE:FREQ=WEEKLY;UNTIL=${defaults.endsOn.replaceAll('-', '')}T235959Z`,
    color: '#c7a75a', notificationMinutes: 10, timezone: defaults.timezone,
    description: 'Interpretado localmente. Revisado y confirmado por el usuario.'
  };
}
function nextWeekday(start: Date, weekday: number) { const date = new Date(start); date.setDate(date.getDate() + (weekday - date.getDay() + 7) % 7); return date; }
function withTime(date: Date, hour: number, minute: number) { const value = new Date(date); value.setHours(hour, minute, 0, 0); return localInput(value); }
function localInput(date: Date) { const offset = date.getTimezoneOffset() * 60000; return new Date(date.getTime() - offset).toISOString().slice(0, 16); }
function deduplicate(events: EventDraft[]) { return events.filter((event, index) => events.findIndex(candidate => candidate.title.toLocaleLowerCase() === event.title.toLocaleLowerCase() && candidate.startsAt === event.startsAt && candidate.endsAt === event.endsAt) === index); }
