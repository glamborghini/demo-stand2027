// The build supplies a content revision and paths relative to /mobile/.
const prefix = 'alfa-mobile-';
const cacheName = prefix + revision;
const base = self.registration.scope;

self.addEventListener('install', event => {
  // Keep the previous version active until every file is available.
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const queue = files.values();
    async function download() {
      for (const file of queue) {
        const url = new URL(file, base);
        const response = await fetch(url, { cache: 'no-cache', priority: 'low', redirect: 'error' });
        if (response.status !== 200) throw new Error('Failed to cache ' + file);
        await cache.put(url, response);
      }
    }
    await Promise.all([download(), download(), download()]);
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Safari and Chromium request slices of audio and video even when offline.
async function sliceMedia(response, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return response;
  const blob = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), blob.size - 1) : blob.size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + blob.size } });
  }
  return new Response(blob.slice(start, end + 1, blob.type), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + blob.size,
    },
  });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(base) || request.cache === 'reload') return;
  const url = new URL(request.url);
  const entry = url.pathname === '/mobile/' || url.pathname === '/mobile/index.html';
  if (!entry && url.search) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const response = await cache.match(entry ? base : request.url);
    if (!response) return fetch(request);
    const range = request.headers.get('Range');
    return range ? sliceMedia(response, range) : response;
  })());
});
