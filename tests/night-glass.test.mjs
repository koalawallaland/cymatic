import { test } from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { allocate, analyze, plans, shuffle } from '../experiments/night-glass/protocol.mjs';

globalThis.crypto ??= webcrypto;

test('shuffle copies its input and rejects the biased tail for a three-way draw', t => {
  const draws = [0xffffffff, 1, 0];
  t.mock.method(crypto, 'getRandomValues', word => {
    assert.ok(draws.length);
    word[0] = draws.shift();
    return word;
  });
  assert.deepEqual(shuffle(Object.freeze([1, 2, 3])), [3, 1, 2]);
  assert.equal(draws.length, 0);
  assert.deepEqual(shuffle([]), []);
});

test('each block has exactly one of each routine with matching or opposite cups', () => {
  for (const [key, plan] of Object.entries(plans)) {
    const trials = allocate(key, 10);
    const size = plan.arms.length;
    assert.equal(trials.length, size * 10);
    for (let i = 0; i < 10; i++) {
      const block = trials.slice(i * size, (i + 1) * size);
      assert.deepEqual(block.map(t => t.arm).sort(), [...plan.arms].sort());
      for (const t of block) {
        assert.equal(t.block, i + 1);
        if (plan.helper && ['neutral', 'intention'].includes(t.arm)) {
          assert.ok(['A', 'B'].includes(t.target) && ['A', 'B'].includes(t.cup));
          assert.equal(t.cup === t.target, t.arm === 'intention');
        } else {
          assert.equal(t.cup, null);
          assert.equal(t.target, null);
        }
      }
    }
  }
  assert.throws(() => allocate('constructor', 1), RangeError);
  for (const size of [-1, 0, 2.3, Infinity]) assert.throws(() => allocate('solo', size), RangeError);
});

test('each helper target uses a fresh draw independent of the order of the pair', t => {
  const draws = [1, 1, 1, 1, 0, 0];
  t.mock.method(crypto, 'getRandomValues', word => {
    assert.ok(draws.length);
    word[0] = draws.shift();
    return word;
  });
  assert.deepEqual(allocate('glass', 2).map(({target, cup}) => target + cup),
    ['AA', 'AB', 'BB', 'BA']);
  assert.equal(draws.length, 0);
});

function pair(block, intention, neutral) {
  return [
    { block, arm: 'intention', score: intention, target: 'A', cup: 'A' },
    { block, arm: 'neutral', score: neutral, target: 'A', cup: 'B' }
  ];
}

test('the sign test uses discordant pairs, the difference uses all complete pairs', () => {
  const trials = Array.from({length: 9}, (_, i) => pair(i + 1, 1, 0)).flat();
  trials.push(...pair(10, 0, 1), ...pair(11, 1, 1), ...pair(12, 0, 0));
  for (const direction of [1, -1]) {
    const result = analyze(trials);
    assert.equal(result.pairs, 12);
    assert.equal(result.ties, 2);
    assert.equal(result.wins, direction > 0 ? 9 : 1);
    assert.equal(result.losses, direction > 0 ? 1 : 9);
    assert.equal(result.delta, direction * 8 / 12);
    assert.ok(Math.abs(result.p - 22 / 1024) < 1e-12);
    for (const t of trials) t.score = 1 - t.score;
  }
  assert.equal(analyze(pair(1, 0, 0)).p, 1);
  assert.equal(analyze(pair(1, 1, 0)).p, 1);
  assert.equal(analyze([...pair(1, 1, 0), ...pair(2, 0, 1)]).p, 1);
});

test('missing partners stay missing across blocks and only completed blind guesses count', () => {
  const trials = [...pair(1, null, 0), ...pair(2, 1, null),
    { block: 1, arm: 'sound', score: 1, cup: null, target: null }];
  for (const t of trials) t.guess = 'intention';
  assert.deepEqual(analyze(trials), {
    byArm: {
      intention: { n: 1, hits: 1, missing: 1 },
      neutral: { n: 1, hits: 0, missing: 1 },
      sound: { n: 1, hits: 1, missing: 0 }
    },
    pairs: 0, wins: 0, losses: 0, ties: 0, delta: null, p: null, guesses: 2, correct: 1
  });
  assert.equal(analyze([]).p, null);
  assert.equal(analyze(pair(1, 1, 0)).guesses, 0);
  const solo = allocate('solo', 1).map(t => ({ ...t, score: 1, guess: 'neutral' }));
  assert.equal(analyze(solo).guesses, 0);
  assert.throws(() => analyze(pair(1, 2, 1)), RangeError);
  assert.throws(() => analyze([...pair(1, 1, 0), ...pair(1, 0, 1)]), RangeError);
});

import {pack, unpack, save, getDraft, putDraft, scoresCSV} from '../experiments/night-glass/vault.mjs';

test('a locked step removes the draft and rejects writes from stale tabs', () => {
  const data = new Map();
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value: {
    getItem:k=>data.get(k)??null,
    setItem:(k,v)=>data.set(k,v),
    removeItem:k=>data.delete(k)
  }});
  try {
    const run = { id:'test', version:1 };
    save(null,run);
    putDraft(run,{dream:'fragment'});
    assert.deepEqual(getDraft(run),{dream:'fragment'});
    const locked = {...run, version:2};
    save(run,locked);
    assert.deepEqual(getDraft(locked),{});
    assert.deepEqual(getDraft(run),{});
    assert.throws(()=>putDraft(run,{}));
    assert.throws(()=>save(run,null));
    save(locked,null);
    assert.equal(data.size,0);
  } finally {
    if(prior) Object.defineProperty(globalThis,'localStorage',prior);
    else delete globalThis.localStorage;
  }
});

test('an encrypted backup restores the sealed schedule and rejects a wrong passphrase',async()=>{
  const run={trials:allocate('five',3)};
  const file=await pack(run,'a test passphrase');
  assert.deepEqual(await unpack(file,'a test passphrase'),run);
  await assert.rejects(unpack(file,'a different test passphrase'));
});

test('the score sheet includes missing nights and leaves private text out',()=>{
  const trials=allocate('glass',1);
  Object.assign(trials[0],{question:'private',rule:'private',answer:'private',dream:'private',notes:'private',score:1});
  Object.assign(trials[1],{score:null,reason:'private'});
  const csv=scoresCSV({trials});
  assert.equal(csv.includes('private'),false);
  assert.equal(csv.split('\n').length,3);
});
