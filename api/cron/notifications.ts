import { createHash } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import type { VercelRequest, VercelResponse } from "../_http";
import { reminderMessage, type StoredGoal } from "../_reminders";
import {
  dueReminders,
  habitReminderMessage,
  isDue,
  localClock,
  morningSummaryMessage,
  pendingHabits,
  profileLocale,
  resolvePrefs,
  type StoredHabit,
  type StoredHabitLog,
  type StoredProfile,
  type StoredRestPeriod,
} from "../_notifications";

const PAGE_SIZE = 1000;

interface Subscription {
  id: string;
  owner_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  locale: string | null;
  timezone: string | null;
}

interface StoredRecord<T> {
  owner_id: string;
  id: string;
  payload: T | null;
  updated_at?: string;
}

/** Vercel cron sends CRON_SECRET; the Supabase pg_cron job sends a token whose hash is stored in the database. */
async function authorized(request: VercelRequest, supabase: SupabaseClient) {
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && request.headers.authorization === `Bearer ${cronSecret}`) return true;
  const header = request.headers["x-dispatch-token"];
  const token = Array.isArray(header) ? header[0] : header;
  if (!token || token.length < 32) return false;
  const hash = createHash("sha256").update(token).digest("hex");
  const { data } = await supabase
    .from("notification_dispatch_tokens")
    .select("token_hash")
    .eq("token_hash", hash)
    .maybeSingle();
  return Boolean(data);
}

