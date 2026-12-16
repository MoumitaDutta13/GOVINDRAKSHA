
self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch (error) {
    payload = {
      title: "GOVINDRAKSHA Emergency Alert",
      body: event.data
        ? event.data.text()
        : "A nearby emergency request needs assistance."
    };
  }

  const title = payload.title || "GOVINDRAKSHA Emergency Alert";

  const options = {
    body:
      payload.body ||
      "A nearby emergency request needs assistance.",
    icon: "/govindraksha-logo.png",
    badge: "/favicon.svg",
    tag: payload.tag || "govindraksha-emergency",
    renotify: true,
    requireInteraction: true,
    data: {
      url: payload.url || "/volunteer"
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const destination = new URL(
    event.notification.data?.url || "/volunteer",
    self.location.origin
  ).href;

  event.waitUntil(
    clients
      .matchAll({
        type: "window",
        includeUncontrolled: true
      })
      .then((windowClients) => {
        for (const client of windowClients) {
          const clientUrl = new URL(client.url);

          if (
            clientUrl.origin === self.location.origin &&
            clientUrl.pathname.startsWith("/volunteer") &&
            "focus" in client
          ) {
            client.navigate(destination);
            return client.focus();
          }
        }

        if (clients.openWindow) {
          return clients.openWindow(destination);
        }

        return undefined;
      })
  );
});
