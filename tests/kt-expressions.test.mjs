// KT's 3D face: the expressions from her painted sheet use shapes her model really has,
// every mark they ask for is drawn, and what she says picks a fitting face.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { EXPRESSIONS, FACE_BUTTONS, IDLE_FACES, moodFromText, reactionTo } from '../studio/rig-lab/moods.js';

const at = f => new URL('../studio/rig-lab/' + f, import.meta.url);

test('every expression uses face shapes that are in kt-3d.glb', () => {
  const glb = readFileSync(at('models/kt-3d.glb')), n = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + n).toString('utf8'));
  const shapes = new Set(json.meshes.flatMap(m => m.extras?.targetNames || []));
  assert.ok(shapes.has('jawOpen') && shapes.size >= 57);
  for (const [name, ex] of Object.entries(EXPRESSIONS))
    for (const [k, v] of Object.entries(ex.shapes)) {
      assert.ok(shapes.has(k), `${name}: ${k} is not a shape on her face`);
      assert.ok(v > 0 && v <= 1, `${name}: ${k} = ${v}`);
    }
});

test('every mark an expression asks for is painted, and the page loads the versions that go together', () => {
  const model = readFileSync(at('kt-model.js'), 'utf8'), live = readFileSync(at('live.js'), 'utf8'), html = readFileSync(at('index.html'), 'utf8');
  const block = model.match(/const set = \{([\s\S]*?)\n  \};/)[1];
  const drawn = new Set([...block.matchAll(/^\s+(\w+):/gm)].map(m => m[1]).concat([...block.matchAll(/(\w+): (?:onEyes|\[)/g)].map(m => m[1])));
  for (const [name, ex] of Object.entries(EXPRESSIONS)) for (const k of ex.marks) assert.ok(drawn.has(k), `${name}: mark ${k} is never drawn`);
  const v = model.match(/moods\.js\?v=(\w+)/)[1];
  assert.match(live, new RegExp(`moods\\.js\\?v=${v}'`), 'kt-model.js and live.js load the same moods.js');
  assert.match(html, /id="faces"/);
  for (const [id] of FACE_BUTTONS) assert.ok(EXPRESSIONS[id], id);
  for (const id of IDLE_FACES) assert.ok(EXPRESSIONS[id], id);
  // The faces the game hands over (haru-plays FACES) all exist.
  const plays = readFileSync(new URL('../mall-world/haru-plays.js', import.meta.url), 'utf8');
  for (const f of JSON.parse(plays.match(/FACES = (\[[^\]]+\])/)[1].replace(/'/g, '"'))) assert.ok(EXPRESSIONS[f], `game face ${f}`);
});

test('what she says picks a face', () => {
  const cases = {
    "Hi! Welcome back to the stage.": 'hi_chat',
    "Haha, that's so funny.": 'laugh',
    "Wait, what? No way!": 'shock',
    "I love this song ♡": 'love',
    "GG, we did it!": 'victory',
    "Wow, the sky over the mall is gorgeous.": 'wow',
    "Hmph. That's not fair.": 'pout',
    "Obviously I knew that one.": 'smug',
    "I'm gonna cry 😭": 'sob',
    "Okay, let me think about this card.": 'locked',
    "I'm so sleepy tonight.": 'sleepy',
    "Do you want a tarot reading?": 'curious',
    "That was great!": 'happy'
  };
  for (const [text, face] of Object.entries(cases)) assert.equal(moodFromText(text)?.name, face, text);
  assert.equal(moodFromText('The Tower is about sudden change.'), null);
  assert.equal(moodFromText(''), null);
  for (const calm of ["I hate to say it, but the Tower is tough.", "Let's go to the food court.", "Holy water appears in old myths.", "Of course, here's your reading.", "Keep your focus on the question.", '!', '?'])
    assert.equal(moodFromText(calm), null, calm);
  assert.equal(moodFromText('Yes!')?.name, 'victory');
  assert.equal(moodFromText('Um, I think so.')?.name, 'fluster');
  assert.equal(reactionTo('I love you KT').name, 'fluster');
  assert.equal(reactionTo('lol').name, 'laugh');
});
