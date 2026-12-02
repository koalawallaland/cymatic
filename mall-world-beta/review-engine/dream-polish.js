// dream-polish.js — the things a player never notices when they are right.
//   · one quiet line saying what the next thing is, so the systems read as one thread and not a pile
//   · nothing from limbo on screen during the normal morning
//   · a folded top bar on phones
//   · resolution that follows the frame rate, and lights that are nowhere near you switched off
import * as T from 'three';

export function mountPolish({ renderer, scene, player, morning, workshop, bloom, dentition, mobile }) {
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
  const maxRatio = renderer.getPixelRatio(); let ratio = maxRatio, acc = 0, frames = 0, settle = 3;
  // ---- lights that are nowhere near you cost nothing ----
  const lights = []; scene.traverse(o => { if (o.isPointLight || o.isSpotLight) lights.push(o); });
  const wp = new T.Vector3(), last = new T.Vector3(1e9, 0, 0);
  const cull = () => { last.copy(player.pos); for (const l of lights) { l.getWorldPosition(wp); const far = wp.distanceTo(player.pos) > 70; if (far && l.visible) { l.visible = false; l.userData.mwCulled = true; } else if (!far && l.userData.mwCulled) { l.visible = true; l.userData.mwCulled = false; } } };
  let text = '';
  return {
    get ratio() { return ratio; }, get lightsOn() { return lights.filter(l => l.visible).length; }, next,
    update(dt, active) {
      document.body.classList.toggle('mw-day', morning.phase !== 'limbo');
      const t = next(); if (t !== text) { text = t; line.textContent = t; }
      if (player.pos.distanceTo(last) > 35) cull();
      if (!active) return; acc += dt; frames++;
      if (acc >= 1.5) { const fps = frames / acc; acc = 0; frames = 0; if (settle > 0) { settle--; return; }
        const want = fps < 26 ? Math.max(.5, ratio * .82) : fps > 52 ? Math.min(maxRatio, ratio * 1.12) : ratio;
        if (Math.abs(want - ratio) > .02) { ratio = want; renderer.setPixelRatio(ratio); dispatchEvent(new Event('resize')); settle = 1; } }
    },
  };
}
