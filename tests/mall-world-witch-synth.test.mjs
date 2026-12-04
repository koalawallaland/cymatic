import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PHRASE, STEPS, nextNote} from '../mall-world/review-engine/dream-witch-synth.js';
test('guided practice advances only when the requested pitch is played',()=>{
  assert.equal(nextNote(0,60),0);
  assert.equal(PHRASE.reduce(nextNote,0),PHRASE.length);
  assert.equal(nextNote(PHRASE.length,57),PHRASE.length);
});
test('patch progression has transferable defaults and each range contains its starting value',()=>{
  assert.equal(STEPS.length,6);
  for(const stage of STEPS){
    assert.ok(stage.value>=stage.min&&stage.value<=stage.max);
    assert.ok(stage.daw&&stage.task);
  }
  assert.equal(STEPS[0].value,4);
  assert.equal(STEPS[3].value,100);
});
