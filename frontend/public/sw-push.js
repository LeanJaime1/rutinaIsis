self.addEventListener('push', (event) => {
  let title = 'Rutina de Isis';
  let body = 'Tenés un recordatorio pendiente';
  let icon = '/pwa-192x192.png';
  let image = null;
  let url = '/';

  if (event.data) {
    try {
      const data = event.data.json();
      title = data.title || title;
      body = data.body || body;
      icon = data.icon || icon;
      image = data.image || null;
      url = data.url || url;
    } catch {
      body = event.data.text();
    }
  }

  const opciones = {
    body,
    icon,
    data: { url },
  };

  if (image) {
    opciones.image = image;
  }

  event.waitUntil(self.registration.showNotification(title, opciones));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/') && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});