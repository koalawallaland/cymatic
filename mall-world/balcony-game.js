// The Balcony: rules. An off-grid garden in KT's condo, from her 18 Dec research chat: balcony solar, a battery, an indoor
// garden, water out of the air. No page, no 3D, no clock: one press is one day. Nothing here can be lost for good.
//   Power  watts x sun hours x .75 (a quarter is lost on the way), in kWh. A battery holds what's left over.
//   Water  the maker's price per liter depends on how damp the air is, so gray days make cheap water and dry ones costly.
//   Light  leaves manage on half light. Fruit doesn't. If the battery runs flat the pump stops and nothing grows that day.
// Plants grow about seven times faster than real ones. Names and lines marked [ph] are Claude's placeholders for Astra.
export const KEY = 'mw-balcony', LOSS = .75, HOME = .25, STEP = .5, MAKER_MAX = 3, BENCH = .3, BOX = 3;
export const CROPS = {
  micro: { name: 'Microgreens', zh: '芽苗菜', days: 2, drink: .08, stage: 0 },
  mizuna: { name: 'Mizuna', zh: '水菜', days: 3, drink: .12, stage: 0 },
  lettuce: { name: 'Butter lettuce', zh: '奶油生菜', days: 3, drink: .14, stage: 0 },
  basil: { name: 'Taiwanese basil', zh: '九層塔', days: 4, again: 2, drink: .16, stage: 1 },
  scallion: { name: 'Scallions', zh: '青蔥', days: 4, again: 2, drink: .1, stage: 1 },
  bok: { name: 'Bok choy', zh: '青江菜', days: 4, drink: .18, stage: 2 },
  shiso: { name: 'Shiso', zh: '紫蘇', days: 4, again: 2, drink: .16, stage: 4 },
  berry: { name: 'Strawberries', zh: '草莓', days: 6, again: 3, drink: .22, fruit: true, stage: 5 },
  tomato: { name: 'Dwarf tomatoes', zh: '矮性番茄', days: 7, again: 4, bloom: 4, drink: .3, fruit: true, stage: 6 },
};
export const WEATHER = {   // full-sun hours, and kWh the water maker needs per liter
  clear: { name: 'Clear', hours: 4, price: .6, air: 'Ordinary air' },
  haze: { name: 'Hazy', hours: 2.6, price: .5, air: 'Slightly damp' },
  marine: { name: 'Marine layer', hours: 1.4, price: .4, short: 'Fog', air: 'Damp air, cheap water' },
  rain: { name: 'Rain', hours: 0.9, price: .35, air: 'Wet air, cheapest water' },
  santa: { name: 'Santa Ana wind', short: 'Dry wind', hours: 4.5, price: 1.1, air: 'Bone dry, costly water' },
};
const FIRST = ['clear', 'clear', 'marine', 'haze', 'clear', 'santa', 'clear', 'marine', 'marine', 'clear'], DARK = ['marine', 'rain'];
export const LIGHTS = { off: { name: 'Off', power: 0, leaf: .25, fruit: 0 }, dim: { name: 'Dim', power: .5, leaf: .75, fruit: 0 }, full: { name: 'Full', power: 1, leaf: 1, fruit: 1 } };
const SHELVES = [{ pods: 4, power: .45 }, { pods: 8, power: 1 }, { pods: 12, power: 2 }];
export const ASKS = [   // who, what they need, the line, what comes back. People are invented. [ph]
  { who: 'The night clerk', need: { micro: 2 }, line: 'Something green on the congee. She’s been eating it plain for weeks.', dish: 'Congee with microgreens', gift: 'A box of sensors', does: 'Now you can listen to the garden.', gives: { ears: true } },
  { who: 'Auntie on four', need: { basil: 2 }, line: 'Three-cup mushrooms aren’t three-cup without 九層塔.', dish: 'Three-cup mushrooms 三杯菇', gift: 'A second solar panel', does: '800 watts on the rail.', gives: { watts: 800 } },
  { who: 'The noodle cart', need: { bok: 2, scallion: 1 }, line: 'Scallion oil noodles for the late shift. None for Boba: scallions are toxic to dogs.', dish: 'Scallion oil noodles 蔥油拌麵', gift: 'A second shelf', does: 'Eight pods. The lights draw 1 kWh a day now.', gives: { shelf: 1 } },
  { who: 'The clinic table', need: { mizuna: 1, lettuce: 2 }, line: 'Three people are waiting to be seen. Nobody has had lunch.', dish: 'A big bowl of salad', gift: 'A clear hood', does: 'It catches what the leaves breathe out: 40% of their water comes back.', gives: { hood: true } },
  { who: 'The girl who asked about the tooth fairy', need: { shiso: 2 }, line: 'She wants rice balls wrapped in the purple leaf, not the seaweed.', dish: 'Shiso rice balls', gift: 'A second battery', does: 'Holds 2 kWh.', gives: { cell: 2 } },
  { who: 'Her little brother', need: { berry: 2 }, line: 'Strawberries on a stick, with the sugar that cracks.', dish: 'Candied strawberries 糖葫蘆', gift: 'A hydropanel', does: 'It makes water from sun alone, off the battery.', gives: { hydro: true } },
  { who: 'The man with the last tooth', need: { tomato: 2, basil: 1 }, line: 'Something soft. He says he’ll bring the bread.', dish: 'Tomatoes and basil on bread', gift: 'The third panel and the top shelf', does: '1,200 watts, twelve pods, 2 kWh a day.', gives: { watts: 1200, shelf: 2 } },
  { who: 'The whole building', need: Object.fromEntries(Object.keys(CROPS).map(k => [k, 1])), line: 'One table in the hallway. One of everything you can grow.', dish: 'The long table', gift: '', does: '', gives: {} },
];

