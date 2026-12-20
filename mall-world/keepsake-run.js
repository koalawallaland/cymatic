// The Chapter I keepsake, the reading part: what one run really did, taken from the saves the game already keeps.
// It never writes, never guesses, and says nothing about the future. tests/mall-world-keepsake.test.mjs holds the
// counts here to the game's own modules, so a change there can't quietly make this print a wrong number.
const read = (s, k) => { try { return JSON.parse(s?.getItem(k) || 'null'); } catch { return null; } };
const whole = (v, most = 1e6) => Math.min(most, Math.max(0, Math.trunc(+v) || 0)), kinds = (a, ok) => new Set((Array.isArray(a) ? a : []).filter(ok)).size, upTo = n => i => Number.isInteger(i) && i >= 0 && i < n;
export const PATCHES = { street: 'the kerb outside your place', atrium: 'the atrium planter', hotel: 'the lobby carpet' }, CAPSULES = ['inverter', 'cable', 'fuse'];
export const OF = { trays: 3, bench: 10, capsules: 3, patches: 3, flights: 2, teeth: 12, visits: 3, exits: 3 };

export function readRun(storage = globalThis.localStorage) {
  const morning = read(storage, 'mw-morning-sidequests-v1') ?? {}, bench = read(storage, 'mw-drone-workbench-v1') ?? {}, open = read(storage, 'mw-opening') ?? {}, bloom = read(storage, 'mw-bloom') ?? {}, teeth = read(storage, 'mw-found-teeth') ?? {}, deep = read(storage, 'mw-depths') ?? {}, story = read(storage, 'mallworld-progress') ?? {};
  const survey = read(storage, 'mw-eyes-above-survey-v1'), lane = read(storage, 'mw-lantern-lane-v1');
  const run = {
    trays: kinds(morning.caches, upTo(OF.trays)), bench: Math.min(OF.bench, Array.isArray(bench.seated) ? bench.seated.length : 0), checked: bench.checked === true,
    capsules: kinds(open.got, n => CAPSULES.includes(n)), patches: Object.keys(PATCHES).filter(id => +bloom[id] >= 1),
    survey: survey?.version === 1 && survey.street === 'Lantern Lane', relay: lane?.version === 1 && lane.restored === true,
    teeth: kinds(teeth.found, upTo(OF.teeth)), claims: whole(teeth.claims, 3), visits: whole(teeth.visits, OF.visits), cameras: kinds(teeth.cams, upTo(7)),
    loops: whole(deep.loops), exits: whole(deep.exits), ended: deep.ended === true, reaper: story.reaperAlly === true, angel: story.angelBoss === 'defeated',
  };
  run.any = !!(run.trays || run.bench || run.capsules || run.patches.length || run.survey || run.relay || run.teeth || run.loops || run.exits || run.ended || run.reaper || run.angel);
  return run;
}
// The dial, outside ring first. Each ring is cut into as many pieces as there were things to find.
export const rings = r => [
  { id: 'trays', label: 'salvage trays', got: r.trays, of: OF.trays }, { id: 'bench', label: 'scout parts fitted', got: r.bench, of: OF.bench },
  { id: 'flights', label: 'scout flights over Lantern Lane', got: +r.survey + +r.relay, of: OF.flights }, { id: 'capsules', label: 'capsule parts', got: r.capsules, of: OF.capsules },
  { id: 'patches', label: 'patches of ground held', got: r.patches.length, of: OF.patches }, { id: 'teeth', label: 'tagged teeth found', got: r.teeth, of: OF.teeth },
  { id: 'visits', label: 'neighbors who got care', got: r.visits, of: OF.visits }, { id: 'exits', label: 'times the exit let you back in', got: Math.min(r.exits, OF.exits), of: OF.exits, real: r.exits },
];
export const total = r => rings(r).reduce((n, x) => n + x.got, 0);
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], n = v => NUM[v] ?? String(v), s = (v, one, many = one + 's') => `${n(v)} ${v === 1 ? one : many}`, list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), cap = t => t[0].toUpperCase() + t.slice(1);
// The reading. Past tense only: what happened, in the order it happens. [ph] Claude's placeholder words for Astra.
export function reading(r) {
  const out = [];
  if (r.trays || r.bench) out.push(r.checked ? `You took ${s(r.trays, 'tray')} from the kerb and built a scout out of what people threw away.` : r.bench ? `You fitted ${s(r.bench, 'part')} to a scout and left it on the bench.` : `You took ${s(r.trays, 'tray')} from the kerb.`);
  if (r.survey || r.relay) out.push(r.relay ? 'It flew over Lantern Lane, and after the dark you sent it back to turn a light on.' : 'It flew over Lantern Lane and came home.');
  if (r.patches.length) out.push(`You held ${list(r.patches.map(id => PATCHES[id]))}. What was moving there has stopped.`);
  if (r.teeth) out.push(`You picked up ${s(r.teeth, 'tooth', 'teeth')} with ${r.teeth === 1 ? 'a tag' : 'tags'} and read why ${r.teeth === 1 ? 'it was' : 'they were'} lost.` + (r.visits ? ` ${cap(s(r.visits, 'neighbor'))} got seen.` : ''));
  if (r.claims) out.push(`You filed ${s(r.claims, 'claim')}. ${r.claims === 1 ? 'It was' : 'All of them were'} denied.`);
  if (r.angel || r.reaper) out.push([r.angel && 'You woke the angel behind Seal 444.', r.reaper && 'The Reaper came home with you.'].filter(Boolean).join(' '));
  if (r.loops) out.push(`You asked the elevator for a floor ${r.loops === 1 ? 'once' : r.loops === 2 ? 'twice' : n(r.loops) + ' times'}. It was waiting for you to stop.`);
  if (r.exits) out.push(`You found the way out ${r.exits === 1 ? 'once' : r.exits === 2 ? 'twice' : n(r.exits) + ' times'}. It let you back in.`);
  if (r.ended) out.push('Then the payphone rang, and you answered.');
  return out;
}
// A made-up run, so the page can be looked at before playing. Prints of it say so.
export const SAMPLE = { trays: 3, bench: 10, checked: true, capsules: 3, patches: ['street', 'atrium'], survey: true, relay: true, teeth: 7, claims: 1, visits: 2, cameras: 2, loops: 4, exits: 3, ended: true, reaper: true, angel: true, any: true };
