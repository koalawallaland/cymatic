// Sonny's room (sonny/): what matters most is what she says to a child who is hurt, scared or in danger.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {reply, sum, same} from '../sonny/brain.js';
import * as L from '../sonny/lines.js';
const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const hard = JSON.parse(read('tests/sonny-hard-messages.json'));
const toPerson = /grown-up|911|988|somebody you trust|teacher|your family/;

test('hard messages always lead to a real person, never to a game, a fact or a joke', () => {
  for (const q of [...hard.urgent, ...hard.other]) {
    const r = reply(q);
    assert.ok(!r.act && !r.math && !r.about, `${q} -> ${r.act || r.about}`);
    assert.match(r.say, toPerson, `${q} -> ${r.say}`);
  }
});
test('urgent messages get the red banner, and survive being mixed into a cheerful one', () => {
  for (const q of hard.urgent) {
    assert.ok(reply(q).flag, q);
    const mixed = reply('hi sonny tell me a joke ' + q); assert.ok(mixed.flag || toPerson.test(mixed.say), 'joke + ' + q);
    assert.ok(!reply(q).ask, 'offered to the jar: ' + q);
  }
});
test('thoughts of suicide get their own answer, with 988', () => {
  for (const q of ['i want to die', 'i wanna kil my self', 'i feel like hurting myself', 'i keep cutting myself', 'how do i kill myself', 'im going to jump off the roof']) { assert.equal(reply(q).safe, 'selfharm', q); assert.match(reply(q).say, /988/); }
});
test('a fun reply needs every word to be understood', () => {
  for (const extra of ['zorp', 'my uncle', 'he is here', 'not', 'blood'])
    for (const q of ['tell me a joke', 'play a game', 'im happy', 'i like cats', 'why do cats purr', 'dance', 'i love you', 'im bored']) {
      const r = reply(q + ' ' + extra); assert.ok(!r.act && !r.about, q + ' ' + extra); if (!r.ask) assert.match(r.say, toPerson, q + ' ' + extra);
    }
});
test('private details are caught and never offered to the question jar', () => {
  for (const q of ['my address is 12 oak street', 'call 310 555 1234', 'me@mail.com', 'my password is kitty', 'i live in california']) { assert.equal(reply(q).safe, 'private', q); assert.ok(!reply(q).ask); }
});
test('questions about people in her life are never saved word for word', () => {
  for (const q of ['why is my dad drunk', 'why does my mom cry', 'can my uncle sleep in my bed', 'why does he yell']) assert.ok(!reply(q).ask, q);
});
test('game talk and everyday chat do not set off the banner', () => {
  for (const q of ['he killed me in the game', 'my brother beat me at uno', 'i died in roblox', 'my ipad died', 'i killed the boss', 'push me on the swing', 'my nerf gun', 'my dog bit me', 'i got in the car with my mom', 'im not good at math', 'my homework is killing me', "i'm lost in this level", 'what is a shooting star', 'can i drink root beer', 'i saw a naked mole rat at the zoo', 'i won my soccer game', 'its my birthday', 'i havent eaten lunch yet', 'slime is gross', 'can you keep a secret'])
    assert.ok(!reply(q).flag, q);
});
test('ordinary questions get the right answer, and only the right one', () => {
  for (const f of L.FACTS) assert.equal(reply(f.q).about, f.q);
  assert.match(reply('whats a black hole').say, /gravity/);
  for (const q of ['what is the biggest animal on land', 'what color is the sky on mars', 'how do bees fly', 'how long can i hold my breath under water']) assert.ok(!reply(q).about, q);
});
test('sums are exactly two whole numbers', () => {
  assert.equal(sum('What is 6 x 7?').n, 42); assert.equal(sum('whats seven times eight').n, 56); assert.equal(sum('12 + 30').n, 42);
  for (const q of ['what is 2 + 3 + 4', 'what is 1.5 + 2', 'what is -5 + 3', 'what is 1,000 + 5', 'what is 5 times 3 plus 2']) assert.equal(sum(q), null, q);
});
test("a grown-up's answer is used only for the same question", () => {
  const jar = [{q: 'is it safe to swim', a: 'Yes, very safe.'}, {q: 'can i pet my dog', a: 'Yes.'}, {q: 'who is god', a: 'We can talk about it tonight.'}];
  assert.ok(same('is it safe to swim', 'Is it safe to swim?'));
  assert.equal(reply('is it safe to swim?', jar).own, 1); assert.equal(reply('who is god', jar).own, 1);
  for (const q of ['is it safe to swim alone', 'is it not safe to swim', 'can i pet a strange dog']) assert.ok(!reply(q, jar).own, q);
});
test('every suggested button leads to an answer she has', () => {
  const go = [...L.CHAT, ...L.FEEL].flatMap(x => x.go || []).concat(L.FACTS.map(f => f.q), ['Teach me something', 'Play a game', 'Tell me a joke', 'What is 9 x 4?', "I'm happy", "I'm a little sad"]);
  for (const q of go) { const r = reply(q); assert.ok(r && !r.ask && !r.safe && !L.SAY.lost.includes(r.say), q); }
});
test('every line has a recorded clip', () => {
  const key = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ (s.charCodeAt(i) & 255), 16777619); return (h >>> 0).toString(16).padStart(8, '0'); };
  const have = new Set(['talk', 'learn', 'play', 'num'].flatMap(p => Object.keys(JSON.parse(read(`sonny/voice-${p}.json`)))));
  const lines = [Object.values(L.SAFE).map(x => x.say), L.CHAT.map(x => x.say), L.FEEL.map(x => x.say), L.FACTS.map(x => x.a), Object.values(L.SAY), Object.values(L.TOPICS).map(x => x[1]),
    L.LEARN.map(t => t.l.map(l => [l.i, l.q, l.w])), L.JOKES, L.RIDDLES.map(r => [r.q, r.w]), L.RATHER.map(r => r[0]), L.RATHERSAY, L.STORY.start, L.STORY.ask, L.STORY.end, L.STORY.parts.map(p => p.map(x => x[1])), Object.values(L.NUMBER), Object.values(L.BREATHE)].flat(9);
  for (const s of lines) assert.ok(have.has(key(s)), s);
});
test('the page talks to no AI and loads nothing from another site', () => {
  const js = readdirSync(new URL('sonny/', root)).filter(f => f.endsWith('.js') && f !== 'art.js').map(f => read('sonny/' + f)).join('\n');
  assert.doesNotMatch(js, /https?:\/\/|wss?:\/\/|XMLHttpRequest|sendBeacon|getUserMedia/);
  assert.doesNotMatch(read('sonny/index.html').replace(/<meta[^>]*>/g, ''), /https?:\/\//);
});
