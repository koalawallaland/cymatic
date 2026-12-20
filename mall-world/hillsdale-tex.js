// PBR textures for the Receiving Level. The main surfaces are scanned Poly Haven materials (CC0, polyhaven.com), shrunk to
// 1k colour and normal maps and 512 px roughness in assets/polyhaven/tex/. Signs, stripes, doors' numbers and window grids
// are still drawn on canvases at load; if a photo texture fails to load, the procedural canvas version is used instead.

const rnd = (seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; });

export function makeTex(T, renderer, { mobile = false } = {}) {
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy?.() || 1);
  const S = mobile ? 512 : 1024;
  const cache = new Map();
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const wrap = (c, rep = [1, 1], color = true) => {
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
    t.anisotropy = aniso; if (color) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  // Value noise layered into grime.
  function noise(ctx, w, h, seed, { alpha = .08, scale = 1, dark = true, size = 1, grain = 12 } = {}) {
    const r = rnd(seed);
    for (let i = 0; i < w * h / 90 * scale; i++) {
      const x = r() * w, y = r() * h, s = (r() ** 3) * 26 + 1;
      ctx.fillStyle = dark ? `rgba(0,0,0,${r() * alpha})` : `rgba(255,255,255,${r() * alpha})`;
      ctx.beginPath(); ctx.ellipse(x, y, s * size, s * size * (.4 + r()), r() * 3, 0, 6.3); ctx.fill();
    }
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (r() - .5) * grain; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    ctx.putImageData(img, 0, 0);
  }
  // Normal map from a canvas' luminance (Sobel).
  function normalFrom(src, strength = 2, rep) {
    const w = src.width, h = src.height, sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const out = canvas(w, h), oc = out.getContext('2d'), img = oc.createImageData(w, h), d = img.data;
    const L = (x, y) => { x = (x + w) % w; y = (y + h) % h; const i = (y * w + x) * 4; return (sd[i] + sd[i + 1] + sd[i + 2]) / 765; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (L(x + 1, y - 1) + 2 * L(x + 1, y) + L(x + 1, y + 1)) - (L(x - 1, y - 1) + 2 * L(x - 1, y) + L(x - 1, y + 1));
      const dy = (L(x - 1, y + 1) + 2 * L(x, y + 1) + L(x + 1, y + 1)) - (L(x - 1, y - 1) + 2 * L(x, y - 1) + L(x + 1, y - 1));
      let nx = -dx * strength, ny = -dy * strength, nz = 1; const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4; d[i] = (nx * .5 + .5) * 255; d[i + 1] = (ny * .5 + .5) * 255; d[i + 2] = nz * 255; d[i + 3] = 255;
    }
    oc.putImageData(img, 0, 0); return wrap(out, rep, false);
  }
  function rough(src, base = 200, rep) { // brighter = rougher; stains polish the surface
    const w = src.width, h = src.height, sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const out = canvas(w, h), oc = out.getContext('2d'), img = oc.createImageData(w, h), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const l = (sd[i] + sd[i + 1] + sd[i + 2]) / 3; const v = Math.max(40, Math.min(255, base + (l - 128) * .55)); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    oc.putImageData(img, 0, 0); return wrap(out, rep, false);
  }
  const set = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };
  // A scanned material: colour, OpenGL normal and roughness. Returned at once; the images fill in when they arrive.
  const loader = new T.TextureLoader(), PH = new URL('./assets/polyhaven/tex/', import.meta.url).href;
  const photo = (name, fallback) => set('ph:' + name, () => {
    const one = (k, color) => { const t = loader.load(`${PH}${name}/${k}.jpg`, undefined, () => { const f = fallback(); const src = { diff: f.map, nor: f.normalMap, rough: f.roughnessMap }[k]; if (src?.image) { t.image = src.image; t.needsUpdate = true; } });
      t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
    return { c: null, map: one('diff', true), normalMap: one('nor', false), roughnessMap: one('rough', false), photo: true };
  });

  // Garage floor: gray concrete, saw-cut joints, tyre streaks, oil drips.
  const pConcreteFloor = () => set('cfloor', () => {
    const c = canvas(S, S), x = c.getContext('2d'); x.fillStyle = '#7b7a76'; x.fillRect(0, 0, S, S); noise(x, S, S, 11, { alpha: .12, scale: 1.4 });
    const r = rnd(4);
    x.strokeStyle = 'rgba(30,30,30,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 1); x.lineTo(S, 1); x.moveTo(1, 0); x.lineTo(1, S); x.stroke();
    for (let i = 0; i < 9; i++) { x.strokeStyle = `rgba(20,20,22,${.05 + r() * .09})`; x.lineWidth = 10 + r() * 16; const px = S * (.3 + r() * .4); x.beginPath(); x.moveTo(px, 0); x.bezierCurveTo(px + (r() - .5) * 60, S * .3, px + (r() - .5) * 60, S * .6, px + (r() - .5) * 40, S); x.stroke(); }
    for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(15,12,10,.55)'); g.addColorStop(1, 'rgba(15,12,10,0)'); x.save(); x.translate(r() * S, r() * S); x.scale(10 + r() * 40, 6 + r() * 24); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 6.3); x.fill(); x.restore(); }
    for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(40,40,40,${r() * .4})`; x.lineWidth = 1; x.beginPath(); let px = r() * S, py = r() * S; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - .5) * 40; py += (r() - .5) * 40; x.lineTo(px, py); } x.stroke(); }
    return { c, map: wrap(c), normalMap: normalFrom(c, 1.6), roughnessMap: rough(c, 205) };
  });
  // Board-formed concrete wall with drip stains.
  const pConcreteWall = () => set('cwall', () => {
    const c = canvas(S, S), x = c.getContext('2d'); x.fillStyle = '#8d8b86'; x.fillRect(0, 0, S, S); noise(x, S, S, 21, { alpha: .06, size: .6 });
    const r = rnd(9);
    for (let y = 0; y < S; y += S / 8) { x.fillStyle = `rgba(0,0,0,${.04 + r() * .05})`; x.fillRect(0, y, S, 3); x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(0, y + 3, S, 2); }
    for (let i = 0; i < 26; i++) { const px = r() * S, w = 3 + r() * 16, g = x.createLinearGradient(0, 0, 0, S); const a = .05 + r() * .18; g.addColorStop(0, `rgba(40,34,28,${a})`); g.addColorStop(.6 + r() * .3, `rgba(40,34,28,${a * .4})`); g.addColorStop(1, 'rgba(40,34,28,0)'); x.fillStyle = g; x.fillRect(px, r() * S * .3, w, S); }
    for (const [px, py] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) { x.fillStyle = 'rgba(30,30,30,.5)'; x.beginPath(); x.arc(px * S, py * S, 4, 0, 6.3); x.fill(); }
    return { c, map: wrap(c), normalMap: normalFrom(c, 1.2), roughnessMap: rough(c, 215) };
  });
  // Safety-yellow paint on concrete, scuffed at the edge.
  const yellowPaint = () => set('yellow', () => {
    const w = S / 2, c = canvas(w, w), x = c.getContext('2d'); x.fillStyle = '#d4ad22'; x.fillRect(0, 0, w, w); noise(x, w, w, 31, { alpha: .07, size: .35 });
    const r = rnd(5); for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(120,118,112,${.35 + r() * .5})`; x.beginPath(); x.ellipse(r() * w, r() < .6 ? w - r() * w * .12 : r() * w, 1 + r() * 7, .5 + r() * 2.5, r() * .4, 0, 6.3); x.fill(); }
    return { c, map: wrap(c), normalMap: normalFrom(c, 1), roughnessMap: rough(c, 150) };
  });
  // Hazard stripes for pillar bases and dock edges.
  const hazard = () => set('hazard', () => {
    const w = 256, c = canvas(w, w), x = c.getContext('2d'); x.fillStyle = '#1b1a18'; x.fillRect(0, 0, w, w); x.fillStyle = '#d6ad1a';
    for (let i = -w; i < w * 2; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 32, 0); x.lineTo(i + 32 + w, w); x.lineTo(i + w, w); x.fill(); }
    noise(x, w, w, 41, { alpha: .25 }); return { c, map: wrap(c), roughnessMap: rough(c, 170) };
  });
  // Corrugated roll-up door.
  const pRollDoor = () => set('door', () => {
    const w = 512, c = canvas(w, w), x = c.getContext('2d');
    for (let y = 0; y < w; y += 16) { const g = x.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#8e9196'); g.addColorStop(.45, '#c3c6ca'); g.addColorStop(.55, '#a3a6ab'); g.addColorStop(1, '#6b6e73'); x.fillStyle = g; x.fillRect(0, y, w, 16); }
    noise(x, w, w, 51, { alpha: .1 }); const r = rnd(3); for (let i = 0; i < 10; i++) { x.fillStyle = `rgba(90,60,30,${r() * .25})`; x.fillRect(r() * w, w * .7 + r() * w * .3, 30 + r() * 80, 4 + r() * 40); }
    return { c, map: wrap(c), normalMap: normalFrom(c, 3), roughnessMap: rough(c, 120) };
  });
  // Exterior asphalt.
  const pAsphalt = () => set('asphalt', () => {
    const c = canvas(S, S), x = c.getContext('2d'); x.fillStyle = '#34343a'; x.fillRect(0, 0, S, S); noise(x, S, S, 61, { alpha: .14, scale: 2 }); noise(x, S, S, 62, { alpha: .05, dark: false, scale: 2 });
    const r = rnd(7); for (let i = 0; i < 18; i++) { x.strokeStyle = `rgba(10,10,10,${.2 + r() * .3})`; x.lineWidth = 1 + r() * 2; x.beginPath(); let px = r() * S, py = r() * S; x.moveTo(px, py); for (let k = 0; k < 8; k++) { px += (r() - .5) * 60; py += (r() - .5) * 60; x.lineTo(px, py); } x.stroke(); }
    return { c, map: wrap(c), normalMap: normalFrom(c, .7), roughnessMap: rough(c, 225) };
  });
  // Polished terrazzo for the mall floor.
  const pTerrazzo = () => set('terrazzo', () => {
    const c = canvas(S, S), x = c.getContext('2d'); x.fillStyle = '#d9d2c6'; x.fillRect(0, 0, S, S); const r = rnd(71);
    const chips = ['#a89f92', '#6e665c', '#efe9df', '#b9a08a', '#8d9a9f', '#c9b8a8', '#4f4a45'];
    for (let i = 0; i < S * S / 70; i++) { x.fillStyle = chips[(r() * chips.length) | 0]; x.beginPath(); const s = .6 + r() ** 2 * 5; x.ellipse(r() * S, r() * S, s, s * (.5 + r() * .6), r() * 3, 0, 6.3); x.fill(); }
    x.strokeStyle = 'rgba(160,140,110,.9)'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, S - 3, S - 3);
    return { c, map: wrap(c), roughnessMap: rough(c, 70) };
  });
  // Stucco / precast panel for the mall's outside walls.
  const pStucco = (tint = '#c8bba7') => set('stucco' + tint, () => {
    const c = canvas(S / 2, S / 2), x = c.getContext('2d'), w = S / 2; x.fillStyle = tint; x.fillRect(0, 0, w, w); noise(x, w, w, 81, { alpha: .08, scale: 2 });
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, w - 3, w, 3); x.fillRect(w - 3, 0, 3, w);
    return { c, map: wrap(c), normalMap: normalFrom(c, 1.4), roughnessMap: rough(c, 230) };
  });
  // Office / apartment windows at night: a lit grid with a few warm windows.
  const windows = (kind = 'office') => set('win' + kind, () => {
    const w = 256, c = canvas(w, w), x = c.getContext('2d'), r = rnd(kind.length * 9);
    x.fillStyle = kind === 'office' ? '#2c3036' : '#5a4c42'; x.fillRect(0, 0, w, w);
    const cols = 4, rows = 4, gw = w / cols, gh = w / rows;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const lit = r() < (kind === 'office' ? .22 : .35); x.fillStyle = lit ? (r() < .5 ? '#ffd9a0' : '#d6e6ff') : '#0d1116';
      x.fillRect(i * gw + gw * .14, j * gh + gh * .2, gw * .72, gh * .58);
    }
    return { c, map: wrap(c), emissive: wrap(c) };
  });
  const concreteFloor = () => photo('garage_floor', pConcreteFloor), concreteWall = () => photo('concrete_wall_008', pConcreteWall);
  const rollDoor = () => photo('painted_metal_shutter', pRollDoor), asphalt = () => photo('asphalt_02', pAsphalt), terrazzo = () => photo('marble_01', pTerrazzo);
  const stucco = (tint = '#c8bba7') => photo('white_plaster_02', () => pStucco(tint));
  // more scanned surfaces for the club, the sushi bar, sidewalks and the ceiling
  const named = n => photo(n, pConcreteWall);
  return { concreteFloor, concreteWall, yellowPaint, hazard, rollDoor, asphalt, terrazzo, stucco, windows, canvas, wrap, normalFrom, photo, named };
}

// A sign or stencil drawn on a canvas.
export function label(T, text, { w = 512, h = 128, bg = null, fg = '#f2efe6', font = '700 76px "Inter Tight",system-ui,sans-serif', glow = 0, align = 'center', pad = 24, lines = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); }
  x.fillStyle = fg; x.font = font; x.textAlign = align; x.textBaseline = 'middle';
  if (glow) { x.shadowColor = fg; x.shadowBlur = glow; }
  const L = lines || [text]; const lh = h / L.length;
  L.forEach((t, i) => x.fillText(t, align === 'center' ? w / 2 : pad, lh * (i + .5), w - pad * 2));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
