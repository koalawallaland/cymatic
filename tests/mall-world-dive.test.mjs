// The way in (dive.html) and the door that leads to it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../mall-world/' + p, import.meta.url), 'utf8');
const door = ({ search = '', hash = '', host = 'koalawallaland.github.io', seen = false, framed = false, broken = false }) => {
  let went = null; const m = new Map(seen ? [['mw-dive-v1', '1']] : []);
  const store = { getItem: k => m.get(k) ?? null, setItem(k, v) { if (broken) throw Error('off'); m.set(k, v); }, removeItem: k => m.delete(k) };
  const window = {}; window.self = window; window.top = framed ? {} : window;
  new Function('window', 'document', 'location', 'localStorage', 'sessionStorage', read('dive-door.js'))(window, { documentElement: { style: {}, classList: { add() {} } } },
    { search, hash, hostname: host, replace: u => { went = u; } }, store, { getItem: () => null, removeItem() {} });
  return went;
};
test('a first visit goes in by the dive, once', () => { assert.equal(door({}), 'dive.html'); assert.equal(door({ seen: true }), null); });
test('ports, hashes, frames, tests and browsers without storage go straight to the game', () => {
  for (const o of [{ search: '?spore=tokyo' }, { hash: '#x' }, { framed: true }, { host: 'localhost' }, { broken: true }]) assert.equal(door(o), null, JSON.stringify(o));
});
test('the game loads the door after the lock, and the teaser never does', () => {
  const html = read('index.html'); assert.ok(html.indexOf('lock.js') < html.indexOf('dive-door.js')); assert.ok(html.indexOf('dive-door.js') < html.indexOf('type="importmap"'));
  assert.match(html, /href="dive\.html"/); assert.ok(!read('preview.html').includes('dive-door.js'));
  assert.match(read('dive.html'), /data-next="index\.html"/);
});