// After the long table people keep knocking. These come round in turn, for as long as anyone plays. [ph]
export const KNOCKS = [
  { who: 'Someone new on six', need: { micro: 1, lettuce: 1, basil: 1 }, line: 'They moved in last night and don’t know anyone yet.', dish: 'A welcome plate' },
  { who: 'Auntie on four', need: { basil: 2, scallion: 1 }, line: 'The hens on the roof started laying. She has been waiting for this.', dish: 'Basil omelet 九層塔烘蛋' },
  { who: 'The night clerk', need: { bok: 2, micro: 1 }, line: 'The night shift ran long. Something hot.', dish: 'Garlic bok choy over rice' },
  { who: 'The clinic table', need: { lettuce: 2, tomato: 2 }, line: 'Sandwiches for the waiting room. It’s a full one.', dish: 'Tomato sandwiches' },
  { who: 'The girl who asked about the tooth fairy', need: { berry: 3 }, line: 'She lost another tooth. This one just fell out, the way they’re supposed to.', dish: 'Strawberry shortcake' },
  { who: 'The noodle cart', need: { shiso: 2, scallion: 1, bok: 1 }, line: 'Too hot for soup. Cold noodles tonight.', dish: 'Cold noodles with shiso' },
  { who: 'The man with the last tooth', need: { mizuna: 2, tomato: 1 }, line: 'He has a new one now. He’d like to try it on something with a crunch.', dish: 'Mizuna and tomato salad' },
  { who: 'The roof crew', need: { scallion: 3 }, line: 'They’re putting panels up for the whole building and they skipped lunch.', dish: 'Scallion pancakes 蔥油餅' },
];
// The box with no label. A white egg in a dish that is said to float when a glass vial is near. Five things might be moving it.
// You change one at a time and compare two nights. The last two are tangled: you can't judge the vial while you know where it is.
export const TESTS = {
  pump: { name: 'Where it sits', on: 'By the pump', off: 'On rubber' }, fan: { name: 'Plant fan', on: 'Running', off: 'Off' }, zap: { name: 'Glass dish', on: 'Bare', off: 'Grounded' },
  vial: { name: 'The vial', on: 'Beside it', off: 'Down the hall' }, know: { name: 'Who placed the vial', on: 'You did', off: 'Auntie, secretly' },
};
const PUSH = { pump: 3.4, fan: 2.2, zap: 1.8 }, HOPE = 2.6;

