// The Edelweiss Parlor: rules. No page, no drawing, no sound, so it can be tested on its own. Screen: edelweiss.js.
// A parlor behind the Pendulum Room that the W4TCHERS painted over. Three sittings. In each one you rest your hand on the
// Psychorette (a little trolley on a rail of letters) and let it spell a word, then let a pen draw until a plate appears.
// The rule both times is the same: hold still. If your hand pushes, the trolley or the pen goes wrong. That is the real
// lesson (the ideomotor effect: small movements you don't notice making). What the trolley spells is STORY.
// Words marked [ph] are Claude's placeholders for Astra.
export const KEY = 'mw-edelweiss';
export const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÅÄÖ'];   // a Swedish board, as in Stockholm in the 1890s
export const DWELL = 1.1, SPEED = 2.4, PULL = 2.6, NEAR = .16, PUSH = 240, KICK = 1.6, DRAW = 6.5, BLOT = .12;
export const SITTINGS = [   // [ph] the three words, the plates they leave, and what the notebook says
  { word: 'LISTEN', zh: '聽', mode: { m: 2, n: 3 }, hue: 'lilac', page: 'They asked us to listen before we asked anything.', pageZh: '他們要我們先聽，再問。' },
  { word: 'DRAW', zh: '畫', mode: { m: 3, n: 5 }, hue: 'mint', page: 'The hand knew the shape before the eye did.', pageZh: '手比眼睛先知道形狀。' },
  { word: 'KEEP', zh: '留', mode: { m: 4, n: 7 }, hue: 'amber', page: 'Write it down. What is written cannot be painted over.', pageZh: '寫下來。寫下的東西塗不掉。' },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), letterAt = (word, i) => LETTERS.indexOf(word[i]);

export const start = () => ({ sit: 0, stage: 'board', pos: LETTERS.length / 2, got: 0, dwell: 0, ink: 0, pages: [], slips: 0, blots: 0, done: false, mute: false });
export function load(store = globalThis.localStorage) {
  let s = null; try { s = JSON.parse(store?.getItem(KEY)); } catch { s = null; }
  const b = start(); if (!s || typeof s !== 'object' || Array.isArray(s)) return b;
  const pages = Array.isArray(s.pages) ? s.pages.filter(p => p && SITTINGS.some(t => t.word === p.word)).slice(0, 3) : [];
  const sit = clamp(Number.isInteger(s.sit) ? s.sit : pages.length, 0, 3), done = sit >= 3;
  const word = SITTINGS[Math.min(sit, 2)].word, got = clamp(Number.isInteger(s.got) ? s.got : 0, 0, word.length);
  const drawing = !done && s.stage === 'draw';   // a half-drawn page starts its drawing again; a half-spelled word keeps its letters
  return { ...b, sit, pages, done, mute: !!s.mute, stage: done ? 'done' : drawing ? 'draw' : 'board', got: drawing ? word.length : got < word.length ? got : 0 };
}
export function save(s, store = globalThis.localStorage) { try { store?.setItem(KEY, JSON.stringify({ sit: s.sit, stage: s.stage, got: s.got, pages: s.pages, mute: s.mute })); } catch { /* private mode: play on */ } }
export const sitting = s => SITTINGS[Math.min(s.sit, 2)];
export const target = s => s.stage === 'board' ? letterAt(sitting(s).word, s.got) : -1;
export const spelled = s => sitting(s).word.slice(0, s.got);

// One step on the board. held: a hand (or a key) is on the trolley. push: how fast the hand is moving, in px per second.
// Returns [state, events]. Events: 'cross' (rolled past a letter), 'push' (your hand moved it), 'letter', 'word'.
export function board(s, dt, { held = false, push = 0 } = {}) {
  if (s.stage !== 'board' || !held) return [{ ...s, dwell: 0 }, []];
  const ev = [], t = target(s), was = Math.round(s.pos); let pos = s.pos, dwell = s.dwell, got = s.got, slips = s.slips;
  if (push > PUSH) { pos = clamp(pos + (pos < t ? -KICK : KICK), 0, LETTERS.length - 1); dwell = 0; slips++; ev.push({ e: 'push' }); }
  else { pos += clamp((t - pos) * PULL, -SPEED, SPEED) * dt; if (Math.abs(t - pos) < NEAR) { pos = t; dwell += dt; } else dwell = 0; }
  if (Math.round(pos) !== was) ev.push({ e: 'cross', at: Math.round(pos) });
  let stage = s.stage;
  if (dwell >= DWELL) { got++; dwell = 0; ev.push({ e: 'letter', ch: LETTERS[t], got }); if (got >= sitting(s).word.length) { stage = 'draw'; ev.push({ e: 'word', word: sitting(s).word }); } }
  return [{ ...s, pos, dwell, got, slips, stage, ink: stage === 'draw' ? 0 : s.ink }, ev];
}

// One step at the notebook. Holding still lets the pen draw; a moving hand blots the page and takes a little back.
// Events: 'blot', 'plate' (the drawing is finished and the plate appears; a page is written).
export function draw(s, dt, { held = false, push = 0 } = {}) {
  if (s.stage !== 'draw' || !held) return [s, []];
  if (push > PUSH) return [{ ...s, ink: Math.max(0, s.ink - BLOT), blots: s.blots + 1 }, [{ e: 'blot' }]];
  const ink = Math.min(1, s.ink + dt / DRAW); if (ink < 1) return [{ ...s, ink }, []];
  const t = sitting(s), pages = [...s.pages, { word: t.word }], sit = s.sit + 1, done = sit >= 3;
  return [{ ...s, ink: 0, pages, sit, done, stage: done ? 'done' : 'board', got: 0, dwell: 0, pos: LETTERS.length / 2 }, [{ e: 'plate', word: t.word, sit: s.sit, done }]];
}
export const step = (s, dt, hand) => s.stage === 'draw' ? draw(s, dt, hand) : board(s, dt, hand);
// For the cyberdeck's `log`: what the notebook can prove you did, read from the save without loading this page.
export function logLines(store = globalThis.localStorage) { const s = load(store), n = s.pages.length; if (!n) return [];
  let views = 0; try { const v = JSON.parse(store?.getItem('mw-edelweiss-views')); views = Array.isArray(v) ? v.length : 0; } catch { views = 0; }
  return [`You sat with the Edelweiss circle ${n === 1 ? 'once' : n === 2 ? 'twice' : 'three times'}.`, ...(s.done ? ['Your notebook reads: Listen. Draw. Keep.'] : []), ...(views ? [`Remote viewing sessions logged: ${views}.`] : [])]; }
