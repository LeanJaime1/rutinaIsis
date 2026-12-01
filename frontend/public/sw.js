self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};

  const titulo = data.title || 'Rutina de Isis';
  const icono = data.icon || '/pwa-192x192.png';

  const opciones = {
    body: data.body || 'Tenés un recordatorio pendiente',
    icon: icono,
    badge: '/pwa-48x48.png',
    image: data.image || undefined,
    vibrate: [200, 100, 200],
    data: {
      url: data.url || '/',
    },
  };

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