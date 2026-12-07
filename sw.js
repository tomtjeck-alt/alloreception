// Service Worker minimal Alloreception.ca (installation PWA Android & iPhone, réseau prioritaire)
self.addEventListener("install", function () {
  self.skipWaiting();
});
self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});
self.addEventListener("fetch", function () {
  // Réseau en direct pour toujours afficher les appels et réglages à jour
});