async function loadRecords<T>(
  supabase: SupabaseClient,
  entityType: string,
  owners: string[],
  dates?: string[],
) {
  const byOwner = new Map<string, StoredRecord<T>[]>();
  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = supabase
      .from("productivity_records")
      .select("owner_id,id,payload,updated_at")
      .eq("entity_type", entityType)
      .is("deleted_at", null)
      .in("owner_id", owners);
    if (dates) query = query.in("payload->>date", dates);
    const { data, error } = await query
      .order("owner_id", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) throw error;
    for (const record of (data ?? []) as StoredRecord<T>[]) {
      const list = byOwner.get(record.owner_id) ?? [];
      list.push(record);
      byOwner.set(record.owner_id, list);
    }
    if (!data || data.length < PAGE_SIZE) break;
  }
  return byOwner;
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  const url = process.env.VITE_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const publicKey = process.env.VITE_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!url || !secret || !publicKey || !privateKey || !subject)
    return response.status(503).json({ error: "push-not-configured" });
  const supabase = createClient(url, secret, { auth: { persistSession: false } });
  if (!(await authorized(request, supabase)))
    return response.status(401).json({ error: "unauthorized" });
  webpush.setVapidDetails(subject, publicKey, privateKey);

  const { data: subscriptionRows, error: subscriptionError } = await supabase
    .from("push_subscriptions")
    .select("id,owner_id,endpoint,p256dh,auth,locale,timezone")
    .eq("enabled", true);
  if (subscriptionError) return response.status(500).json({ error: subscriptionError.message });
  const subscriptions = (subscriptionRows ?? []) as Subscription[];
  const owners = [...new Set(subscriptions.map((subscription) => subscription.owner_id))];
  if (!owners.length) return response.status(200).json({ sent: 0, failed: 0 });

  const clocks = new Map(
    subscriptions.map((subscription) => [
      subscription.id,
      localClock(subscription.timezone || "America/Argentina/Buenos_Aires"),
    ]),
  );
  const dates = [...new Set([...clocks.values()].map((clock) => clock.date))];

  let profiles, goals, habits, logs, restPeriods, areas;
  try {
    [profiles, goals, habits, logs, restPeriods, areas] = await Promise.all([
      loadRecords<StoredProfile>(supabase, "profiles", owners),
      loadRecords<StoredGoal>(supabase, "projects", owners),
      loadRecords<StoredHabit>(supabase, "habits", owners),
      loadRecords<StoredHabitLog>(supabase, "habitLogs", owners, dates),
      loadRecords<StoredRestPeriod>(supabase, "restPeriods", owners),
      loadRecords<{ id?: unknown; archived?: unknown }>(supabase, "areas", owners),
    ]);
  } catch (error) {
    return response
      .status(500)
      .json({ error: error instanceof Error ? error.message : "load-failed" });
  }

  let sent = 0;
  let failed = 0;
  for (const subscription of subscriptions) {
    const clock = clocks.get(subscription.id)!;
    const profile = (profiles.get(subscription.owner_id) ?? [])
      .sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at)))[0]?.payload;
    const prefs = resolvePrefs(profile);
    const locale = profileLocale(profile, subscription.locale);
    const ownerGoals = goals.get(subscription.owner_id) ?? [];
    const activeAreas = new Set(
      (areas.get(subscription.owner_id) ?? [])
        .filter((area) => !area.payload?.archived)
        .map((area) => String(area.payload?.id ?? area.id)),
    );
    const pending = () =>
      pendingHabits(
        (habits.get(subscription.owner_id) ?? []).flatMap((record) => (record.payload ? [record.payload] : [])),
        (logs.get(subscription.owner_id) ?? []).flatMap((record) => (record.payload ? [record.payload] : [])),
        (restPeriods.get(subscription.owner_id) ?? []).flatMap((record) => (record.payload ? [record.payload] : [])),
        clock,
        activeAreas,
      );

    const outgoing: { reserve: () => Promise<(() => PromiseLike<unknown>) | undefined>; message: { title: string; body: string }; tag: string }[] = [];
    if (prefs.goalReminders && isDue(clock, prefs.goalReminderTime, profile))
      for (const reminder of dueReminders(ownerGoals, clock.date))
        outgoing.push({
          message: reminderMessage(locale, reminder),
          tag: `goal-${reminder.goalId}-${reminder.endDate}-${reminder.daysRemaining}`,
          reserve: async () => {
            const { data } = await supabase
              .from("goal_reminder_deliveries")
              .insert({
                owner_id: subscription.owner_id,
                subscription_id: subscription.id,
                goal_id: reminder.goalId,
                end_date: reminder.endDate,
                days_remaining: reminder.daysRemaining,
              })
              .select("id")
              .maybeSingle();
            return data
              ? () => supabase.from("goal_reminder_deliveries").delete().eq("id", data.id)
              : undefined;
          },
        });
    const reserveDaily = (kind: string) => async () => {
      const { data } = await supabase
        .from("notification_deliveries")
        .insert({
          owner_id: subscription.owner_id,
          subscription_id: subscription.id,
          kind,
          local_date: clock.date,
        })
        .select("id")
        .maybeSingle();
      return data
        ? () => supabase.from("notification_deliveries").delete().eq("id", data.id)
        : undefined;
    };
    if (prefs.habitReminder && isDue(clock, prefs.habitReminderTime, profile)) {
      const names = pending();
      if (names.length)
        outgoing.push({
          message: habitReminderMessage(locale, names),
          tag: `habits-${clock.date}`,
          reserve: reserveDaily("habits"),
        });
    }
    if (prefs.morningSummary && isDue(clock, prefs.morningSummaryTime, profile))
      outgoing.push({
        message: morningSummaryMessage(locale, pending().length, ownerGoals, clock.date),
        tag: `morning-${clock.date}`,
        reserve: reserveDaily("morning"),
      });

    for (const item of outgoing) {
      // The unique delivery row makes every run idempotent.
      const release = await item.reserve();
      if (!release) continue;
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify({ ...item.message, tag: item.tag, url: "/" }),
        );
        await supabase
          .from("push_subscriptions")
          .update({ last_success_at: new Date().toISOString() })
          .eq("id", subscription.id);
        sent += 1;
      } catch (error) {
        await release();
        failed += 1;
        const statusCode =
          typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
          break;
        }
        await supabase
          .from("push_subscriptions")
          .update({ last_failure_at: new Date().toISOString() })
          .eq("id", subscription.id);
      }
    }
  }
  return response.status(200).json({ sent, failed });
}
