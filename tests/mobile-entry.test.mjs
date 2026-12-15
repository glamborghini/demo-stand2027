import assert from 'node:assert/strict';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { enterMobile } from '../mobile-entry.mjs';

const origin = 'https://alfadigitalcorp.ru';
function visit(userAgent, { pathname = '/mobile/', referrer = '', ...device } = {}) {
  const events = [];
  runInNewContext('(' + enterMobile.toString() + ')()', {
    URL,
    location: { pathname, origin, replace: path => events.push(path) },
    document: { referrer },
    navigator: {
      userAgent, ...device,
      serviceWorker: {
        async register(path, { scope }) { events.push(new URL(path, origin + pathname).pathname + ' ' + scope); },
      },
    },
    window: { addEventListener(name, callback) { if (name === 'load') callback(); } },
  });
  return events;
}

test('direct desktop and tablet visits replace the mobile history entry each time', () => {
  for (const ua of ['Windows NT', 'Macintosh', 'iPad Mobile', 'Android 14; SM-X700', 'Android Tablet Mobile']) {
    assert.deepEqual(visit(ua), ['/']);
    assert.deepEqual(visit(ua, { pathname: '/mobile/index.html' }), ['/']);
  }
  assert.deepEqual(visit('Macintosh', { platform: 'MacIntel', maxTouchPoints: 5 }), ['/']);
  assert.deepEqual(visit('Macintosh', { referrer: 'https://example.org/' }), ['/']);
});

test('phones register a worker under mobile only', () => {
  for (const ua of ['iPhone Mobile', 'Android 14; Pixel Mobile', 'iPod']) {
    assert.deepEqual(visit(ua), ['/mobile/sw.js ./']);
  }
  assert.deepEqual(visit('Unknown', { userAgentData: { mobile: true } }), ['/mobile/sw.js ./']);
  for (const pathname of ['/', '/demo-stand2027/', '/mobile/other/']) {
    assert.deepEqual(visit('iPhone', { pathname }), []);
    assert.deepEqual(visit('Windows', { pathname }), []);
  }
});

test('a conflicting classification from the web entry cannot bounce back', () => {
  assert.deepEqual(visit('Macintosh', { referrer: origin + '/?desktop=0' }), []);
});
