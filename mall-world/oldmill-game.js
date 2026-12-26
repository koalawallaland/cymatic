// The Old Mill: rules for the second real remote-viewing target in Mall World, a two-storey mall in Mountain View with a
// creek inside it (opened 1975-76, demolished 1994). REAL: SRI's report CIA-RDP96-00788R001300040001-4, pages 35-38,
// describes a July 1977 trial with a viewer in a submersible on the sea floor. The report credits seven impressions to the
// drawing. The viewer's own notes also say it "could be the city hall", which it wasn't.
// The player perceives the seven, is handed the eighth, and has to strike out the one the record contradicts.
// Pure module: no DOM, so node can test it.
import { clean } from './oldmill-files.js?v=1';
export const KEY = 'mw-oldmill';
export const DOC = {
  id: 'CIA-RDP96-00788R001300040001-4', pages: '35-38',
  url: 'https://archive.org/details/cia-readingroom-document-cia-rdp96-00788r001300040001-4/page/n27/mode/1up',
};
export const ORIGIN = { lat: 37.405569, lon: -122.10693 };  // measured from the 1980 aerial against OpenStreetMap
export const AXIS = 32.94 * Math.PI / 180;                  // the building's long axis, from east toward south

// The seven, in the report's words. `how` is what the player does: look at a thing, or walk the whole ring.
export const IMPRESSIONS = [
  { id: 'floor',    word: 'FLAT STONE FLOORING', hint: 'Look down.',                          zhWord: '平坦的石板地', zh: '往下看。',             look: 'below' },
  { id: 'walls',    word: 'WALLS',               hint: 'Find the stone tower.',               zhWord: '牆',           zh: '找到石塔。',           look: 'tower' },
  { id: 'pool',     word: 'SMALL POOL',          hint: 'Follow the creek to where it ends.',  zhWord: '小水池',       zh: '沿著小溪走到盡頭。',   look: 'pool' },
  { id: 'walk',     word: 'REDDISH STONE WALK',  hint: 'Look along the walkway.',             zhWord: '紅色的石板路', zh: '順著走道看過去。',     look: 'along' },
  { id: 'doors',    word: 'LARGE DOORS',         hint: 'Go to one of the corners.',           zhWord: '大門',         zh: '走到其中一個角落。',   look: 'door' },
  { id: 'around',   word: 'WALKING AROUND',      hint: 'Walk all the way round the creek.',   zhWord: '繞著走',       zh: '繞小溪走完一圈。',     how: 'lap' },
  { id: 'enclosed', word: 'AN ENCLOSED SPACE',   hint: 'Look up.',                            zhWord: '封閉的空間',   zh: '往上看。',             look: 'above' },
];
export const WRONG = { id: 'cityhall', word: 'COULD BE THE CITY HALL', zhWord: '可能是市政廳' };
export const NEED = IMPRESSIONS.length;
export const DWELL = .9;
export const STEPS = ['mall', 'record', 'done'];
export const GOALS = {
  mall:   { en: 'What does this place feel like? Find all seven.', zh: '這個地方是什麼感覺？找出七個印象。' },
  record: { en: 'One of these isn’t right. Check the directory.',  zh: '有一個不對。去看樓層指南。' },
  done:   { en: 'The record held.',                               zh: '紀錄沒有變。' },
};

export function start() { return { v: 1, step: 'mall', got: [], lap: [], seen: {}, misses: 0, coins: 0, files: [], t: 0, done: false }; }
export function load(store) {
  try {
    const s = JSON.parse(store?.getItem?.(KEY) || 'null');
    if (!s || s.v !== 1 || !STEPS.includes(s.step)) return start();
    const ok = new Set(IMPRESSIONS.map(i => i.id));
    s.got = Array.isArray(s.got) ? [...new Set(s.got.filter(id => ok.has(id)))] : [];
    s.lap = Array.isArray(s.lap) ? [...new Set(s.lap.filter(q => [0, 1, 2, 3].includes(q)))] : [];
    s.seen = {}; s.files = clean(s.files); s.misses = Math.max(0, s.misses | 0); s.coins = Math.max(0, s.coins | 0); s.t = Number.isFinite(s.t) ? s.t : 0;
    if (s.got.length < NEED) { s.step = 'mall'; s.done = false; } else if (s.step === 'mall') s.step = 'record';
    s.done = s.step === 'done';
    return s;
  } catch { return start(); }
}
export function save(store, s) { try { store?.setItem?.(KEY, JSON.stringify({ ...s, seen: {} })); } catch {} }

