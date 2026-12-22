import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMemory} from '../studio/rig-lab/roam-memory.mjs';

function store() {
  const data = new Map([['other', 'safe']]);
  return {data, getItem: k => data.get(k), setItem: (k,v) => data.set(k,v), removeItem: k => data.delete(k)};
}

test('confirmed stops, observations and revisits survive reload without chat', () => {
  const storage = store(), m = createMemory(storage);
  assert.equal(m.encounter('Ghost'), '');
  assert.match(m.visit('bay','Bay','Blue waves'), /Blue waves/);
  assert.ok(m.encounter('A gull landed.'));
  assert.equal(m.encounter('a gull landed!'), '');
  m.visit('park','Park');
  assert.match(m.answer('What did you see at Bay?'), /gull/);
  assert.match(m.answer('Where were you before?'), /Bay/);
  assert.match(m.answer('Where next?'), /Bay/);
  assert.match(m.visit('bay','Bay'), /back/);
  assert.match(m.answer('Compare Bay and Park'), /Bay twice and Park once/);
  m.answer('never store this question');
  assert.ok(!JSON.stringify([...storage.data]).includes('never store'));
  const copy = createMemory(storage);
  assert.deepEqual(copy.history()[0], {id:'bay', label:'Bay', count:2, details:['A gull landed','Blue waves']});
  assert.match(copy.answer('How many times at Bay?'), /twice/);
  assert.equal(copy.encounter('Unconfirmed'), '');
  copy.clear();
  assert.deepEqual(createMemory(storage).history(), []);
  assert.deepEqual([...storage.data], [['other','safe']]);
});

test('unavailable and corrupt storage are harmless', () => {
  for (const storage of [undefined, new Proxy({}, {get(){throw Error()}}), ...['[','null','[null,{}]'].map(raw => ({getItem:()=>raw}))]) {
    const m = createMemory(storage);
    assert.deepEqual(m.history(), []);
    m.visit('x','Hill');
    assert.match(m.answer('Where are you?'), /Hill/);
    m.clear();
    assert.deepEqual(m.history(), []);
  }
});

test('bounded snapshots and replies', () => {
  const m = createMemory();
  for(let i=0;i<150;i++) m.visit(String(i),'Long'.repeat(20));
  for(let i=0;i<12;i++) assert.ok(m.encounter(i+'x'.repeat(200)).length <=145);
  const list=m.history();
  assert.equal(list.length,128);
  assert.equal(list[0].details.length,6);
  list[0].details.length=0;
  assert.equal(m.history()[0].details.length,6);
  for(const q of ['What happened?','What do you remember?', 'Where have you been?', 'Compare']) assert.ok(m.answer(q).length<=145);
});

test('unknown destinations and long unicode labels', () => {
  const m=createMemory();
  m.visit('hill','Hill');
  assert.match(m.answer('Do you remember Mars?'), /don’t recognize/);
  const long='🌊'.repeat(100);
  assert.ok(m.visit('sea',long,long).length <=145);
  assert.ok(m.answer('What happened?').length <=145);
});
