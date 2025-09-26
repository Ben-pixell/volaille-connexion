// Service Worker pour les notifications push
self.addEventListener('push', function(event) {
  console.log('Push message received:', event);
  
  if (!event.data) {
    console.log('No data received with push');
    return;
  }

  let data;
  try {
    data = event.data.json();
  } catch (error) {
    console.error('Error parsing push data:', error);
    data = { title: 'Nouveau message', body: 'Vous avez reçu un nouveau message' };
  }

  const options = {
    body: data.body,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: data.tag || 'message-notification',
    data: {
      url: data.url || '/messages',
      conversation_id: data.conversation_id,
      message_id: data.message_id
    },
    actions: [
      {
        action: 'reply',
        title: 'Répondre',
        icon: '/favicon.ico'
      },
      {
        action: 'view',
        title: 'Voir',
        icon: '/favicon.ico'
      }
    ],
    requireInteraction: true,
    vibrate: [200, 100, 200]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'Nouveau message', options)
  );
});

self.addEventListener('notificationclick', function(event) {
  console.log('Notification clicked:', event);
  
  event.notification.close();
  
  const action = event.action;
  const data = event.notification.data;
  
  if (action === 'reply') {
    // Ouvrir la page de messagerie directement sur la conversation
    event.waitUntil(
      clients.openWindow(`${data.url}?conversation=${data.conversation_id}`)
    );
  } else if (action === 'view' || !action) {
    // Ouvrir la page de messagerie
    event.waitUntil(
      clients.openWindow(data.url)
    );
  }
});

self.addEventListener('install', function(event) {
  console.log('Service Worker installing');
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  console.log('Service Worker activating');
  event.waitUntil(self.clients.claim());
});