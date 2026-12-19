// The Council Room's fourth sitting: remote viewing. Rules only, so it can be tested without a page. Screen: edelweiss-view.js.
// The shape of a real session: a target is sealed at random before you start, you sketch and answer a few plain questions,
// and only then is it shown. The score is honest: your answers are checked against every target, so a hit can be compared
// with what luck alone would give. Nothing here claims that remote viewing works or that it doesn't.
// Targets are KT's own photographs from Jiufen, Taiwan (already on her tea-qi field note, 14 Dec 2026).
export const KEY = 'mw-edelweiss-views', MAX = 200;
export const DESCRIPTORS = [   // [ph] wording for Astra
  { id: 'day', q: 'Daylight', zh: '白天' }, { id: 'water', q: 'Water', zh: '水' }, { id: 'people', q: 'Many people', zh: '很多人' },
  { id: 'red', q: 'A warm red glow', zh: '溫暖的紅光' }, { id: 'smoke', q: 'Smoke or incense', zh: '煙或香' }, { id: 'close', q: 'Something up close', zh: '近處的東西' },
  { id: 'far', q: 'A far view', zh: '遠景' }, { id: 'glass', q: 'Glass', zh: '玻璃' },
];
const IMG = '../fieldnotes/tea-qi/jiufen/';
export const TARGETS = [   // tags: 1 = present. Every target differs from every other in at least one answer.
  { id: 'dragon', img: IMG + 'dragon-detail.webp', en: 'Dragon detail', zh: '龍形細節', tags: { smoke: 1, close: 1 } },
  { id: 'hill', img: IMG + 'hill-at-night.webp', en: 'The hill at night', zh: '夜裡的山城', tags: { far: 1 } },
  { id: 'incense', img: IMG + 'incense-and-window.webp', en: 'Incense and light', zh: '香火與光', tags: { smoke: 1, close: 1, glass: 1 } },
  { id: 'passage', img: IMG + 'lantern-passage.webp', en: 'Under the lanterns', zh: '燈籠巷弄', tags: { red: 1 } },
  { id: 'street', img: IMG + 'lantern-street.webp', en: 'Lantern street', zh: '燈籠老街', tags: { red: 1, people: 1 } },
  { id: 'teahouse', img: IMG + 'lantern-teahouse.webp', en: 'Teahouse at night', zh: '夜裡的茶樓', tags: { red: 1, people: 1, far: 1 } },
  { id: 'tea', img: IMG + 'morning-tea.webp', en: 'Morning tea', zh: '早晨的茶', tags: { day: 1, water: 1, far: 1 } },
  { id: 'bath', img: IMG + 'rippling-water.webp', en: 'Rippling water', zh: '漣漪', tags: { day: 1, water: 1, close: 1, glass: 1 } },
];
const pick = n => { try { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] % n; } catch { return Math.floor(Math.random() * n); } };
// Seal a target: chosen now, at random, before anything is drawn or answered. The coordinate is only a label for the session.
export function seal(rand = pick) { const t = TARGETS[rand(TARGETS.length)].id, c = String(1000 + rand(9000)) + '-' + String(1000 + rand(9000)); return { target: t, coord: c, at: Date.now() }; }
// answers: { id: true | false } for the questions answered; anything left out is "not sure" and isn't counted.
export function match(answers, t) { let hit = 0, n = 0; for (const d of DESCRIPTORS) { if (typeof answers[d.id] !== 'boolean') continue; n++; if (answers[d.id] === !!t.tags[d.id]) hit++; } return { hit, n }; }
// Where the real target places among all targets for these answers. 1 = best. Ties share the average place.
export function rank(answers, id) {
  const mine = match(answers, TARGETS.find(t => t.id === id)).hit; let above = 0, tied = 0;
  for (const t of TARGETS) { if (t.id === id) continue; const h = match(answers, t).hit; if (h > mine) above++; else if (h === mine) tied++; }
  return 1 + above + tied / 2;
}
export const average = answers => TARGETS.reduce((s, t) => s + match(answers, t).hit, 0) / TARGETS.length;
export function judge(sealed, answers) { const t = TARGETS.find(x => x.id === sealed.target), m = match(answers, t), r = rank(answers, t.id); return { target: t, ...m, rank: r, first: r === 1, average: +average(answers).toFixed(2) }; }
// Over many sessions: how often the real target came first, against how often luck would put it there (1 in 8).
export function summary(views) {
  const n = views.length, firsts = views.filter(v => v.rank === 1).length, mean = n ? views.reduce((s, v) => s + v.rank, 0) / n : 0;
  return { n, firsts, expected: +(n / TARGETS.length).toFixed(1), mean: +mean.toFixed(2), chanceMean: (TARGETS.length + 1) / 2 };
}
export function load(store = globalThis.localStorage) { let v = null; try { v = JSON.parse(store?.getItem(KEY)); } catch { v = null; }
  return Array.isArray(v) ? v.filter(x => x && TARGETS.some(t => t.id === x.target) && typeof x.rank === 'number' && x.rank >= 1 && x.rank <= TARGETS.length).slice(-MAX) : []; }
export function record(views, sealed, answers, store = globalThis.localStorage) { const j = judge(sealed, answers), row = { at: sealed.at, coord: sealed.coord, target: sealed.target, hit: j.hit, n: j.n, rank: j.rank, answers };
  const next = [...views, row].slice(-MAX); try { store?.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ } return [next, j]; }
