import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('../desk-toys.css',import.meta.url),'utf8');
const home=readFileSync(new URL('../home.html',import.meta.url),'utf8');
test('desk dialogs never blur the live desk, which strobed it',()=>{
  const blurred=[...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter(([,selector,body])=>/::backdrop/.test(selector)&&/backdrop-filter:(?!\s*none)/.test(body));
  assert.deepEqual(blurred.map(([,selector])=>selector.trim()),[]);
  assert.match(css,/dialog\.snaps::backdrop, dialog\.spread::backdrop \{ backdrop-filter: none !important; \}/);
});
test('the desk goes dark and still behind an open dialog',()=>{
  assert.match(css,/body:has\(dialog\[open\]\) > :not\(dialog\) \{ opacity: \.2 !important; \}/);
  assert.match(css,/animation-play-state: paused !important/);
  assert.match(home,/desk-toys\.css\?v=flash-safe/);
});
