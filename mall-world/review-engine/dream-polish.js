// dream-polish.js — the things a player never notices when they are right.
//   · one quiet line saying what the next thing is, so the systems read as one thread and not a pile
//   · nothing from limbo on screen during the normal morning
//   · a folded top bar on phones
//   · resolution that follows the frame rate, and lights that are nowhere near you switched off
import * as T from 'three';

export function mountPolish({ renderer, scene, player, morning, workshop, bloom, dentition, mobile, getPost = () => null }) {
  const $ = id => document.getElementById(id);
  // ---- the thread ----
  const line = document.createElement('p'); line.id = 'thread'; line.setAttribute('aria-live', 'polite');
  const css = document.createElement('style');
  css.textContent = `#thread{margin:4px 0 0;max-width:150px;font:10px/1.35 ui-monospace,Menlo,monospace;letter-spacing:.04em;color:#ffe9a8}#thread:empty{display:none}
  body.mw-day #keys-btn,body.mw-day #dex-btn,body.mw-day #crystals-btn,body.mw-day #book-btn,body.mw-day #keys{display:none!important}
  #hud-more{min-width:42px}@media (pointer:coarse){#hud.fold .mw-extra{display:none!important}}@media not (pointer:coarse){#hud-more{display:none}}`;
  document.head.append(css); ($('field-pulse') ?? $('dream-hud'))?.after(line);
  const next = () => {
    if (morning.phase !== 'limbo' || morning.step !== 'powered') return '';
    if (!workshop.card) return '▸ a card is waiting on the Pomera';
    if (workshop.parts.length < 4 && !workshop.built) return `▸ find the Spiritoscope parts · ${workshop.parts.length}/4 · the card lists them`;
    if (!workshop.door) return '▸ your east wall hums · K · three notes, low to high';
    if (!workshop.built) return '▸ assemble it at the workshop bench';
    if (bloom.healed === 0) return '▸ ask it what it needs · then heal a patch of ground · the hail knows the note';
    if (!dentition.key) return '▸ the velvet case in the workshop';
    if (!dentition.door) return '▸ carry the tooth to the atrium and listen';
    if (!dentition.heard) return '▸ Chamber 019 · listen through the tooth';
    return bloom.healed < bloom.patches.length ? `▸ ground held · ${bloom.healed}/${bloom.patches.length}` : '';
  };
  // ---- phone top bar: keep Pause, the place menu and the map; fold the rest behind one button ----
  const hud = $('hud');
  if (hud && mobile) { const keep = new Set(['pause', 'destination', 'map', 'atlas-open', 'hud-more']); const more = document.createElement('button'); more.id = 'hud-more'; more.type = 'button'; more.textContent = '⋯'; more.setAttribute('aria-label', 'More controls'); more.setAttribute('aria-expanded', 'false');
    for (const c of [...hud.children]) if (!keep.has(c.id) && !/fixed/.test(c.style.position)) c.classList.add('mw-extra');
    hud.prepend(more); hud.classList.add('fold'); more.onclick = () => { const open = hud.classList.toggle('fold'); more.setAttribute('aria-expanded', String(!open)); }; }
  // ---- resolution follows the frame rate ----
  // It only ever counts real time between frames, so a slow graphics chip is noticed too. Each change costs a hitch, so it
  // drops in big steps, climbs once after a long good spell, and stays put after a second drop.
  const maxRatio = renderer.getPixelRatio(); let ratio = mobile ? Math.min(1.5, maxRatio) : maxRatio, acc = 0, frames = 0, settle = 3, drops = 0, good = 0, wall = 0;
  if (ratio !== maxRatio) { renderer.setPixelRatio(ratio); dispatchEvent(new Event('resize')); }
  // ---- lights that are nowhere near you cost nothing ----
  const lights = []; scene.traverse(o => { if (o.isPointLight || o.isSpotLight) lights.push(o); });
  const wp = new T.Vector3(), last = new T.Vector3(1e9, 0, 0);
  const cull = () => { last.copy(player.pos); for (const l of lights) { l.getWorldPosition(wp); const far = wp.distanceTo(player.pos) > 70; if (far && l.visible) { l.visible = false; l.userData.mwCulled = true; } else if (!far && l.userData.mwCulled) { l.visible = true; l.userData.mwCulled = false; } } };
  // ---- a phone lights the scene with the few lamps that matter ----
  // Every lamp in the scene is worked out for every pixel, and a change in how many there are makes the browser rebuild every
  // material, mid-step. So on touch screens: always the same number, the strongest where you are, and blanks to fill in.
  const LAMPS = 6, blanks = []; let lamps = [], lampAt = 0, findAt = 0;
  if (mobile) for (let i = 0; i < LAMPS; i++) { const l = new T.PointLight('#000', 0, 1); l.name = 'blank lamp'; l.position.set(0, -500, 0); scene.add(l); blanks.push(l); }
  const lit = l => { for (let n = l; n; n = n.parent) if (!n.visible) return false; return true; };
  const chooseLamps = () => {
    if ((findAt -= .3) <= 0) { findAt = 5; lamps = []; scene.traverse(o => { if (o.isPointLight && !blanks.includes(o)) lamps.push(o); }); }   // rooms are built as you reach them
    const on = []; for (const l of lamps) { if (!lit(l) || l.intensity <= 0) { l.layers.mask = 0; continue; }
      l.getWorldPosition(wp); const d = wp.distanceTo(player.pos), reach = l.distance || 40;
      const s = d > reach + 14 ? 0 : l.intensity / (1 + Math.max(0, d - 3) ** 2) * (l.layers.mask ? 1.25 : 1);   // the one already lit keeps its place, so two equals don't flicker
      if (s > 0) on.push([s, l]); else l.layers.mask = 0; }
    on.sort((a, b) => b[0] - a[0]).forEach(([, l], i) => { l.layers.mask = i < LAMPS ? 1 : 0; }); blanks.forEach((l, i) => { l.layers.mask = i < LAMPS - Math.min(LAMPS, on.length) ? 1 : 0; });
  };
  const places = new Map(), aside = [], box = new T.Box3(); let turn = -1;
  function measure(c) {
    let n = 0, moves = false; c.traverse(o => { n++; if (o.isSkinnedMesh || o.isLight && !o.isPointLight) moves = true; });   // people walk off; a sun lights places it isn't in
    if (moves || n < 25) { places.delete(c); return; }
    box.setFromObject(c); if (box.isEmpty()) return; const p = places.get(c) ?? { at: new T.Vector3(), ball: new T.Sphere() }; p.at.copy(c.position); box.getBoundingSphere(p.ball); places.set(c, p);
  }
  let text = '';
  return { ball: o => { const p = places.get(o); return p?.at.equals(o.position) ? p.ball : null; },   // where a big place is, for the mirror (dream-look.js)
    get lamps() { return [...lamps, ...blanks].filter(l => l.layers.mask).length; },
    get ratio() { return ratio; },
    // The mall is one scene, and most of it is hundreds of metres away and out of sight. While the frame is drawn, big places
    // past the edge of view are put aside, and nothing in them (or in anything switched off) has its position worked out.
    beforeDraw(camera) {
      const all = scene.children; aside.length = 0;
      { const c = all[turn = (turn + 1) % all.length]; if (c?.visible && c.children.length) measure(c); }   // one place a frame, round and round: rooms get built as you reach them
      for (const c of all) { let on = c.visible; if (on) { const p = places.get(c); if (p && p.at.equals(c.position) && p.ball.center.distanceTo(camera.position) - p.ball.radius > camera.far + 30) { on = c.visible = false; aside.push(c); } } c.matrixWorldAutoUpdate = on; }
    },
    afterDraw() { for (const c of aside) c.visible = true; aside.length = 0; }, get aside() { return places.size; },
    get lightsOn() { return lights.filter(l => l.visible).length; }, next,
    update(dt, active) {
      document.body.classList.toggle('mw-day', morning.phase !== 'limbo');
      const t = next(); if (t !== text) { text = t; line.textContent = t; }
      if (mobile) { if ((lampAt -= dt) <= 0) { lampAt = .3; chooseLamps(); } } else if (player.pos.distanceTo(last) > 35) cull();
      const now = performance.now(), gap = (now - wall) / 1000; wall = now; if (!active || gap > .5) return; acc += gap; frames++;
      if (acc >= 1.5) { const fps = frames / acc; acc = 0; frames = 0; if (settle > 0) { settle--; return; }
        good = fps > 57 ? good + 1 : 0; const floor = mobile ? 1 : .5;   /* under this, signs can't be read */
        if (fps < 30 && drops && getPost()?.goLite?.()) { settle = 1; return; }   // still slow after one drop: the glow goes before the picture gets any softer
        const want = fps < (mobile ? 45 : 26) ? Math.max(floor, ratio * .8) : good >= 6 && drops < 2 ? Math.min(maxRatio, ratio * 1.2) : ratio; if (want < ratio) drops++; if (want !== ratio) good = 0;
        if (Math.abs(want - ratio) > .02) { ratio = want; renderer.setPixelRatio(ratio); dispatchEvent(new Event('resize')); settle = 1; } }
    },
  };
}
