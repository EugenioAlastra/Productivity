import { db } from './db';
import type { CalendarEvent } from './domain';

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ||
  '192176804206-nfhsjujmd5i36qj34ados471kba9uscr.apps.googleusercontent.com';
const SCOPES = [
  'openid', 'email', 'profile',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly'
].join(' ');

let accessToken = '';
let scriptPromise: Promise<void> | undefined;
interface TokenResponse { access_token?: string; error?: string; error_description?: string }
interface TokenClient { requestAccessToken(options?: { prompt?: string }): void }
interface GoogleIdentity {
  accounts: { oauth2: {
    initTokenClient(config: { client_id: string; scope: string; callback: (response: TokenResponse) => void; error_callback?: () => void }): TokenClient;
    revoke(token: string, callback?: () => void): void;
  } }
}
declare global { interface Window { google?: GoogleIdentity } }

export function googleConnected() { return Boolean(accessToken); }

export async function connectGoogle() {
  await loadGoogleIdentity();
  accessToken = await new Promise<string>((resolve, reject) => {
    const client = window.google?.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: SCOPES,
      callback: response => response.access_token ? resolve(response.access_token) : reject(new Error(response.error_description ?? response.error ?? 'Google no autorizó el acceso.')),
      error_callback: () => reject(new Error('La ventana de Google se cerró o fue bloqueada.'))
    });
    if (!client) return reject(new Error('Google Identity Services no está disponible.'));
    client.requestAccessToken({ prompt: 'consent' });
  });
  const user = await googleFetch<{ email: string }>('https://openidconnect.googleapis.com/v1/userinfo');
  return user.email;
}

export async function disconnectGoogle() {
  if (accessToken) await loadGoogleIdentity().then(() => new Promise<void>(resolve => window.google?.accounts.oauth2.revoke(accessToken, resolve)));
  accessToken = '';
}

export async function syncGoogleCalendar() {
  requireToken();
  const now = new Date(); const past = new Date(now); past.setMonth(past.getMonth() - 3);
  const future = new Date(now); future.setMonth(future.getMonth() + 12);
  const query = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', maxResults: '2500', timeMin: past.toISOString(), timeMax: future.toISOString(), showDeleted: 'true' });
  const result = await googleFetch<{ items?: GoogleEvent[] }>(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${query}`);
  let changed = 0;
  for (const remote of result.items ?? []) {
    const byRemoteId = remote.id ? await db.calendarEvents.where('googleEventId').equals(remote.id).first() : undefined;
    const byProductivityId = remote.extendedProperties?.private?.productivityId ? await db.calendarEvents.get(remote.extendedProperties.private.productivityId) : undefined;
    const remoteDraft = googleEventFingerprint(remote);
    const byFingerprint = !byRemoteId && !byProductivityId && remoteDraft
      ? (await db.calendarEvents.filter(event => !event.googleEventId && eventFingerprint(event) === remoteDraft).toArray())[0]
      : undefined;
    const local = byRemoteId ?? byProductivityId ?? byFingerprint;
    if (remote.status === 'cancelled') {
      if (local) { await db.calendarEvents.delete(local.id); changed++; }
      continue;
    }
    if (!remote.id || (!remote.start?.dateTime && !remote.start?.date)) continue;
    const remoteUpdated = remote.updated ?? new Date().toISOString();
    if (local && chooseSyncWinner(local.updatedAt, remoteUpdated) === 'local') {
      await updateGoogleEvent(local);
      continue;
    }
    const startsAt = remote.start.dateTime ?? `${remote.start.date}T00:00:00`;
    const endsAt = remote.end?.dateTime ?? `${remote.end?.date ?? remote.start.date}T23:59:00`;
    await db.calendarEvents.put({
      id: local?.id ?? `google-${remote.id}`, googleEventId: remote.id,
      title: remote.summary || 'Evento de Google Calendar', startsAt, endsAt,
      allDay: Boolean(remote.start.date), recurrence: remote.recurrence?.[0],
      location: remote.location, description: remote.description,
      color: local?.color ?? '#5b9cf6', notificationMinutes: remote.reminders?.overrides?.[0]?.minutes,
      timezone: remote.start.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
      createdAt: local?.createdAt ?? remote.created ?? remoteUpdated, updatedAt: remoteUpdated
    });
    changed++;
  }
  const unsynced = await db.calendarEvents.filter(event => !event.googleEventId).toArray();
  for (const event of unsynced) { await createGoogleEvent(event); changed++; }
  return changed;
}

export async function createGoogleEvent(event: CalendarEvent) {
  if (!accessToken) return;
  const remote = await googleFetch<GoogleEvent>('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST', body: JSON.stringify(toGoogleEvent(event))
  });
  if (remote.id) await db.calendarEvents.update(event.id, { googleEventId: remote.id, updatedAt: remote.updated ?? event.updatedAt });
}

export async function updateGoogleEvent(event: CalendarEvent) {
  if (!accessToken || !event.googleEventId) return;
  const remote = await googleFetch<GoogleEvent>(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(event.googleEventId)}`, {
    method: 'PATCH', body: JSON.stringify(toGoogleEvent(event))
  });
  await db.calendarEvents.update(event.id, { updatedAt: remote.updated ?? event.updatedAt });
}

