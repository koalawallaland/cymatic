// The Connection: rules for the tunnel under Ford City Mall's parking lot, Chicago. REAL: the place and its dates (see FINDS).
// STORY: the exits, the lights over them, the hearing test and the slipping decades. The exits come from what people say
// they try in recurring mall dreams. You can wander for as long as you like and nothing runs out. Men walk the tunnel until you
// get out (fordcity-watch.js, KT 25 Dec 2026); the menu can send them home.
// Pure module: no DOM, so node can test it.
export const KEY = 'mw-connection';
export const ERAS = [
  { id: '2023', name: '2023', en: 'Most of the shutters are down.', zh: '鐵門大多拉下了。' },
  { id: '1988', name: '1988', en: 'The Connection.', zh: '改名「The Connection」那年。' },
  { id: '1970', name: '1970', en: 'Peacock Alley.', zh: '孔雀巷。' },
  { id: '1943', name: '1943', en: 'The engine plant.', zh: '飛機引擎工廠。' },
];
export const EXITS = [
  { id: 'sports',  en: 'the back of the sports store', zh: '運動用品店的後門' },
  { id: 'service', en: 'the hatch in the pipe tunnel', zh: '管線隧道的艙門' },
  { id: 'plant',   en: 'behind the potted plant',      zh: '盆栽後面' },
  { id: 'stairs',  en: 'the parking-lot stairs',       zh: '通往停車場的樓梯' },
];
export const BEEPS = 5;
const roll = seed => { let s = (seed | 0) + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return [((t ^ t >>> 14) >>> 0) / 4294967296, s]; };
function deal(s) { // which exit is real this time, how many lights each one has, and which ear each beep is in
  let r; const next = () => { [r, s.seed] = roll(s.seed); return r; };
  const n = [1, 2, 3, 4]; for (let i = 3; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [n[i], n[j]] = [n[j], n[i]]; }
  s.lights = Object.fromEntries(EXITS.map((e, i) => [e.id, n[i]])); s.answer = EXITS[Math.floor(next() * 4)].id;
  s.ears = Array.from({ length: BEEPS }, () => next() < .5 ? 'L' : 'R'); if (new Set(s.ears).size < 2) s.ears[2] = s.ears[2] === 'L' ? 'R' : 'L';
  s.beep = 0; s.tested = false; return s;
}
export function start(seed = Date.now() & 0x7fffffff) { return deal({ v: 1, seed, step: 'in', era: 0, seen: ['2023'], tries: 0, finds: [], intel: [], men: true, t: 0 }); }
export function load(store) {
  try {
    const s = JSON.parse(store?.getItem?.(KEY) || 'null'); if (!s || s.v !== 1 || !['in', 'out'].includes(s.step) || !Number.isFinite(s.seed)) return start();
    s.era = ERAS[s.era] ? s.era : 0; s.seen = ERAS.map(e => e.id).filter(i => Array.isArray(s.seen) && s.seen.includes(i) || i === ERAS[s.era].id);
    s.finds = Array.isArray(s.finds) ? [...new Set(s.finds.filter(i => FINDS.some(f => f.id === i)))] : []; s.intel = Array.isArray(s.intel) ? s.intel.filter(i => typeof i === 'string') : []; s.men = s.men !== false; s.tries = Math.max(0, s.tries | 0); s.t = Number.isFinite(s.t) ? s.t : 0;
    const ok = EXITS.every(e => s.lights?.[e.id] >= 1 && s.lights[e.id] <= 4) && new Set(Object.values(s.lights)).size === 4 && EXITS.some(e => e.id === s.answer) && s.ears?.length === BEEPS && s.ears.every(e => e === 'L' || e === 'R');
    if (!ok) deal(s); s.beep = Math.min(BEEPS, Math.max(0, s.beep | 0)); s.tested = s.beep === BEEPS; return s;
  } catch { return start(); }
}
export function save(store, s) { try { store?.setItem?.(KEY, JSON.stringify(s)); } catch {} }
// The hearing test: say which ear. A wrong ear just plays it again.
export function hear(s, ear) { if (s.tested) return 'done'; if (s.ears[s.beep] !== ear) return 'again'; s.beep++; if (s.beep === BEEPS) { s.tested = true; return 'done'; } return 'ok'; }
export const clue = s => s.lights[s.answer];
// Try a way out. Right: you're outside. Wrong: the top of the escalator, another decade, and everything dealt again.
export function leave(s, id) {
  if (!EXITS.some(e => e.id === id)) return { type: 'none' }; if (s.step === 'out') return { type: 'out', again: true };
  if (id === s.answer) { s.step = 'out'; s.seen = ERAS.map(e => e.id); return { type: 'out' }; }
  s.tries++; visit(s, (s.era + 1) % ERAS.length, true); deal(s); return { type: 'back', era: ERAS[s.era] };
}
// Free travel between decades, once you've been out.
export function visit(s, i, force) { if (!ERAS[i] || (!force && s.step !== 'out')) return false; s.era = i; if (!s.seen.includes(ERAS[i].id)) s.seen.push(ERAS[i].id); return true; }
export function goal(s) {
  if (s.step === 'out') return { en: 'You got out. Go anywhere, any decade.', zh: '你出來了。想去哪個年代都可以。' };
  if (s.tested) { const n = clue(s); return { en: `Find the exit with ${['', 'one light', 'two lights', 'three lights', 'four lights'][n]}.`, zh: `找到亮著${['', '一', '兩', '三', '四'][n]}盞燈的出口。` }; }
  return { en: 'Find the way out. The headphones might help.', zh: '找到出口。耳機也許有幫助。' };
}
const W = 'https://en.wikipedia.org/wiki/Ford_City_Mall', NBC = 'https://www.nbcnews.com/id/wbna6821485', MH = 'https://mall-hall-of-fame.blogspot.com/2010/03/ford-city-mall-south-cicero-avenue-and.html', DR = 'https://drloihjournal.blogspot.com/2023/06/ford-city-center-chicago-illinois.html', MA = 'https://mallsofamerica.blogspot.com/2005/06/ford-city-shopping-center.html';
// Eight brass plaques. Real dates, each with its source, checked 2026-12-26.
export const FINDS = [
  { id: 'plant',  date: '1942', en: 'This was a war plant before it was a mall. It built engines for B-29 bombers, and about 17,000 people worked here.', zh: '這裡在變成商場之前是戰時工廠，製造 B-29 轟炸機的引擎，約有一萬七千人在此工作。', url: DR },
  { id: 'tucker', date: '1940s', en: 'After the war, Preston Tucker used the building for his car company.', zh: '戰後，普雷斯頓·塔克用這棟建築經營他的汽車公司。', url: MA },
  { id: 'open',   date: '1965', en: 'The plant was cut in two, and the halves opened as Ford City. This tunnel is the old basement between them.', zh: '工廠被切成兩半，改成「福特城」開幕。這條隧道就是兩半之間原本的地下室。', url: W },
  { id: 'alley',  date: 'SEPTEMBER 1970', en: 'The basement opened as Peacock Alley, an underground street of small shops.', zh: '地下室以「孔雀巷」之名開幕，是一條小店林立的地下街。', url: MH },
  { id: 'name',   date: '1988', en: 'A renovation began in January. The tunnel got new shops and a new name: The Connection.', zh: '一月開始整修。隧道換上新店，也有了新名字：The Connection。', url: MH },
  { id: 'blast',  date: '12 JANUARY 2005', en: 'Natural gas exploded in the parking lot overhead. It overturned cars and hurt ten people.', zh: '頭頂的停車場發生天然氣爆炸，掀翻車輛，造成十人受傷。', url: NBC },
  { id: 'closed', date: 'SUMMER 2012', en: 'The mall closed part of the tunnel and moved the shops upstairs.', zh: '商場關閉了部分隧道，把店家搬到樓上。', url: W },
  { id: 'end',    date: 'JUNE 2026', en: 'A court ordered the whole mall closed, and it shut for good.', zh: '法院下令整座商場關閉，它從此永久停業。', url: W },
];
export function find(s, id) { if (!FINDS.some(f => f.id === id) || s.finds.includes(id)) return null; s.finds.push(id); return s.finds.length === FINDS.length ? 'all' : 'new'; }
