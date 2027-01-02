// Mall World's shared state: one place every page can ask "where is KT in the game?" and one meter they all move.
//
// Mall World has grown into many pages, each with its own save (43 `mw-*` keys and `mallworld-progress`). This file
// does NOT move or rewrite those saves: it reads them where they are (read-through), and keeps a single shared save
// of its own, `mw-world`, for what no page owned before:
//   - Seen: the W4TCHERS' wanted level, 0 to 100. Noclipping, getting hit and getting caught raise it; blinding cameras,
//     perceiving and reading what is really there lower it. It cools by itself while you are away.
//   - an inventory shared across pages, and a few flags.
// No three.js and no DOM, so node tests run it. The HUD that shows it is mw-hud.js.

export const KEY = 'mw-world';
// Six levels, named by Astra (KT, 19 Dec).
export const TIERS = [[0, 'Unobserved'], [20, 'Trace detected'], [40, 'Pattern recognized'], [60, 'Presence registered'], [80, 'You are remembered'], [100, 'It knows you']];
export const COOL_PER_MIN = 1;            // Seen lost per real minute
// How much each thing moves Seen. Positive: the W4TCHERS notice. Negative: you slip out of the model.
export const SEEN = {
  noclip: 8, caught: 25, hurtInChase: 4, speeding: .6 /* per second over 25 m/s */, receipt: 1,
  camBlind: -3, perceive: -5, readArt: -3, exit: -10, chaseCleared: -15, directory: -8,
};
const LOG = 12;

export function fresh(now = Date.now()) { return { v: 1, seen: 0, at: now, inv: {}, flags: {}, log: [] }; }
// Rounded, like the number the panel shows, so the pop-up, the bars and the panel always agree.
export function tierOf(seen) { let t = TIERS[0]; seen = Math.round(seen); for (const x of TIERS) if (seen >= x[0]) t = x; return { at: t[0], name: t[1], index: TIERS.indexOf(t) }; }

// Read the shared save, cooling Seen for the time since it was last written.
export function load(store, now = Date.now()) {
  let s; try { s = JSON.parse(store?.getItem(KEY) || 'null'); } catch { s = null; }
  if (!s || s.v !== 1) return fresh(now);
  const out = { ...fresh(now), ...s, inv: s.inv && typeof s.inv === 'object' ? s.inv : {}, flags: s.flags && typeof s.flags === 'object' ? s.flags : {}, log: Array.isArray(s.log) ? s.log.slice(-LOG) : [] };
  out.seen = clamp(+out.seen || 0); const mins = Math.max(0, (now - (Number.isFinite(+s.at) ? +s.at : now)) / 60000); out.seen = clamp(out.seen - mins * COOL_PER_MIN); out.at = now;
  return out;
}
export function save(store, s, now = Date.now()) { s.at = now; try { store?.setItem(KEY, JSON.stringify(s)); } catch {} return s; }
const clamp = v => Math.max(0, Math.min(100, v));

// Move Seen by n (a number, or a key of SEEN). Returns what changed, including a tier change if there was one.
export function bump(s, n, why = '', now = Date.now()) {
  const d = typeof n === 'string' ? SEEN[n] ?? 0 : +n || 0, before = tierOf(s.seen);
  s.seen = clamp(s.seen + d); const after = tierOf(s.seen);
  if (d) { s.log.push({ t: now, d: Math.round(d * 10) / 10, why: String(why || n).slice(0, 80) }); s.log = s.log.slice(-LOG); }
  return { seen: s.seen, d, tier: after, rose: after.index > before.index, fell: after.index < before.index };
}
export function give(s, item, n = 1) { s.inv[item] = Math.max(0, (s.inv[item] || 0) + n); if (!s.inv[item]) delete s.inv[item]; return s.inv[item] || 0; }
export function has(s, item, n = 1) { return (s.inv[item] || 0) >= n; }
export function flag(s, k, v = true) { s.flags[k] = v; return v; }

// How long until the Watcher comes, scaled by Seen: 100% of the base at 0, a fifth of it at 100.
export function watcherDelay(base, seen) { return base * (1 - .8 * clamp(seen) / 100); }

