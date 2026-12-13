import { createClient } from "@supabase/supabase-js";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import webpush from "web-push";

export default async function handler(request: VercelRequest, response: VercelResponse) {
  if (request.method !== "POST") return response.status(405).json({ error: "method-not-allowed" });
  const url = process.env.VITE_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const publicKey = process.env.VITE_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!url || !secret || !publicKey || !privateKey || !subject)
    return response.status(503).json({ error: "push-not-configured" });

  const token = request.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return response.status(401).json({ error: "unauthorized" });
  const supabase = createClient(url, secret, { auth: { persistSession: false } });
  const { data: { user }, error: userError } = await supabase.auth.getUser(token);
  if (userError || !user) return response.status(401).json({ error: "unauthorized" });
  const { data: subscriptions, error } = await supabase
    .from("push_subscriptions")
    .select("*")
    .eq("owner_id", user.id)
    .eq("enabled", true);
  if (error) return response.status(500).json({ error: error.message });

  webpush.setVapidDetails(subject, publicKey, privateKey);
  let sent = 0;
  for (const subscription of subscriptions ?? []) {
    const locale = subscription.locale === "en" ? "en" : "es";
    try {
      await webpush.sendNotification({
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      }, JSON.stringify({
        title: locale === "es" ? "Notificación de prueba" : "Test notification",
        body: locale === "es"
          ? "Productivity puede enviarte recordatorios aunque la app esté cerrada."
          : "Productivity can send reminders while the app is closed.",
        tag: `push-test-${Date.now()}`,
        url: "/",
      }));
      sent += 1;
    } catch (pushError) {
      const statusCode = typeof pushError === "object" && pushError && "statusCode" in pushError
        ? Number(pushError.statusCode)
        : 0;
      if (statusCode === 404 || statusCode === 410)
        await supabase.from("push_subscriptions").delete().eq("id", subscription.id);
    }
  }
  return response.status(sent ? 200 : 502).json({ sent });
}
