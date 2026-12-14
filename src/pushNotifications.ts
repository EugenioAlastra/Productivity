import { currentSyncState, supabase } from "./supabase";

function applicationServerKey(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

export function pushNotificationsSupported() {
  return "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}

export async function enableGoalPushNotifications(locale: "es" | "en") {
  if (!pushNotificationsSupported()) return "unsupported" as const;
  const permission = Notification.permission === "granted"
    ? "granted"
    : await Notification.requestPermission();
  if (permission !== "granted") return permission;

  const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
  const ownerId = currentSyncState().session?.user.id;
  if (!publicKey || !ownerId || !supabase) return "unconfigured" as const;

  const registration = await navigator.serviceWorker.ready;
  const existing = await registration.pushManager.getSubscription();
  const subscription = existing ?? await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: applicationServerKey(publicKey),
  });
  const serialized = subscription.toJSON();
  const { error } = await supabase.from("push_subscriptions").upsert({
    owner_id: ownerId,
    endpoint: subscription.endpoint,
    p256dh: serialized.keys?.p256dh,
    auth: serialized.keys?.auth,
    locale,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Argentina/Buenos_Aires",
    enabled: true,
    updated_at: new Date().toISOString(),
  }, { onConflict: "owner_id,endpoint" });
  if (error) throw error;
  return "granted" as const;
}

export async function disableGoalPushNotifications() {
  if (!pushNotificationsSupported()) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  const ownerId = currentSyncState().session?.user.id;
  if (subscription && ownerId && supabase)
    await supabase
      .from("push_subscriptions")
      .delete()
      .eq("owner_id", ownerId)
      .eq("endpoint", subscription.endpoint);
  await subscription?.unsubscribe();
}

export async function sendTestGoalPush() {
  const token = currentSyncState().session?.access_token;
  if (!token) throw new Error("authentication-required");
  const response = await fetch("/api/push/test", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`push-test-${response.status}`);
  return response.json() as Promise<{ sent: number }>;
}

/** Keeps this device's subscription in the language and time zone in use. */
export async function syncPushSubscriptionSettings(locale: "es" | "en") {
  if (!pushNotificationsSupported() || !supabase) return;
  const ownerId = currentSyncState().session?.user.id;
  if (!ownerId) return;
  const registration = await navigator.serviceWorker.getRegistration();
  const subscription = await registration?.pushManager.getSubscription();
  if (!subscription) return;
  await supabase
    .from("push_subscriptions")
    .update({
      locale,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Argentina/Buenos_Aires",
      updated_at: new Date().toISOString(),
    })
    .eq("owner_id", ownerId)
    .eq("endpoint", subscription.endpoint);
}