export async function deleteGoogleEvent(event: CalendarEvent) {
  if (!accessToken || !event.googleEventId) return;
  await googleFetch<void>(`https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(event.googleEventId)}`, { method: 'DELETE' }, true);
}

function toGoogleEvent(event: CalendarEvent) {
  const start = event.allDay ? { date: event.startsAt.slice(0, 10) } : { dateTime: new Date(event.startsAt).toISOString(), timeZone: event.timezone };
  const end = event.allDay ? { date: event.endsAt.slice(0, 10) } : { dateTime: new Date(event.endsAt).toISOString(), timeZone: event.timezone };
  return {
    summary: event.title, description: event.description, location: event.location, start, end,
    recurrence: event.recurrence ? [event.recurrence.startsWith('RRULE:') ? event.recurrence : event.recurrence === 'daily' ? 'RRULE:FREQ=DAILY' : event.recurrence === 'weekly' ? 'RRULE:FREQ=WEEKLY' : 'RRULE:FREQ=MONTHLY'] : undefined,
    reminders: event.notificationMinutes === undefined ? { useDefault: true } : { useDefault: false, overrides: [{ method: 'popup', minutes: event.notificationMinutes }] },
    extendedProperties: { private: { productivityId: event.id } }
  };
}

export function chooseSyncWinner(localUpdatedAt: string, remoteUpdatedAt: string) {
  return new Date(localUpdatedAt).getTime() > new Date(remoteUpdatedAt).getTime() ? 'local' : 'remote';
}

export function eventFingerprint(event: Pick<CalendarEvent, 'title' | 'startsAt' | 'endsAt' | 'allDay'>) {
  return `${event.title.trim().toLocaleLowerCase()}|${normalizeDateTime(event.startsAt)}|${normalizeDateTime(event.endsAt)}|${event.allDay}`;
}

function googleEventFingerprint(event: GoogleEvent) {
  if (!event.start?.dateTime && !event.start?.date) return '';
  return eventFingerprint({
    title: event.summary || 'Evento de Google Calendar',
    startsAt: event.start.dateTime ?? `${event.start.date}T00:00:00`,
    endsAt: event.end?.dateTime ?? `${event.end?.date ?? event.start.date}T23:59:00`,
    allDay: Boolean(event.start.date)
  });
}

function normalizeDateTime(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value.slice(0, 16) : parsed.toISOString();
}

async function googleFetch<T>(url: string, init?: RequestInit, allowEmpty = false): Promise<T> {
  requireToken();
  const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json', ...init?.headers } });
  if (!response.ok) { if (response.status === 401) accessToken = ''; throw new Error(`Google Calendar respondió ${response.status}.`); }
  if (allowEmpty || response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
function requireToken() { if (!accessToken) throw new Error('Conectá Google Calendar para sincronizar.'); }
function loadGoogleIdentity() {
  if (window.google) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client'; script.async = true; script.defer = true;
    script.onload = () => resolve(); script.onerror = () => reject(new Error('No pudimos cargar Google Identity Services.'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

interface GoogleEvent {
  id?: string; summary?: string; status?: string; created?: string; updated?: string;
  description?: string; location?: string; recurrence?: string[];
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  reminders?: { overrides?: { minutes?: number }[] };
  extendedProperties?: { private?: { productivityId?: string } };
}