export const open = s => s.got.length >= NEED;
export const goal = s => GOALS[s.step];
// The next thing worth trying, so nobody gets stuck: the first impression still missing.
export const nextHint = s => IMPRESSIONS.find(i => !s.got.includes(i.id)) || null;

function land(s, imp) {
  s.got.push(imp.id); delete s.seen[imp.look];
  const ev = [{ type: 'impression', imp, n: s.got.length }];
  if (open(s)) { s.step = 'record'; ev.push({ type: 'eighth', imp: WRONG }); }
  return ev;
}
// `looking` is what the view rests on (or null).
export function perceive(s, looking, dt) {
  if (s.step !== 'mall') return [];
  for (const k of Object.keys(s.seen)) if (k !== looking) { s.seen[k] -= dt * 2; if (s.seen[k] <= 0) delete s.seen[k]; }
  const imp = looking && IMPRESSIONS.find(i => i.look === looking && !s.got.includes(i.id));
  if (!imp) return [];
  s.seen[looking] = (s.seen[looking] || 0) + dt;
  return s.seen[looking] >= DWELL ? land(s, imp) : [];
}
export function progress(s, looking) {
  const imp = looking && IMPRESSIONS.find(i => i.look === looking && !s.got.includes(i.id));
  return imp ? Math.min(1, (s.seen[looking] || 0) / DWELL) : 0;
}
// Which side of the creek the walkway position is on: 0 south-west, 1 south-east, 2 north-east, 3 north-west; null off the ring.
export function side(u, v, V = [-32, -9.5, 32, 9.5]) {
  if (u > V[2]) return 1; if (u < V[0]) return 3; if (v > V[3]) return 0; if (v < V[1]) return 2; return null;
}
export function walkRing(s, q) {
  if (s.step !== 'mall' || q === null || s.lap.includes(q) || s.got.includes('around')) return [];
  s.lap.push(q);
  return s.lap.length === 4 ? land(s, IMPRESSIONS.find(i => i.id === 'around')) : [];
}
// At the directory: strike out the impression the record contradicts.
export function strike(s, id) {
  if (s.step !== 'record') return { type: 'none' };
  if (id === WRONG.id) { s.step = 'done'; s.done = true; return { type: 'right', ...summary(s) }; }
  if (!IMPRESSIONS.some(i => i.id === id)) return { type: 'none' };
  s.misses++; return { type: 'held', id };
}
export function summary(s) {
  return { doc: DOC.id, impressions: IMPRESSIONS.filter(i => s.got.includes(i.id)).map(i => i.word), misses: s.misses,
    text: `The Old Mill: ${s.got.length}/${NEED} impressions, struck out "${WRONG.word.toLowerCase()}"${s.misses ? ` after ${s.misses} wrong` : ''}. Target ${DOC.id}, pages ${DOC.pages}.` };
}
// Building metres (u along, v across) to latitude and longitude.
export function toLatLon(u, v) {
  const x = u * Math.cos(AXIS) - v * Math.sin(AXIS), z = u * Math.sin(AXIS) + v * Math.cos(AXIS);
  return { lat: ORIGIN.lat - z / 110990, lon: ORIGIN.lon + x / (111320 * Math.cos(ORIGIN.lat * Math.PI / 180)) };
}
export const fmtLL = ({ lat, lon }) => `${lat.toFixed(5)}°N ${Math.abs(lon).toFixed(5)}°W`;
