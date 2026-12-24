import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const js = readFileSync(new URL('../desk-disclosure.js', import.meta.url), 'utf8');
const home = readFileSync(new URL('../home.html', import.meta.url), 'utf8');

test('disclosure pop-up: every video id is valid, listed once, and includes the one it opens on', () => {
  const ids = js.match(/const VIDEOS = \[([\s\S]*?)\]/)[1].match(/\d+/g);
  assert.ok(ids.length >= 26);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every(id => /^\d{19}$/.test(id)));
  assert.ok(ids.includes(js.match(/const START = '(\d+)'/)[1]));
});

test('disclosure pop-up: sits beside the monitor link, not inside it, and credits its maker', () => {
  const at = home.indexOf('data-disclosure aria-label');
  assert.ok(at > 0);
  assert.ok(home.lastIndexOf('</a>', at) > home.lastIndexOf('<a ', at));
  assert.match(home, /href="https:\/\/www\.tiktok\.com\/@demand\.disclosure"/);
  assert.match(home, /desk-disclosure\.js\?v=/);
});
