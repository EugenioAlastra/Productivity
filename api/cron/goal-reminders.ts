import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import type { VercelRequest, VercelResponse } from "../_http";
import {
  dueReminders,
  localDateIn,
  reminderMessage,
  type StoredGoal,
} from "../_reminders";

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

interface GoalRecord {
  owner_id: string;
  id: string;
  payload: StoredGoal | null;
}

export default async function handler(request: VercelRequest, response: VercelResponse) {
  if (!process.env.CRON_SECRET || request.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`)
    return response.status(401).json({ error: "unauthorized" });

  const url = process.env.VITE_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const publicKey = process.env.VITE_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!url || !secret || !publicKey || !privateKey || !subject)
    return response.status(503).json({ error: "push-not-configured" });

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const supabase = createClient(url, secret, { auth: { persistSession: false } });

  const { data: subscriptionRows, error: subscriptionError } = await supabase
    .from("push_subscriptions")
    .select("id,owner_id,endpoint,p256dh,auth,locale,timezone")
    .eq("enabled", true);
  if (subscriptionError) return response.status(500).json({ error: subscriptionError.message });
  const subscriptions = (subscriptionRows ?? []) as Subscription[];
  const owners = [...new Set(subscriptions.map((subscription) => subscription.owner_id))];
  if (!owners.length) return response.status(200).json({ sent: 0, failed: 0 });

  // Only goals of people with an active subscription, read page by page so
  // the server row cap never hides goals.
  const goalsByOwner = new Map<string, GoalRecord[]>();
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("productivity_records")
      .select("owner_id,id,payload")
      .eq("entity_type", "projects")
      .is("deleted_at", null)
      .in("owner_id", owners)
      .order("owner_id", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) return response.status(500).json({ error: error.message });
    for (const record of (data ?? []) as GoalRecord[]) {
      const list = goalsByOwner.get(record.owner_id) ?? [];
      list.push(record);
      goalsByOwner.set(record.owner_id, list);
    }
    if (!data || data.length < PAGE_SIZE) break;
  }

  let sent = 0;
  let failed = 0;
  for (const subscription of subscriptions) {
    const today = localDateIn(subscription.timezone);
    for (const reminder of dueReminders(goalsByOwner.get(subscription.owner_id) ?? [], today)) {
      const delivery = {
        owner_id: subscription.owner_id,
        subscription_id: subscription.id,
        goal_id: reminder.goalId,
        end_date: reminder.endDate,
        days_remaining: reminder.daysRemaining,
      };
      // The unique delivery row makes the cron idempotent if it runs twice.
      const { data: reserved } = await supabase
        .from("goal_reminder_deliveries")
        .insert(delivery)
        .select("id")
        .maybeSingle();
      if (!reserved) continue;
      const message = reminderMessage(subscription.locale, reminder);
      try {
        await webpush.sendNotification({
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        }, JSON.stringify({
          ...message,
          tag: `goal-${reminder.goalId}-${reminder.endDate}-${reminder.daysRemaining}`,
          goalId: reminder.goalId,
          url: "/",
        }));
        await supabase.from("push_subscriptions").update({ last_success_at: new Date().toISOString() }).eq("id", subscription.id);
        sent += 1;
      } catch (error) {
        const statusCode = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
        await supabase.from("goal_reminder_deliveries").delete().eq("id", reserved.id);
        if (statusCode === 404 || statusCode === 410) {
          // The browser discarded this subscription: stop trying it.
          await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
          failed += 1;
          break;
        }
        await supabase.from("push_subscriptions").update({ last_failure_at: new Date().toISOString() }).eq("id", subscription.id);
        failed += 1;
      }
    }
  }
  return response.status(200).json({ sent, failed });
}
