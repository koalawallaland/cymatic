// Mall World: surface shelter. The end of the one path: carry one found thing home,
// place it, plant a first seed, spend an evening on a hobby.
// Pure state, no DOM, so either Mall World build can load it and Node can test it.

export const GRID = { cols: 6, rows: 4 };
export const BATTERY_MAX = 60; // watt-hours
export const WATER_MAX = 5;

export const ITEMS = {
  'crank-lantern': { name: 'Hand-crank lantern', icon: '🏮', comfort: 1 },
  'solar-panel': { name: 'Salvaged solar panel', icon: '🔆', comfort: 0, chargeWh: 20 },
  'tape-synth': { name: 'Tape synth', icon: '🎹', comfort: 2, hobby: 'music' },
  'sketchbook': { name: 'Sketchbook', icon: '📓', comfort: 2, hobby: 'drawing' },
  'soldering-kit': { name: 'Soldering kit', icon: '🔧', comfort: 1, hobby: 'tinkering' },
  'grow-light': { name: 'Grow light (you built it)', icon: '💡', comfort: 1 },
};
export const FOUND = ['tape-synth', 'sketchbook', 'soldering-kit'];

export const CROPS = {
  'moss-lettuce': { name: 'Moss lettuce', icon: '🥬', days: 2 },
  'glow-mushroom': { name: 'Glow mushroom', icon: '🍄', days: 3 },
};

export const HOBBIES = {
  music: { name: 'Record a loop', needs: 'tape-synth', costWh: 10, line: 'You record a four-bar loop. The shelter hums it back.' },
  drawing: { name: 'Draw the view', needs: 'sketchbook', costWh: 0, line: 'You draw the skyline. It looks different every evening.' },
  tinkering: { name: 'Solder something', needs: 'soldering-kit', costWh: 10, line: 'You solder until the joint shines.' },
};

export function createHome(found = 'tape-synth') {
  if (!FOUND.includes(found)) throw new Error('unknown found item: ' + found);
  return {
    day: 1, battery: 0, water: 2,
    seeds: { 'moss-lettuce': 1 },
    inventory: ['crank-lantern', 'solar-panel', found],
    placed: [],
    plots: Array.from({ length: 4 }, () => ({ crop: null, growth: 0, watered: false })),
    pantry: {}, hobbies: {},
  };
}

const copy = s => JSON.parse(JSON.stringify(s));
const no = (state, line) => ({ state, ok: false, line });
const yes = (state, line) => ({ state, ok: true, line });
const has = (state, id) => state.placed.some(p => p.id === id);

export function place(prev, id, col, row) {
  if (!prev.inventory.includes(id)) return no(prev, 'You are not carrying that.');
  if (col < 0 || row < 0 || col >= GRID.cols || row >= GRID.rows) return no(prev, 'That is outside the shelter.');
  if (prev.placed.some(p => p.col === col && p.row === row)) return no(prev, 'Something is already there.');
  const s = copy(prev);
  s.inventory.splice(s.inventory.indexOf(id), 1);
  s.placed.push({ id, col, row });
  return yes(s, `${ITEMS[id].name} placed.`);
}

export function pickUp(prev, col, row) {
  const i = prev.placed.findIndex(p => p.col === col && p.row === row);
  if (i < 0) return no(prev, 'Nothing there.');
  const s = copy(prev);
  const [p] = s.placed.splice(i, 1);
  s.inventory.push(p.id);
  return yes(s, `${ITEMS[p.id].name} picked up.`);
}

export function plant(prev, i, crop) {
  const plot = prev.plots[i];
  if (!plot || !CROPS[crop]) return no(prev, 'No such plot or crop.');
  if (plot.crop) return no(prev, 'That plot is already planted.');
  if (!(prev.seeds[crop] > 0)) return no(prev, 'No seeds for that.');
  const s = copy(prev);
  s.seeds[crop] -= 1;
  s.plots[i] = { crop, growth: 0, watered: false };
  return yes(s, `${CROPS[crop].name} planted.`);
}

export function water(prev, i) {
  const plot = prev.plots[i];
  if (!plot?.crop) return no(prev, 'Nothing planted there.');
  if (plot.watered) return no(prev, 'Already watered today.');
  if (prev.water < 1) return no(prev, 'The rain barrel is empty. It refills overnight.');
  const s = copy(prev);
  s.water -= 1;
  s.plots[i].watered = true;
  return yes(s, 'Watered.');
}

export function harvest(prev, i) {
  const plot = prev.plots[i];
  if (!plot?.crop) return no(prev, 'Nothing planted there.');
  if (plot.growth < CROPS[plot.crop].days) return no(prev, 'Not ready yet.');
  const s = copy(prev);
  s.pantry[plot.crop] = (s.pantry[plot.crop] || 0) + 1;
  s.seeds[plot.crop] = (s.seeds[plot.crop] || 0) + 2;
  s.plots[i] = { crop: null, growth: 0, watered: false };
  return yes(s, `${CROPS[plot.crop].name} harvested. Two seeds saved.`);
}

export function doHobby(prev, kind) {
  const h = HOBBIES[kind];
  if (!h) return no(prev, 'No such hobby.');
  if (!has(prev, h.needs)) return no(prev, `Set up the ${ITEMS[h.needs].name.toLowerCase()} in the shelter first.`);
  if (prev.battery < h.costWh) return no(prev, `Needs ${h.costWh} Wh. The battery has ${prev.battery}. Panels charge it overnight.`);
  const s = copy(prev);
  s.battery -= h.costWh;
  s.hobbies[kind] = (s.hobbies[kind] || 0) + 1;
  let line = h.line;
  if (kind === 'tinkering' && s.hobbies.tinkering === 1) {
    s.inventory.push('grow-light');
    line += ' You built a grow light.';
  }
  return yes(s, line);
}

// Sleep: panels charge the battery, the barrel catches rain, watered crops grow.
export function sleep(prev) {
  const s = copy(prev);
  s.day += 1;
  const panels = s.placed.filter(p => p.id === 'solar-panel').length;
  s.battery = Math.min(BATTERY_MAX, s.battery + panels * ITEMS['solar-panel'].chargeWh);
  s.water = Math.min(WATER_MAX, s.water + 1);
  for (const plot of s.plots) {
    if (!plot.crop || !plot.watered) continue;
    plot.growth += 1;
    if (has(s, 'grow-light') && s.battery >= 5) { s.battery -= 5; plot.growth += 1; }
    plot.watered = false;
  }
  return yes(s, `Day ${s.day}. Battery ${s.battery} Wh.`);
}

export function comfort(state) {
  return state.placed.reduce((sum, p) => sum + ITEMS[p.id].comfort, 0);
}

// The end of the one path: three small things make it home.
export function firstNight(state) {
  const placed = state.placed.length > 0;
  const planted = state.plots.some(p => p.crop) || Object.keys(state.pantry).length > 0;
  const hobby = Object.values(state.hobbies).some(n => n > 0);
  return { placed, planted, hobby, done: placed && planted && hobby };
}
