importScripts('./version.js');

const CACHE = `us-aca-cliff-${RELEASE}`;
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './version.js',
  './locales.js',
  './calc-kit.js',
  './calc-descriptor.js',
  './calc.js',
  './app.js',
  './site.js',
  './download.js',
  './versions.js',
  './manifest.webmanifest',
  './offline.html',
  './LICENSE',
  './icons/app-180.png',
  './icons/app-192.png',
  './icons/app-512.png'
];

async function populateCache() {
  const cache = await caches.open(CACHE);
  await cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })));
}

async function primeCache() {
  try {
    await populateCache();
    return true;
  } catch {
    return false;
  }
}

async function checkAndUpdate() {
  try {
    const res = await fetch('./version.js', { cache: 'no-store' });
    if (!res || !res.ok) return null;
    const match = /^const RELEASE = 'v(\d+)';$/.exec((await res.text()).trim());
    if (!match) return null;
    if (!(await primeCache())) return null;
    return Number(match[1]);
  } catch {
    return null;
  }
}

self.addEventListener('install', event => {
  event.waitUntil(
    populateCache().then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('us-aca-cliff-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  const data = event.data;
  const port = event.ports && event.ports[0];
  if (data === 'SKIP_WAITING' || (data && data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
    return;
  }
  if (data === 'prime-installed' || data === 'prime-browser') {
    event.waitUntil(
      primeCache().then(
        ok => { if (port) port.postMessage(ok); },
        () => { if (port) port.postMessage(false); }
      )
    );
    return;
  }
  if (data === 'check-and-update' && port) {
    event.waitUntil(
      checkAndUpdate().then(
        version => port.postMessage(version),
        () => port.postMessage(null)
      )
    );
  }
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(c => c.match(req)).then(cached => cached || fetch(req))
  );
});
