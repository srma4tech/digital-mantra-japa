const CACHE_NAME = 'mantra-japa-v13';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/state.js',
  './js/counter.js',
  './js/ui.js',
  './js/timer.js',
  './js/utils.js',
  './js/stats.js',
  './js/mantra.js',
  './js/mantra-library.js',
  './js/habit-service.js',
  './js/reporting-service.js',
  './js/journal-service.js',
  './js/export-service.js',
  './js/cloud-sync-service.js',
  './js/error-logging-service.js',
  './js/platform-api.js',
  './services/firebase/firebase.js',
  './services/firebase/auth.js',
  './services/firebase/firestore.js',
  './services/firebase/sync.js',
  './js/notification-service.js',
  './js/transcript-engine.js',
  './js/audio-service.js',
  './js/accessibility-service.js',
  './js/analytics.js',
  './assets/icons/favicon-32.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/deities/shiva.svg',
  './assets/deities/krishna.svg',
  './assets/deities/waheguru.svg',
  './assets/audio/om-namah-shivaya.wav',
  './assets/audio/waheguru.wav',
  './assets/audio/hare-krishna.wav',
  './content/index.json',
  './content/metadata/categories.json',
  './content/metadata/deities.json',
  './content/quotes/daily-quotes.json',
  './content/reflections/daily-reflections.json',
  './content/mantras/bajrang-baan.json',
  './content/mantras/durga-saptashloki.json',
  './content/mantras/ganesh-gayatri.json',
  './content/mantras/gayatri-mantra.json',
  './content/mantras/hanuman-ashtak.json',
  './content/mantras/hanuman-chalisa.json',
  './content/mantras/hare-krishna-mahamantra.json',
  './content/mantras/krishna-gayatri.json',
  './content/mantras/mahalakshmi-mantra.json',
  './content/mantras/mahamrityunjaya-mantra.json',
  './content/mantras/navarna-mantra.json',
  './content/mantras/om-namah-shivaya.json',
  './content/mantras/om-namo-bhagavate-vasudevaya.json',
  './content/mantras/rudrashtakam.json',
  './content/mantras/saraswati-gayatri.json',
  './content/mantras/shiva-gayatri.json',
  './content/mantras/shiva-tandava-stotram.json',
  './content/mantras/vakratunda-mahakaya.json',
  './content/mantras/vishnu-gayatri.json',
  './content/mantras/vishnu-sahasranama-selected.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset)))
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isNavigation = event.request.mode === 'navigate';

  if (isNavigation) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;

        return fetch(event.request).then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        const client = clientList.find((item) => 'focus' in item);
        if (client) {
          return client.focus();
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow('./');
        }

        return undefined;
      })
  );
});
