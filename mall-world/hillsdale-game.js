// The Receiving Level: rules for the CIA "backrooms" under Hillsdale Shopping Center, San Mateo.
// REAL: a remote-viewing target sheet in the CIA's STARGATE collection (CIA-RDP96-00789R000500020001-4) names the
// underground shipping and receiving area under Hillsdale Shopping Mall as a target: a long underground drive lined on
// both sides with lighted loading docks, its entrance and exit in a parking lot. STORY: the drive does not end until you
// have perceived it the way the sheet does. Pure module: no DOM, so node can test it.

export const KEY = 'mw-hillsdale';
export const DOC = {
  id: 'CIA-RDP96-00789R000500020001-4',
  collection: 'STARGATE (CIA CREST)',
  url: 'https://www.cia.gov/readingroom/document/cia-rdp96-00789r000500020001-4',
  released: '2000',
};
export const ORIGIN = { lat: 37.53758, lon: -122.30031 }; // OSM centroid of Hillsdale Shopping Center, San Mateo

// The drive. Lengths in metres; z runs along the drive.
export const DRIVE = { y: -6.2, width: 9, len: 144, dockEvery: 12, platform: 1.25 };
export const DOCKS_PER_SIDE = Math.floor(DRIVE.len / DRIVE.dockEvery);
export const PER_LOOP = DOCKS_PER_SIDE * 2;

// What the sheet says is there. Each one is perceived by looking at its thing in the drive for a moment.
export const IMPRESSIONS = [
  { id: 'long',     word: 'LONG',        line: 'A long drive, longer than it should be.',              zh: '一條很長的車道，比應有的更長。', look: 'end' },
  { id: 'lit',      word: 'LIT DOCKS',   line: 'Lighted loading docks, both sides.',                    zh: '兩側都是亮著燈的卸貨平台。',     look: 'dock' },
  { id: 'pipes',    word: 'PIPES',       line: 'Pipes along the ceiling.',                              zh: '天花板上的管線。',               look: 'pipes' },
  { id: 'concrete', word: 'GRAY',        line: 'Gray concrete. Some of the curbs are painted.',         zh: '灰色混凝土，有些路緣塗了漆。',   look: 'curb' },
  { id: 'pillars',  word: 'PILLARS',     line: 'Pillars holding up the weight of the mall.',            zh: '撐起整座商場重量的柱子。',       look: 'pillar' },
  { id: 'trucks',   word: 'TRUCKS',      line: 'Trucks backed in. A forklift.',                         zh: '倒車停靠的卡車，一台堆高機。',   look: 'truck' },
  { id: 'cool',     word: 'COOLER',      line: 'Cooler and darker than outside.',                       zh: '比外面更涼、更暗。',             look: 'below' },
];
export const NEED = IMPRESSIONS.length;
export const DWELL = 0.9; // seconds of looking before an impression lands

export const STEPS = ['lot', 'drive', 'mall', 'directory', 'done'];
export const GOALS = {
  lot:       { en: 'Find the way down. It is in the parking lot.',             zh: '找到往下的路，就在停車場裡。' },
  drive:     { en: 'Perceive the drive. Look at what the sheet describes.',     zh: '感知這條車道，看著目標單描述的東西。' },
  exit:      { en: 'Something opened at the far end. Go up.',                   zh: '盡頭有什麼打開了，往上走。' },
  mall:      { en: 'You are in the mall after closing. Find the directory.',    zh: '打烊後的商場。找到樓層指南。' },
  directory: { en: 'Read the directory.',                                       zh: '看樓層指南。' },
  done:      { en: 'Feedback. The target was real.',                            zh: '回饋：目標是真的。' },
};

export function start() {
  return { v: 1, step: 'lot', got: [], loops: 0, dockBase: 1, seen: {}, coins: 0, doors: [], drove: false, t: 0, done: false };
}