const rnd = n => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
export function weather(day) {   // day counts from 1. The same for everyone, and never more than two gray days running.
  if (day <= FIRST.length) return FIRST[Math.max(0, day - 1)];
  const r = rnd(day * 31 + 7), w = r < .4 ? 'clear' : r < .58 ? 'haze' : r < .78 ? 'marine' : r < .9 ? 'santa' : 'rain';
  return DARK.includes(w) && DARK.includes(weather(day - 1)) && (day <= FIRST.length + 1 || DARK.includes(weather(day - 2))) ? 'clear' : w;
}
const r2 = v => Math.round(v * 100) / 100;
export const start = () => ({ day: 1, charge: .6, tank: 2, pods: Array(12).fill(null), pantry: {}, done: 0, won: 0, lights: 'full', make: .5, made: 0, sun: 0, back: 0, picked: 0, mute: false, fed: 0, bench: false, setup: Object.fromEntries(Object.keys(TESTS).map(k => [k, true])), nights: [] });
export function gear(s) { const g = { watts: 400, cell: 1, shelf: 0, hood: false, hydro: false, ears: false }; for (const a of ASKS.slice(0, s.done)) Object.assign(g, a.gives); return { ...g, ...SHELVES[g.shelf], tank: 4 + g.shelf * 2 }; }
export const seeds = s => Object.keys(CROPS).filter(k => CROPS[k].stage <= s.done);
export const ask = s => ASKS[s.done] ?? KNOCKS[s.fed % KNOCKS.length];
export const needsBuzz = p => !!p && !!CROPS[p.crop].bloom && !p.set && p.age >= CROPS[p.crop].bloom - 1e-9;
export const buzz = (s, i) => needsBuzz(s.pods[i]) ? { ...s, pods: s.pods.map((p, k) => k === i ? { ...p, set: true } : p) } : s;
export const ripe = p => !!p && p.age >= CROPS[p.crop].days - 1e-9;
export const left = p => Math.max(0, Math.ceil(CROPS[p.crop].days - p.age - 1e-9));

