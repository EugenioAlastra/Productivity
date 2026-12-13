import { createClient } from "@supabase/supabase-js";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import webpush from "web-push";

const OFFSETS = [7, 3, 0] as const;

function localDateIn(timeZone: string, date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function daysBetween(from: string, to: string) {
  const utc = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((utc(to) - utc(from)) / 86_400_000);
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
  const [{ data: subscriptions, error: subscriptionError }, { data: records, error: recordError }] = await Promise.all([
    supabase.from("push_subscriptions").select("*").eq("enabled", true),
    supabase.from("productivity_records").select("owner_id,id,payload").eq("entity_type", "projects").is("deleted_at", null),
  ]);
  if (subscriptionError || recordError)
    return response.status(500).json({ error: subscriptionError?.message ?? recordError?.message });

  let sent = 0;
  let failed = 0;
  for (const subscription of subscriptions ?? []) {
    const today = localDateIn(subscription.timezone || "America/Argentina/Buenos_Aires");
    for (const record of (records ?? []).filter((item) => item.owner_id === subscription.owner_id)) {
      const goal = record.payload;
      if (!goal?.endDate || goal.archived || goal.completed) continue;
      const daysRemaining = daysBetween(today, goal.endDate);
      if (!OFFSETS.includes(daysRemaining as 0 | 3 | 7)) continue;
      const delivery = {
        owner_id: subscription.owner_id,
        subscription_id: subscription.id,
        goal_id: String(goal.id ?? record.id),
        end_date: goal.endDate,
        days_remaining: daysRemaining,
      };
      const { data: reserved } = await supabase
        .from("goal_reminder_deliveries")
        .insert(delivery)
        .select("id")
        .maybeSingle();
      if (!reserved) continue;
      const locale = subscription.locale === "en" ? "en" : "es";
      const body = daysRemaining === 0
        ? locale === "es" ? `El objetivo “${goal.name}” vence hoy.` : `The goal “${goal.name}” is due today.`
        : locale === "es" ? `Faltan ${daysRemaining} días para “${goal.name}”.` : `${daysRemaining} days left for “${goal.name}”.`;
      try {
        await webpush.sendNotification({
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        }, JSON.stringify({
          title: locale === "es" ? "Recordatorio de objetivo" : "Goal reminder",
          body,
          tag: `goal-${delivery.goal_id}-${delivery.end_date}-${daysRemaining}`,
          goalId: delivery.goal_id,
          url: "/",
        }));
        await supabase.from("push_subscriptions").update({ last_success_at: new Date().toISOString() }).eq("id", subscription.id);
        sent += 1;
      } catch (error) {
        const statusCode = typeof error === "object" && error && "statusCode" in error ? Number(error.statusCode) : 0;
        await supabase.from("goal_reminder_deliveries").delete().eq("id", reserved.id);
        if (statusCode === 404 || statusCode === 410)
          await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
        else
          await supabase.from("push_subscriptions").update({ last_failure_at: new Date().toISOString() }).eq("id", subscription.id);
        failed += 1;
      }
    }
  }
  return response.status(200).json({ sent, failed });
}