export function load(store) {
  try {
    const s = JSON.parse(store?.getItem?.(KEY) || 'null');
    if (!s || s.v !== 1 || !STEPS.includes(s.step)) return start();
    const ok = new Set(IMPRESSIONS.map(i => i.id));
    s.got = Array.isArray(s.got) ? [...new Set(s.got.filter(id => ok.has(id)))] : [];
    s.loops = Math.max(0, s.loops | 0); s.dockBase = 1 + s.loops * PER_LOOP;
    s.seen = s.seen && typeof s.seen === 'object' ? s.seen : {}; s.coins = Math.max(0, s.coins | 0);
    s.doors = Array.isArray(s.doors) ? s.doors.filter(n => Number.isInteger(n)).slice(0, 64) : [];
    // a run saved as finished before the drive was perceived (the early-directory bug) goes back to the drive
    if ((s.step === 'done' || s.step === 'directory') && !open(s)) { s.step = s.got.length || s.drove ? 'drive' : 'lot'; s.done = false; }
    return s;
  } catch { return start(); }
}
export function save(store, s) { try { store?.setItem?.(KEY, JSON.stringify(s)); } catch {} }

export const open = s => s.got.length >= NEED;
export function goal(s) { if (s.step === 'drive' && open(s)) return GOALS.exit; return GOALS[s.step]; }

// Look at things. `looking` is the id of what the view centre rests on (or null); returns events.
export function perceive(s, looking, dt) {
  const ev = [];
  if (s.step !== 'drive') return ev;
  for (const k of Object.keys(s.seen)) if (k !== looking) s.seen[k] = Math.max(0, s.seen[k] - dt * 2);
  const imp = IMPRESSIONS.find(i => i.look === looking && !s.got.includes(i.id));
  if (!imp) return ev;
  s.seen[looking] = (s.seen[looking] || 0) + dt;
  if (s.seen[looking] >= DWELL) {
    s.got.push(imp.id); delete s.seen[looking];
    ev.push({ type: 'impression', imp, n: s.got.length });
    if (open(s)) ev.push({ type: 'open' });
  }
  return ev;
}
export function progress(s, looking) {
  const imp = IMPRESSIONS.find(i => i.look === looking && !s.got.includes(i.id));
  return imp ? Math.min(1, (s.seen[looking] || 0) / DWELL) : 0;
}

// Reaching the far end before the drive is perceived loops you back to its start, and the dock numbers keep counting.
export function reachEnd(s) {
  if (s.step !== 'drive') return { type: 'none' };
  if (open(s)) return { type: 'exit' };
  s.loops++; s.dockBase = 1 + s.loops * PER_LOOP;
  return { type: 'loop', loops: s.loops, first: s.dockBase };
}
// Dock number for side (0 west, 1 east) and index along the drive.
export const dockNo = (s, side, i) => s.dockBase + i * 2 + side;

export function enter(s, where) {
  const order = { lot: 0, drive: 1, mall: 2, directory: 3, done: 4 };
  if (order[where] > order[s.step]) s.step = where;
  return s.step;
}

export function finish(s) { s.step = 'done'; s.done = true; return summary(s); }

// Reading the directory ends the run only once the drive has been perceived; before that it is an early look that
// changes nothing (Astra's catch on issue #5: an early read used to save a finished run with 0 of 7).
export function readDirectory(s) {
  if (!open(s)) return { early: true, found: s.got.length };
  enter(s, 'directory'); return { early: false, ...finish(s) };
}
export const EARLY = {
  en: f => `Receiving is downstairs. You have ${f} of ${IMPRESSIONS.length} impressions. Take the parking lot ramp down and look around on foot.`,
  zh: f => `收貨區在樓下。你找到了 ${f} / ${IMPRESSIONS.length} 個印象。從停車場的坡道走下去，下車四處看看。`,
};

export function summary(s) {
  return {
    target: 'Underground shipping and receiving, Hillsdale Shopping Center, San Mateo',
    doc: DOC.id,
    impressions: s.got.map(id => IMPRESSIONS.find(i => i.id === id).word),
    loops: s.loops,
    coins: s.coins,
    text: `Receiving Level: ${s.got.length}/${NEED} impressions, ${s.loops} loop${s.loops === 1 ? '' : 's'} of the drive. Target ${DOC.id}.`,
  };
}

// Local metres from the mall's centroid (x east, z south) to latitude and longitude, for the HUD readout.
export function toLatLon(x, z) {
  const my = 110574, mx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
  return { lat: ORIGIN.lat - z / my, lon: ORIGIN.lon + x / mx };
}
export const fmtLL = ({ lat, lon }) => `${Math.abs(lat).toFixed(5)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(5)}°${lon >= 0 ? 'E' : 'W'}`;