// ---- read-through: every page's own save, summarised. `read(key)` returns that key's parsed JSON or {}. ----
export const CHAPTER = ['Wilshire', 'Eyes Above', 'The Event', 'Power & relay', 'Night Run', 'Mushroom Trail', 'Angel Machine', 'The atrium', 'Payphone'];
// Where Chapter I stands. The same rules as story-map.html's checkpoint(), so the two never disagree.
export function chapterStop(read) {
  const route = read('mw-chapter-demo-v1'), d = read('mw-depths'), o = read('mw-opening');
  if (route.v === 1 && route.beat === 'daycare') return 4;   // the end of the drive: dropping Sonny off
  if (route.v === 1 && route.beat === 'lower') return 5;   // guards and Poolrooms, on the way to the mushrooms
  if (route.v === 1 && route.beat === 'other') return 5;   // Kudos's half of the mushrooms (other-end.html)
  const i = route.v === 1 ? ['drive', 'trail', 'shrine', 'return', 'complete'].indexOf(route.beat) : -1;
  if (i >= 0 && i < 4) return 4 + i;
  if (d.ended === true) return 8;
  if (d.arrived === true || d.exits > 0) return d.exits >= 3 ? 8 : 7;
  if (i === 4) return 7;
  if (o.step === 'powered' && read('mw-lantern-lane-v1').restored === true) return 4;
  if (['parts', 'wire', 'powered'].includes(o.step)) return 3;
  if (o.step === 'contact') return 2;
  if (read('mw-eyes-above-survey-v1').version === 1) return 1;
  return 0;
}
// One picture of the whole game, from the pages' own saves.
export function progress(read, world = fresh()) {
  const stop = chapterStop(read), hd = read('mw-hillsdale'), dist = read('mw-districts'), br = read('mw-backrooms'), mp = read('mallworld-progress');
  const art = Object.values(dist.seen || {}).reduce((a, v) => a + (Array.isArray(v) ? v.length : 0), 0);
  return {
    chapter: { stop, name: CHAPTER[stop], of: CHAPTER.length, ended: read('mw-depths').ended === true },
    reaper: mp.reaperChase === 'cleared' ? 'With you' : read('mw-reaper-met') && Object.keys(read('mw-reaper-met')).length ? 'Met' : 'Not yet',
    receiving: { impressions: Array.isArray(hd.got) ? hd.got.length : 0, of: 7, done: hd.done === true },
    places: { visited: Array.isArray(dist.visited) ? dist.visited.length : 0, art },
    backrooms: { deepest: br.deepest | 0, receipts: Array.isArray(br.receipts) ? br.receipts.length : 0, exits: br.exits | 0, caught: br.caught | 0 },
    seen: { value: Math.round(world.seen), tier: tierOf(Math.round(world.seen)).name },
    inventory: { ...world.inv },
  };
}
// Every save key in the game, with the page that owns it, so nothing gets lost again. `mw-unlock` is deliberately
// absent: it guards the game and is never read here.
export const SAVES = {
  'mw-world': 'shared state (this file)', 'mallworld-progress': 'Reaper chase result', 'mw-chapter-demo-v1': 'Chapter I route', 'mw-opening': 'the condo opening', 'mw-morning-done': 'which morning chores are done',
  'mw-depths': 'the lower floor and payphone', 'mw-lantern-lane-v1': 'Lantern Lane relay', 'mw-eyes-above-survey-v1': 'Eyes Above survey', 'mw-reaper-met': 'meeting the Reaper',
  'mw-hillsdale': 'the Receiving Level', 'mw-night-shift': 'Night Shift, best time and stars', 'mw-light-hall': 'the Light Hall, which lotuses are awake', 'mw-light-hall-calm': 'the Light Hall, gentler lights', 'mw-oldmill': 'the Old Mill', 'mw-connection': 'the Connection, under Ford City', 'mw-cure': 'the cure, in lines', 'mw-venusfort': 'VenusFort, the canal and the tomb', 'mw-heist': 'Gate 0, the small heist', 'mw-districts': 'real places', 'mw-backrooms': 'the Backrooms', 'mw-edelweiss': 'the Council Room', 'mw-edelweiss-views': 'Council Room views', 'mw-garden': 'Ciao Garden', 'mw-garden-from': 'where the garden was entered from (this tab only)', 'mw-garden-table': 'the garden’s letter table', 'mw-garden-guesses': 'the garden’s picture guesses',
  'mw-refuge': 'the refuge', 'mw-refuge-discovered-v1': 'refuge discovery', 'mw-quiet': 'quiet mode', 'mw-panels-over-world': 'quiet mode on a phone', 'mw-extras': 'street extras on a phone', 'mw-aquarium': 'the aquarium', 'mw-balcony': 'the balcony garden', 'mw-balcony-limbo0': 'the balcony garden, first Limbo day',
  'mw-bentov': 'Bentov lab', 'mw-bloom': 'bloom', 'mw-book': 'the Book', 'mw-chapter': 'chapter cards', 'mw-coast-top': 'reached the top of the coast road', 'mw-coast-flown': 'the scout flight from the top of the coast road', 'mw-two-way': 'the mushroom network carries both ways', 'mw-other-end': 'where Kudos is in The Other End', 'mw-flight222': 'Flight 222 may board (the scout has flown the mountain)', 'mw-reunited': 'KT and Sonny have reached Kudos', 'mw-concourse-v1': 'the concourse', 'mw-pursuit-v1': 'guards and tapes', 'mw-guards': 'guards on or off', 'mw-crystals': 'crystals',
  'mw-day': 'day cycle', 'mw-desk-note': 'desk note', 'mw-dive-v1': 'been down the way in', 'mw-dived': 'just arrived from the dive (this tab only)', 'mw-dive-try': 'a storage check, removed at once', 'mw-dex': 'collection dex', 'mw-drone-workbench-v1': 'drone workbench', 'mw-extra': 'extras', 'mw-feed-tag': 'the Feed',
  'mw-family-v1': 'Sonny, breakfast and the two decks', 'mw-field': 'field sight', 'mw-kudos-v1': 'the scout has reached Kudos', 'mw-flight': 'flight', 'mw-found-teeth': 'found teeth', 'mw-haru-backup': "Haru's backup", 'mw-mode': '3D / 8-bit mode', 'mw-morning-sidequests-v1': 'morning side quests', 'mw-note-v1': 'the note on the floor', 'mw-note2-v1': 'the note from the broken window', 'mw-note3-v1': 'the McKenna note from the broken window', 'mw-shrooms-v1': 'the garden mushrooms',
  'mw-seq': 'sequences seen', 'mw-cut': 'cutscenes seen', 'mw-shrine-seen': 'pink shrine card seen', 'mw-spore-plans': 'spore plans', 'mw-spores': 'spores', 'mw-tags-v1': 'tags', 'mw-tags-v1-mine': 'your tags', 'mw-teeth': 'teeth', 'mw-view': 'view settings', 'mw-maps-view': 'KT or her eyes, in the maps with their own page',
  'mw-where': 'last place', 'mw-workshop': 'the workshop',
};
export function reader(store) { return k => { try { const v = JSON.parse(store?.getItem(k) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } }; }
