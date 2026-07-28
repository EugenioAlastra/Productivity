import { db } from "./db";
import type { CalendarEvent, Task } from "./domain";

const CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ||
  "192176804206-nfhsjujmd5i36qj34ados471kba9uscr.apps.googleusercontent.com";
export const GOOGLE_READ_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/tasks.readonly",
].join(" ");

let accessToken = "";
let connectedAccount = "";
let scriptPromise: Promise<void> | undefined;
interface TokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}
interface TokenClient {
  requestAccessToken(options?: { prompt?: string }): void;
}
interface GoogleIdentity {
  accounts: {
    oauth2: {
      initTokenClient(config: {
        client_id: string;
        scope: string;
        callback: (response: TokenResponse) => void;
        error_callback?: () => void;
      }): TokenClient;
      revoke(token: string, callback?: () => void): void;
    };
  };
}
declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

export function googleConnected() {
  return Boolean(accessToken);
}
export async function connectGoogle() {
  await loadGoogleIdentity();
  accessToken = await new Promise<string>((resolve, reject) => {
    const client = window.google?.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: GOOGLE_READ_SCOPES,
      callback: (response) =>
        response.access_token
          ? resolve(response.access_token)
          : reject(
              new Error(
                response.error_description ??
                  response.error ??
                  "Google did not authorize access.",
              ),
            ),
      error_callback: () =>
        reject(new Error("The Google window was closed or blocked.")),
    });
    if (!client)
      return reject(new Error("Google Identity Services is unavailable."));
    client.requestAccessToken({ prompt: "consent" });
  });
  const user = await googleFetch<{ email: string }>(
    "https://openidconnect.googleapis.com/v1/userinfo",
  );
  connectedAccount = user.email;
  return user.email;
}
export async function disconnectGoogle() {
  if (accessToken)
    await loadGoogleIdentity().then(
      () =>
        new Promise<void>((resolve) =>
          window.google?.accounts.oauth2.revoke(accessToken, resolve),
        ),
    );
  accessToken = "";
  connectedAccount = "";
}

export async function syncGoogle() {
  const [events, tasks] = await Promise.all([
    syncGoogleCalendar(),
    syncGoogleTasks(),
  ]);
  return { events, tasks, total: events + tasks };
}

export async function syncGoogleCalendar() {
  requireToken();
  const now = new Date();
  const past = new Date(now);
  past.setMonth(past.getMonth() - 3);
  const future = new Date(now);
  future.setMonth(future.getMonth() + 12);
  const query = new URLSearchParams({
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "2500",
    timeMin: past.toISOString(),
    timeMax: future.toISOString(),
    showDeleted: "true",
  });
  const result = await googleFetch<{ items?: GoogleEvent[] }>(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${query}`,
  );
  const activeIds = new Set<string>();
  let changed = 0;
  for (const remote of result.items ?? []) {
    if (!remote.id) continue;
    const local =
      (await db.calendarEvents
        .where("[remoteAccount+googleEventId]")
        .equals([connectedAccount, remote.id])
        .first()) ??
      (await db.calendarEvents
        .where("googleEventId")
        .equals(remote.id)
        .first());
    if (remote.status === "cancelled") {
      if (local) {
        await db.calendarEvents.delete(local.id);
        changed++;
      }
      continue;
    }
    if (!remote.start?.dateTime && !remote.start?.date) continue;
    activeIds.add(remote.id);
    const remoteUpdated = remote.updated ?? new Date().toISOString();
    if (local?.updatedAt === remoteUpdated) continue;
    await db.calendarEvents.put(toLocalEvent(remote, connectedAccount, local));
    changed++;
  }
  const localRemote = await db.calendarEvents
    .filter(
      (event) =>
        event.source === "google" && event.remoteAccount === connectedAccount,
    )
    .toArray();
  for (const event of localRemote)
    if (event.googleEventId && !activeIds.has(event.googleEventId)) {
      await db.calendarEvents.delete(event.id);
      changed++;
    }
  return changed;
}

export async function syncGoogleTasks() {
  requireToken();
  const lists = await googleFetch<{ items?: GoogleTaskList[] }>(
    "https://tasks.googleapis.com/tasks/v1/users/@me/lists?maxResults=100",
  );
  const active = new Set<string>();
  let changed = 0;
  for (const list of lists.items ?? []) {
    if (!list.id) continue;
    const result = await googleFetch<{ items?: GoogleTask[] }>(
      `https://tasks.googleapis.com/tasks/v1/lists/${encodeURIComponent(list.id)}/tasks?showCompleted=true&showHidden=true&showDeleted=true&maxResults=100`,
    );
    for (const remote of result.items ?? []) {
      if (!remote.id) continue;
      const key = `${list.id}:${remote.id}`;
      active.add(key);
      const local = await db.tasks
        .where("[remoteAccount+remoteId]")
        .equals([connectedAccount, remote.id])
        .filter((task) => task.remoteListId === list.id)
        .first();
      if (remote.deleted) {
        if (local) {
          await db.tasks.delete(local.id);
          changed++;
        }
        continue;
      }
      if (local?.remoteUpdatedAt === remote.updated) continue;
      await db.tasks.put(toLocalTask(remote, list, connectedAccount, local));
      changed++;
    }
  }
  const localRemote = await db.tasks
    .filter(
      (task) =>
        task.source === "google" && task.remoteAccount === connectedAccount,
    )
    .toArray();
  for (const task of localRemote)
    if (!active.has(`${task.remoteListId}:${task.remoteId}`)) {
      await db.tasks.delete(task.id);
      changed++;
    }
  return changed;
}

