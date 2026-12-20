import {test} from 'node:test';
import assert from 'node:assert/strict';
import {access} from 'node:fs/promises';

// This repo is public. KT's planning notes live in her private notes (see CLAUDE.md), so none may come back here.
const PRIVATE = [
  'mall-world/wiki',
  ...['CHAPTER-ONE', 'CONTEXT', 'DEMO-ROUTE', 'FEATURES', 'ONE-PATH', 'RELEASES', 'STATUS'].map(n => `mall-world/${n}.md`),
  ...['CONTEXT', 'ONE-PATH', 'STATUS'].map(n => `mall-world-beta/${n}.md`),
];

test('private planning notes stay out of the public repo', async () => {
  for (const path of PRIVATE) {
    await assert.rejects(access(new URL(`../${path}`, import.meta.url)), `${path} belongs in the private notes, not here`);
  }
});
