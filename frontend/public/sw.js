self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : 'Tenés un recordatorio pendiente' };
  }

  const titulo = data.title || 'Rutina de Isis';
  const opciones = {
    body: data.body || 'Tenés un recordatorio pendiente',
    icon: data.icon || '/pwa-192x192.png',
    data: {
      url: data.url || '/',
    },
  };

  if (data.image) {
    opciones.image = data.image;
  }

  event.waitUntil(self.registration.showNotification(titulo, opciones));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes('/') && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(event.notification.data.url || '/');
      }
    })
  );
});