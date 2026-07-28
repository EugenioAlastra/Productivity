import { createWorker } from 'tesseract.js';
import type { CalendarEvent } from './domain';

export type EventDraft = Omit<CalendarEvent, 'id' | 'createdAt' | 'updatedAt'>;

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
      const content = await (await pdf.getPage(pageNumber)).getTextContent();
      pages.push(content.items.map(item => 'str' in item ? item.str : '').join(' '));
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
  const normalized = text.replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
  const fragments = normalized.split(/(?=(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b)/gi);
  const drafts: EventDraft[] = [];
  for (const fragment of fragments) {
    const dayMatch = fragment.match(/\b(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i);
    const timeMatch = fragment.match(/\b([01]?\d|2[0-3])(?::([0-5]\d))?\s*(?:-|a|hasta)\s*([01]?\d|2[0-3])(?::([0-5]\d))?\b/i);
    if (!dayMatch || !timeMatch) continue;
    const day = weekdays[dayMatch[1].toLowerCase()];
    const firstDate = nextWeekday(new Date(`${defaults.startsOn}T12:00:00`), day);
    if (firstDate > new Date(`${defaults.endsOn}T23:59:59`)) continue;
    const title = fragment
      .replace(dayMatch[0], '').replace(timeMatch[0], '')
      .replace(/^[\s:;,.-]+|[\s:;,.-]+$/g, '').slice(0, 100) || 'Evento importado';
    const startsAt = withTime(firstDate, Number(timeMatch[1]), Number(timeMatch[2] || 0));
    const endsAt = withTime(firstDate, Number(timeMatch[3]), Number(timeMatch[4] || 0));
    drafts.push({
      title, startsAt, endsAt, allDay: false, recurrence: `RRULE:FREQ=WEEKLY;UNTIL=${defaults.endsOn.replaceAll('-', '')}T235959Z`,
      color: '#c7a75a', notificationMinutes: 10, timezone: defaults.timezone,
      description: 'Interpretado localmente. Revisado y confirmado por el usuario.'
    });
  }
  return deduplicate(drafts);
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
  date.setHours(hour, minute, 0, 0);
  if (!/\bhoy\b|\bmañana\b/i.test(raw) && date < now) date.setDate(date.getDate() + 1);
  const end = new Date(date); end.setHours(end.getHours() + 1);
  let title = raw
    .replace(/\b(?:a\s+las?|a\s+la)\s+\d{1,2}(?::[0-5]\d)?(?:\s+de la (?:mañana|tarde|noche))?/gi, '')
    .replace(/\bde la (?:mañana|tarde|noche)\b/gi, '')
    .replace(/\b(?:hoy|mañana)\b/gi, '')
    .replace(/^(?:tengo|agend[aá]|cre[aá]|pon[eé])(?:me)?\s+(?:una|un)?\s*/i, '')
    .replace(/\s+/g, ' ').trim();
  title = title.replace(/^reunión\s+/i, 'Reunión ').replace(/^reunion\s+/i, 'Reunión ');
  title = title ? title[0].toUpperCase() + title.slice(1) : 'Evento';
  return {
    title, startsAt: localInput(date), endsAt: localInput(end), allDay: false,
    color: '#c7a75a', notificationMinutes: 10,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    description: `Creado desde voz. Transcripción: ${raw}`
  };
}

function nextWeekday(start: Date, weekday: number) {
  const date = new Date(start); const difference = (weekday - date.getDay() + 7) % 7;
  date.setDate(date.getDate() + difference); return date;
}
function withTime(date: Date, hour: number, minute: number) { const value = new Date(date); value.setHours(hour, minute, 0, 0); return localInput(value); }
function localInput(date: Date) { const offset = date.getTimezoneOffset() * 60000; return new Date(date.getTime() - offset).toISOString().slice(0, 16); }
function deduplicate(events: EventDraft[]) { return events.filter((event, index) => events.findIndex(candidate => candidate.title === event.title && candidate.startsAt === event.startsAt) === index); }