export function forecast(s) {   // what tonight looks like with the switches as they are
  const g = gear(s), w = WEATHER[weather(s.day)], live = s.pods.slice(0, g.pods).filter(Boolean), sun = g.watts / 1000 * w.hours * LOSS;
  const thirst = live.reduce((t, p) => t + CROPS[p.crop].drink, 0), want = live.length ? g.power * LIGHTS[s.lights].power : 0, hydro = g.hydro ? w.hours * .45 : 0;
  let have = s.charge + sun; const home = Math.min(have, HOME); have -= home; const lamps = Math.min(have, want); have -= lamps; const bench = s.bench ? Math.min(have, BENCH) : 0; have -= bench; const cut = lamps < want - .005 || s.bench && bench < BENCH - .005, drink = cut ? 0 : thirst;
  const room = Math.max(0, g.tank - s.tank - hydro + drink * (g.hood ? .6 : 1)), ask = Math.min(s.make, room), made = Math.min(ask, have / w.price), maker = made * w.price; have -= maker;
  const water = s.tank + hydro + made, got = Math.min(water, drink), back = g.hood ? got * .4 : 0;
  return { weather: weather(s.day), hours: w.hours, price: w.price, sun: r2(sun), home: r2(home), lamps: r2(lamps), bench: r2(bench), maker: r2(maker), want: r2(want), made: r2(made), hydro: r2(Math.min(hydro, Math.max(0, g.tank - s.tank + drink))), drink: r2(drink), got, back: r2(back), charge: r2(Math.min(g.cell, have)), spill: r2(Math.max(0, have - g.cell)), tank: r2(Math.min(g.tank, water - got + back)), cut, short: made < ask - .02, dry: got < drink - .005, full: ask < s.make - .01 };
}
export function run(s) {   // one day. Returns [state, what happened].
  const f = forecast(s), g = gear(s), L = LIGHTS[s.lights], ev = { ...f, grew: 0, blooms: [], ready: [], thirsty: [], waiting: 0 }; let water = f.got;   // a flat battery stops the pump: the plants keep, but nobody grows that day
  const pods = f.cut ? s.pods : s.pods.map((p, i) => {
    if (!p || i >= g.pods) return p; const c = CROPS[p.crop];
    if (water < c.drink - 1e-6) { ev.thirsty.push(i); const dry = p.dry + 1; return { ...p, dry, age: dry >= 3 && !ripe(p) ? Math.max(0, p.age - 1) : p.age }; }
    water -= c.drink; if (ripe(p)) return { ...p, dry: 0 };
    const full = c.fruit ? L.fruit : L.leaf, base = c.fruit ? 0 : LIGHTS.off.leaf, add = L.power ? full : base, age = Math.min(c.bloom && !p.set ? c.bloom : c.days, p.age + add);
    if (needsBuzz(p)) ev.blooms.push(i); else if (add > 0) ev.grew++; else ev.waiting++; const q = { ...p, age, dry: 0 }; if (ripe(q)) ev.ready.push(i); return q;
  });
  const nights = s.bench && !f.cut ? [...s.nights, { ...s.setup, mm: moved(s.setup, s.nights.length) }].slice(-40) : s.nights;
  return [{ ...s, nights, bench: false, day: s.day + 1, charge: f.charge, tank: f.tank, pods, made: r2(s.made + f.made + f.hydro), sun: r2(s.sun + f.sun), back: r2(s.back + f.back) }, ev];
}
export const plant = (s, i, crop) => i >= 0 && i < gear(s).pods && !s.pods[i] && seeds(s).includes(crop) ? { ...s, pods: s.pods.map((p, k) => k === i ? { crop, age: 0, dry: 0 } : p) } : s;
export const pull = (s, i) => s.pods[i] ? { ...s, pods: s.pods.map((p, k) => k === i ? null : p) } : s;
export function pick(s, i) { const p = s.pods[i]; if (!ripe(p) || i >= gear(s).pods) return s; const c = CROPS[p.crop]; return { ...s, picked: s.picked + 1, pantry: { ...s.pantry, [p.crop]: (s.pantry[p.crop] ?? 0) + 1 }, pods: s.pods.map((q, k) => k !== i ? q : c.again ? { crop: p.crop, age: c.days - c.again, dry: 0 } : null) }; }
export const canGive = s => { const a = ask(s); return !!a && Object.entries(a.need).every(([k, n]) => (s.pantry[k] ?? 0) >= n); };
export function give(s) { if (!canGive(s)) return s; const a = ask(s), pantry = { ...s.pantry }; for (const k in a.need) pantry[k] -= a.need[k]; if (s.done >= ASKS.length) return { ...s, pantry, fed: s.fed + 1 }; const done = s.done + 1; return { ...s, pantry, done, won: done === ASKS.length ? s.day : 0 }; }
export const moved = (q, n = 0) => Math.round((.5 + (rnd(n * 17 + 3) - .5) * .5 + Object.keys(PUSH).reduce((t, k) => t + (q[k] ? PUSH[k] : 0), 0) + (q.vial && q.know ? HOPE : 0)) * 10) / 10;
export const setTest = (s, k, v) => TESTS[k] ? { ...s, setup: { ...s.setup, [k]: !!v } } : s;
export const watch = s => ({ ...s, bench: true });
export function finding(s, k) {   // the latest two nights that differ only in k, and what they settle
  const N = s.nights, ks = Object.keys(TESTS); let weak = null;
  for (let i = N.length - 1; i > 0; i--) for (let j = i - 1; j >= 0; j--) { if (!ks.every(q => q === k ? N[i][q] !== N[j][q] : N[i][q] === N[j][q])) continue; const on = N[i][k] ? N[i] : N[j], off = N[i][k] ? N[j] : N[i], gap = Math.round((on.mm - off.mm) * 10) / 10, f = { on: on.mm, off: off.mm, gap, matters: gap > 1, settled: true };
    if (k === 'vial' && N[i].know) { weak ??= { ...f, settled: false, why: 'You knew which night was which. Have Auntie place it.' }; continue; } if (k === 'know' && !N[i].vial) { weak ??= { ...f, settled: false, why: 'There was no vial that night to know about.' }; continue; } return f; }
  return weak;
}
export const hasBox = s => s.done >= BOX;   // it turns up after the third person is fed
export const solved = s => Object.keys(TESTS).every(k => finding(s, k)?.settled);
// The planner: her chat's calculator. Any size, honest sums.
export function plan({ watts = 400, hours = 4, garden = .45, liters = 0, price = .6 }) { const makes = watts / 1000 * hours * LOSS, water = liters * price, uses = garden + water; return { makes: r2(makes), water: r2(water), uses: r2(uses), left: r2(makes - uses), need: Math.ceil(uses / (hours * LOSS) * 10) * 100 }; }
export const setLights = (s, v) => LIGHTS[v] ? { ...s, lights: v } : s;
export const setMake = (s, v) => ({ ...s, make: Math.max(0, Math.min(MAKER_MAX, Math.round(v / STEP) * STEP)) });
// What the garden sounds like: one note a plant, higher as it grows, on a five-note scale. Thirsty ones sit flat and quiet.
const SCALE = [0, 3, 5, 7, 10];
export function score(s) { const ks = Object.keys(CROPS); return s.pods.slice(0, gear(s).pods).map((p, i) => { if (!p) return null; const c = CROPS[p.crop], k = ks.indexOf(p.crop), u = Math.min(1, p.age / c.days), n = (k * 2 + Math.round(u * 5)), semi = SCALE[n % 5] + 12 * Math.floor(n / 5); return { pod: i, hz: 146.83 * 2 ** (semi / 12) * (p.dry ? .972 : 1), loud: p.dry ? .35 : .5 + .5 * u, ripe: ripe(p) }; }); }

