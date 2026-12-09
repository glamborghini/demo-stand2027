const dashboard = {
  src: new URL('./media/slides/dashboard-accounts.webp', import.meta.url).href,
  alt: 'Доступный остаток и счета компании',
};

export const slides = { mmb: [dashboard], ksb: [dashboard] };

// Read just the RIFF header and the first WebP chunk header. Later frames can
// be checked before going offline without expanding their pixels into memory.
async function validateWebP(blob) {
  const header = await blob.slice(0, 20).arrayBuffer();
  if (header.byteLength < 20) throw new Error('Incomplete WebP header');

  const text = String.fromCharCode(...new Uint8Array(header));
  const fields = new DataView(header);
  const declaredSize = 8 + fields.getUint32(4, true);
  const firstChunkSize = fields.getUint32(16, true);
  const firstChunkEnd = 20 + firstChunkSize + firstChunkSize % 2;
  const isWebP = text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP'
    && ['VP8 ', 'VP8L', 'VP8X'].includes(text.slice(12, 16));
  if (!isWebP || !firstChunkSize || firstChunkEnd > declaredSize || declaredSize > blob.size) {
    throw new Error('Invalid WebP file');
  }
}

export function createSlideLoader() {
  // Object URLs retain compressed files for the lifetime of this open player.
  const files = new Map();
  const decoded = new Map();
  const decoding = new Map();
  const retryFromNetwork = new Set();
  const queue = [];
  let active = 0;

  async function download({ src, resolve, reject }) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30_000);
    try {
      const response = await fetch(src, {
        cache: retryFromNetwork.has(src) ? 'reload' : 'default',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error(`Slide request failed (${response.status})`);
      const blob = await response.blob();
      await validateWebP(blob);
      const url = URL.createObjectURL(blob);
      retryFromNetwork.delete(src);
      resolve(url);
    } catch (error) {
      controller.abort();
      files.delete(src);
      retryFromNetwork.add(src);
      reject(error);
    } finally {
      clearTimeout(timeout);
      active--;
      runQueue();
    }
  }

  function runQueue() {
    while (active < 2 && queue.length) {
      active++;
      void download(queue.shift());
    }
  }

  function request(src) {
    if (!files.has(src)) {
      const file = new Promise((resolve, reject) => {
        queue.push({ src, resolve, reject });
      });
      files.set(src, file);
    }
    return files.get(src);
  }

  function prioritize(sources) {
    const order = new Map(sources.map((src, index) => [src, index]));
    const other = sources.length;
    queue.sort((a, b) => (order.get(a.src) ?? other) - (order.get(b.src) ?? other));
    runQueue();
  }

  function decode(src) {
    const cached = decoded.get(src);
    if (cached) {
      decoded.delete(src);
      decoded.set(src, cached);
      return Promise.resolve(cached);
    }
    const pending = decoding.get(src);
    if (pending) return pending;

    const file = request(src);
    const ready = file.then(async url => {
      const image = new Image();
      image.decoding = 'async';
      image.src = url;
      try {
        await image.decode();
      } catch (error) {
        if (files.get(src) === file) {
          files.delete(src);
          retryFromNetwork.add(src);
          URL.revokeObjectURL(url);
        }
        throw error;
      }
      decoded.set(src, image);
      if (decoded.size > 2) decoded.delete(decoded.keys().next().value);
      return image;
    }).finally(() => decoding.delete(src));

    decoding.set(src, ready);
    return ready;
  }

  function load(src) {
    const ready = decode(src);
    prioritize([src]);
    return ready;
  }

  function prepare(frames, index) {
    const sources = [...new Set(frames.slice(index).map(frame => frame.src))];
    const ready = sources.map((src, distance) => {
      const resource = distance < 2 ? decode(src) : request(src);
      // A slow tail must not keep earlier decoded images alive in allSettled.
      return resource.then(() => undefined);
    });
    prioritize(sources);
    return Promise.allSettled(ready);
  }

  return { load, prepare };
}
