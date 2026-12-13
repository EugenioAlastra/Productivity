self.addEventListener("push", (event) => {
  const payload = event.data?.json() ?? {};
  event.waitUntil(self.registration.showNotification(payload.title ?? "Productivity", {
    body: payload.body ?? "",
    icon: "/assets/pwa-192-v3.png",
    badge: "/assets/favicon-48-v3.png",
    tag: payload.tag ?? "productivity-goal-reminder",
    data: { url: payload.url ?? "/", goalId: payload.goalId },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url ?? "/", self.location.origin).href;
  event.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    const existing = windows.find((client) => client.url.startsWith(self.location.origin));
    if (existing) {
      existing.navigate(target);
      return existing.focus();
    }
    return clients.openWindow(target);
  }));
});