export function load(store = globalThis.localStorage) {
  const d = start(); let o; try { o = JSON.parse(store.getItem(KEY)); } catch {} if (!o || typeof o !== 'object') return d;
  const num = (v, a, b, e) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : e, int = (v, a, b, e) => Math.round(num(v, a, b, e));
  const s = { ...d, day: int(o.day, 1, 1e6, 1), done: int(o.done, 0, ASKS.length, 0), won: int(o.won, 0, 1e6, 0), lights: LIGHTS[o.lights] ? o.lights : d.lights, mute: o.mute === true, fed: int(o.fed, 0, 1e6, 0) }; for (const k in TESTS) s.setup = { ...s.setup, [k]: o.setup?.[k] !== false }; s.nights = (Array.isArray(o.nights) ? o.nights : []).filter(n => n && typeof n === 'object').slice(-40).map(n => ({ ...Object.fromEntries(Object.keys(TESTS).map(k => [k, n[k] === true])), mm: num(n.mm, 0, 99, 0) })); const g = gear(s);
  s.charge = num(o.charge, 0, g.cell, d.charge); s.tank = num(o.tank, 0, g.tank, d.tank); s.make = setMake(s, num(o.make, 0, MAKER_MAX, d.make)).make; for (const k of ['made', 'sun', 'back', 'picked']) s[k] = num(o[k], 0, 1e7, 0);
  s.pods = d.pods.map((_, i) => { const p = Array.isArray(o.pods) ? o.pods[i] : null; return p && Object.hasOwn(CROPS, p.crop) ? { crop: p.crop, age: num(p.age, 0, CROPS[p.crop].days, 0), ...(CROPS[p.crop].bloom && (p.set === true || p.age > CROPS[p.crop].bloom) ? { set: true } : {}), dry: int(p.dry, 0, 99, 0) } : null; });
  for (const k in CROPS) { const n = int(o.pantry?.[k], 0, 9999, 0); if (n) s.pantry[k] = n; } return s;
}
export const save = (s, store = globalThis.localStorage) => { try { store.setItem(KEY, JSON.stringify(s)); } catch {} };
