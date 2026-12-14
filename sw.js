// Service Worker ligero para instalación PWA en Android / iPhone (siempre red primero para mantener el juego actualizado!)
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // No interceptar WebSockets, peticiones externas (Supabase) ni peticiones no-GET
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/ws') || url.pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request));
});