export function toLocalEvent(
  remote: GoogleEvent,
  account: string,
  existing?: CalendarEvent,
): CalendarEvent {
  const updated = remote.updated ?? new Date().toISOString();
  return {
    id: existing?.id ?? `google-${account}-${remote.id}`,
    googleEventId: remote.id,
    source: "google",
    remoteAccount: account,
    remoteUrl: remote.htmlLink,
    remoteColorId: remote.colorId,
    title: remote.summary || "Google Calendar event",
    startsAt: remote.start?.dateTime ?? `${remote.start?.date}T00:00:00`,
    endsAt:
      remote.end?.dateTime ??
      `${remote.end?.date ?? remote.start?.date}T23:59:00`,
    allDay: Boolean(remote.start?.date),
    recurrence: remote.recurrence?.[0],
    location: remote.location,
    description: remote.description,
    color: existing?.color ?? "#5b9cf6",
    notificationMinutes: remote.reminders?.overrides?.[0]?.minutes,
    timezone:
      remote.start?.timeZone ??
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    createdAt: existing?.createdAt ?? remote.created ?? updated,
    updatedAt: updated,
  };
}

export function toLocalTask(
  remote: GoogleTask,
  list: GoogleTaskList,
  account: string,
  existing?: Task,
): Task {
  return {
    id: existing?.id ?? `google-task-${account}-${list.id}-${remote.id}`,
    title: remote.title || "Google task",
    description: remote.notes,
    scheduledDate: remote.due?.slice(0, 10),
    dueDate: remote.due?.slice(0, 10),
    completed: remote.status === "completed",
    completedAt: remote.completed,
    createdAt:
      existing?.createdAt ?? remote.updated ?? new Date().toISOString(),
    source: "google",
    remoteId: remote.id,
    remoteAccount: account,
    remoteListId: list.id,
    remoteListName: list.title,
    remoteUpdatedAt: remote.updated,
    remoteUrl: remote.webViewLink ?? "https://tasks.google.com/",
  };
}

async function googleFetch<T>(url: string, init?: RequestInit): Promise<T> {
  requireToken();
  const response = await fetch(url, {
    ...init,
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}`, ...init?.headers },
  });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) accessToken = "";
    throw new Error(`Google responded ${response.status}.`);
  }
  return response.json() as Promise<T>;
}
function requireToken() {
  if (!accessToken) throw new Error("Connect Google to sync.");
}
function loadGoogleIdentity() {
  if (window.google) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Google Identity Services could not be loaded."));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export interface GoogleEvent {
  id?: string;
  summary?: string;
  status?: string;
  created?: string;
  updated?: string;
  htmlLink?: string;
  colorId?: string;
  description?: string;
  location?: string;
  recurrence?: string[];
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  reminders?: { overrides?: { minutes?: number }[] };
}
export interface GoogleTaskList {
  id?: string;
  title?: string;
}
export interface GoogleTask {
  id?: string;
  title?: string;
  notes?: string;
  due?: string;
  status?: string;
  completed?: string;
  updated?: string;
  deleted?: boolean;
  webViewLink?: string;
}
