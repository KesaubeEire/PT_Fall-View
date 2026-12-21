import assert from 'node:assert/strict';
import { Launch_Hijack } from '../src/lib/hijack.js';

class FakeXHR extends EventTarget {
  open() {}
  send() {}
  getAllResponseHeaders() { return ''; }
}
global.XMLHttpRequest = FakeXHR;
global.Document = class {};
global.CustomEvent = class extends Event {
  constructor(type, options) { super(type); this.detail = options.detail; }
};
global.window = new EventTarget();
window.fetch = async () => new Response(JSON.stringify({ data: { TORRENT_LABEL_CONFIG: '[]' } }), { headers: { 'content-type': 'application/json' } });
const originalFetch = window.fetch;
const originalOpen = FakeXHR.prototype.open;
const events = [];
for (const path of ['/search', '/system/getConf', '/system/sysConf']) {
  window.addEventListener(`res>POST->${path}`, event => events.push({ path, ...event.detail }));
}
const stop = Launch_Hijack({ paths: ['/search', '/system/getConf', '/system/sysConf'] });

const request = new FakeXHR();
request.open('POST', 'https://example.test/api/system/getConf');
request.send('{}');
request.status = 200;
request.responseType = 'json';
request.response = { data: { TORRENT_LABEL_CONFIG: '[]' } };
request.readyState = 4;
request.dispatchEvent(new Event('readystatechange'));
request.onload(new Event('load'));
assert.equal(events.length, 1, 'XHR config response must be captured once');
assert.equal(events[0].path, '/system/getConf');
assert.equal(events[0].data.data.TORRENT_LABEL_CONFIG, '[]');

await window.fetch(new Request('https://example.test/api/torrent/search', { method: 'POST', body: '{}' }));
assert.equal(events.at(-1).path, '/search', 'Request objects must retain their HTTP method');
assert.equal(JSON.parse(events.at(-1).data).data.TORRENT_LABEL_CONFIG, '[]');
await window.fetch('https://example.test/api/system/sysConf', { method: 'POST' });
assert.equal(events.at(-1).path, '/system/sysConf');
const count = events.length;
await window.fetch('https://example.test/api/system/getConf');
await window.fetch('https://example.test/api/other', { method: 'POST' });
assert.equal(events.length, count, 'unmatched requests must not become search/config events');
stop();
assert.equal(window.fetch, originalFetch);
assert.equal(FakeXHR.prototype.open, originalOpen);
console.log('XHR/fetch config routing, deduplication and cleanup passed');
