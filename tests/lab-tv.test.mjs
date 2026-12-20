// Lab TV (lab/tv/channels.json): every channel can play, and borrowed videos are credited.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('lab TV channels are playable and their credits are real links', () => {
  const {channels} = JSON.parse(readFileSync(new URL('../lab/tv/channels.json', import.meta.url), 'utf8')), ids = new Set();
  for (const c of channels) {
    assert.ok(c.name && c.url, 'name and url');
    if (c.id) { assert.match(c.id, /^[\w-]+$/); assert.ok(!ids.has(c.id)); ids.add(c.id); }
    if (/youtube\.com|youtu\.be/.test(c.url)) { assert.match(c.url, /(?:youtu\.be\/|[?&]v=)[\w-]{11}/); assert.ok(c.credits?.length, `${c.name} needs credits`); }
    for (const x of c.credits || []) assert.ok(x.role && x.name && /^https:\/\//.test(x.url), `${c.name} credit`);
  }
  assert.ok(ids.has('deep-drones'));
});
