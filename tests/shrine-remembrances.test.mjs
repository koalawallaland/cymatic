import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html = readFileSync(new URL('../shrine/index.html', import.meta.url), 'utf8');
test('four named shrine offerings link to individual remembrance posts', () => {
 for (const slug of ['nightmare-eclipse','philipp-weidmann','amy-eskridge','ning-li']) {
  assert.match(html,new RegExp('id="'+slug+'-incense" class="eternal-incense"'));
  assert.match(html,new RegExp('href="#'+slug+'"'));
  assert.match(html,new RegExp('<article id="'+slug+'"'));
 }
 assert.match(html,/id="russell-eternal-incense"/);
 assert.match(html,/<article id="margaret-hamilton"/);
 assert.equal((html.match(/class="eternal-incense"/g)||[]).length,5);
 assert.match(html,/#sticks > \.incense/);
 assert.match(html,/5 perpetual/);
 assert.match(html,/All five perpetual sticks of incense remain lit/);
});
