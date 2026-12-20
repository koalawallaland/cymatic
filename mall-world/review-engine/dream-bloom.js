// dream-bloom.js — healing the ground. Patches of the world are poisoned. You seed each one with a culture of
// bacteria and feed the culture with the right harmonic on the pocket instrument until the patch comes back.
//
// What is real and what is story is kept apart on the card, the same way the Spiritoscope's is:
//   REAL  — the organisms and what they do. Geobacter turns dissolved uranium into a solid that stays put (it does
//           not make it less radioactive). Deinococcus radiodurans survives radiation that would kill almost anything
//           and has been engineered to break down solvents and mercury in mixed waste. Ideonella sakaiensis eats PET.
//   STORY — that a harmonic of 7.83 Hz feeds them. That part is the game's.
// Wording marked [ph] is Claude's placeholder for Astra.
import * as T from 'three';

export const BLOOM_COPY = {
  patches: [
    { id: 'street', label: 'the kerb outside your place', poison: 'uranium in the runoff', bug: 'Geobacter sulfurreducens', pad: 2, colour: ['#7dff8a', '#3dffd0'],
      real: 'REAL · Geobacter breathes metal. It turns dissolved uranium into a solid that stays in the soil. The ground is still radioactive, but the water stops carrying it.',
      done: 'The runoff clears. What was moving is held.' },                                                                 // [ph]
    { id: 'atrium', label: 'the atrium planter', poison: 'solvent and mercury', bug: 'Deinococcus radiodurans', pad: 4, colour: ['#ff7ad9', '#b48cff'],
      real: 'REAL · Deinococcus rebuilds its own shattered DNA. Engineered strains break down solvents and convert mercury inside radioactive waste, where nothing else lives.',
      done: 'The planter smells like rain. Something small and green is already there.' },                                   // [ph]
    { id: 'hotel', label: 'the lobby carpet', poison: 'plastic, ground into everything', bug: 'Ideonella sakaiensis', pad: 0, colour: ['#8fd6ff', '#fff3a8'],
      real: 'REAL · Ideonella was found living on bottles at a recycling plant. Two enzymes let it take PET apart and eat the pieces.',
      done: 'The carpet is softer. The glitter in it is gone.' },                                                            // [ph]
  ],
  story: 'STORY · They answer to one harmonic of 7.83 Hz. Find it on the instrument and keep time.',                         // [ph]
  seed: 'Seed the patch', feed: 'Feed the culture', healed: 'This ground is held.',
};

export function mountBloom({ scene, player, morning, keys, positions, field = null, mobile }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .9, ...extra });
  let st = {}; try { st = JSON.parse(localStorage.getItem('mw-bloom') ?? '{}'); } catch {}
  if (new URLSearchParams(location.search).has('morning')) st = {};
  const save = () => { try { localStorage.setItem('mw-bloom', JSON.stringify(st)); } catch {} };
  const where = { street: [884, 11.5], atrium: [(positions.atrium?.[0] ?? 0) + 5.5, (positions.atrium?.[1] ?? 16) - 5], hotel: [(positions.hotel?.[0] ?? -20) + 2.5, (positions.hotel?.[1] ?? 0) + 2.5] };
  // The patch is a stain that rings like a struck plate: soft ragged edge, still rings, brighter at the heart. White, so each state tints it.
  const stain = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N * 2 - 1, v = j / N * 2 - 1, a = Math.atan2(v, u), r = Math.hypot(u, v);
      const edge = .8 + .07 * Math.sin(a * 5 + 1) + .05 * Math.sin(a * 9 + 2.4) + .03 * Math.sin(a * 17), body = Math.max(0, Math.min(1, (edge - r) / .16));
      const line = Math.pow(Math.abs(Math.cos(r * 17 + .55 * Math.sin(a * 6))), 5), k = body * (.2 + .5 * line + .45 * Math.exp(-r * r * 9));
      const o = (j * N + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = 255; im.data[o + 3] = Math.min(255, k * 255); }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; })();
  const patches = BLOOM_COPY.patches.map(def => {
    const [x, z] = where[def.id], g = new T.Group(); g.position.set(x, .02, z); scene.add(g);
    const bad = new T.Mesh(new T.PlaneGeometry(3.7, 3.7), new T.MeshBasicMaterial({ map: stain, color: '#c8ff3a', transparent: true, opacity: .32, depthWrite: false })); bad.rotation.x = -Math.PI / 2; g.add(bad);
    const good = new T.Mesh(new T.PlaneGeometry(3.7, 3.7), new T.MeshBasicMaterial({ map: stain, color: def.colour[0], transparent: true, opacity: 0, depthWrite: false })); good.rotation.x = -Math.PI / 2; good.position.y = .005; g.add(good);
    const motes = []; for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.SphereGeometry(.025, 6, 5), new T.MeshBasicMaterial({ color: '#e6ff7a' })); m.userData.a = i * 2.4; m.userData.r = .3 + (i % 4) * .3; g.add(m); motes.push(m); }
    const sprouts = []; for (let i = 0; i < 7; i++) { const a = i * 2.39, r = .25 + (i % 3) * .4, s = new T.Group(); s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      const stem = new T.Mesh(new T.CylinderGeometry(.008, .012, .22, 5), mat('#5fb86a')); stem.position.y = .11; const bud = new T.Mesh(new T.SphereGeometry(.045, 8, 6), mat(def.colour[i % 2], { emissive: def.colour[i % 2], emissiveIntensity: .35 })); bud.position.y = .24; s.add(stem, bud); s.scale.setScalar(0); g.add(s); sprouts.push(s); }
    const beam = new T.Mesh(new T.CylinderGeometry(.12, .5, 14, 10, 1, true), new T.MeshBasicMaterial({ color: def.colour[0], transparent: true, opacity: .28, depthWrite: false, side: T.DoubleSide })); beam.position.y = 7; beam.visible = false; g.add(beam);
    return { def, x, z, g, bad, good, motes, sprouts, beam, get p() { return st[def.id] ?? 0; }, set p(v) { st[def.id] = v; } };
  });

  // ---- the culture, on screen ----
  const css = document.createElement('style');
  css.textContent = `#bloom{position:fixed;z-index:6;left:50%;top:max(120px,15vh);transform:translateX(-50%);width:min(92vw,360px);padding:10px 12px;border-radius:14px;background:#07060cee;border:2px solid var(--b,#7dff8a);color:#eafff0;font:11px/1.45 ui-monospace,Menlo,monospace;box-shadow:0 0 30px var(--b,#7dff8a)44}
  #bloom[hidden]{display:none}#bloom canvas{position:static;inset:auto;display:block;width:100%;aspect-ratio:2;border-radius:9px;background:#000}#bloom h3{margin:0 0 4px;font:700 12px ui-monospace,Menlo,monospace;letter-spacing:.1em;color:var(--b)}
  #bloom p{margin:6px 0 0}#bloom .story{color:#ffd3ec}#bloom i{display:block;height:6px;border-radius:4px;background:#ffffff22;margin-top:6px;overflow:hidden}#bloom i b{display:block;height:100%;background:var(--b);transition:width .3s}
  #bloom button{float:right;font:inherit;color:#07060c;background:var(--b);border:0;border-radius:8px;padding:3px 8px}
  @media (pointer:coarse){#bloom{top:max(96px,12vh);font-size:10px}#bloom .real{display:none}#bloom.done .real{display:block}}`;
  document.head.append(css);
  const el = document.createElement('section'); el.id = 'bloom'; el.hidden = true; el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<button type="button">close</button><h3></h3><canvas width="360" height="180" aria-hidden="true"></canvas><i role="meter" aria-label="culture growth"><b></b></i><p class="hint"></p><p class="real"></p><p class="story"></p>';
  document.body.append(el); const cv = el.querySelector('canvas'), g2 = cv.getContext('2d'), bar = el.querySelector('i b');
  let open = null, pulse = 0, wrong = 0, lastNote = -9, drawT = 0;
  const colonies = Array.from({ length: 5 }, (_, i) => ({ x: 50 + i * 65 + (i % 2) * 12, y: 60 + (i * 53) % 70, s: .6 + (i % 3) * .25, ph: i * 1.7 }));
  const close = () => { open = null; el.hidden = true; keys.hide?.(); };
  el.querySelector('button').onclick = close;
  const show = patch => { open = patch; el.hidden = false; el.style.setProperty('--b', patch.def.colour[0]); el.classList.toggle('done', patch.p >= 1);
    el.querySelector('h3').textContent = `${patch.def.bug} · ${patch.def.poison}`; el.querySelector('.real').textContent = patch.def.real; el.querySelector('.story').textContent = BLOOM_COPY.story; keys.show(); };
  function draw(time, patch) {                                     // generative colonies: rosettes of light that open as the culture grows
    // Feed the picture back into itself, slightly turned, so the light smears into marbled currents before it fades.
    g2.globalCompositeOperation = 'source-over'; g2.save(); g2.globalAlpha = .9; g2.translate(180, 90); g2.rotate(Math.sin(time * .4) * .012); g2.scale(1.012, 1.012); g2.drawImage(cv, -180, -90); g2.restore();
    g2.fillStyle = '#00000022'; g2.fillRect(0, 0, 360, 180); g2.globalCompositeOperation = 'lighter';
    const p = patch.p, [c1, c2] = patch.def.colour;
    for (let i = 0; i < 40; i++) { g2.fillStyle = i % 3 ? '#ffffff14' : c2 + '22'; g2.fillRect((i * 97 + time * (3 + i % 5)) % 360, (i * 53 + Math.sin(time * .3 + i) * 8) % 180, 1.5, 1.5); }
    for (const c of colonies) { const R = (6 + 34 * p) * c.s * (1 + pulse * .25), petals = 5 + Math.round(p * 6);
      for (let k = 0; k < 70 + p * 160; k++) { const a = k * 2.399 + c.ph, rr = Math.sqrt(k / (70 + p * 160)) * R * (1 + .28 * Math.sin(a * petals + time * .8 + c.ph)); 
        g2.fillStyle = (k % 4 ? c1 : c2) + (wrong > 0 ? '30' : '66'); g2.fillRect(c.x + Math.cos(a) * rr + Math.sin(time * 2 + k) * .6, c.y + Math.sin(a) * rr, 1.6, 1.6); } }
  }
  addEventListener('mallworld:note', e => {
    if (!open || open.p >= 1) return; const t = performance.now() / 1000, right = e.detail.index === open.def.pad;
    const now = morning.sound.now, away = Math.abs(e.detail.index - open.def.pad);
    if (right) { const inTime = t - lastNote > .35; open.p = Math.min(1, open.p + (inTime ? .07 : .02) * ((window.MallWorldState?.gear ?? {}).feed ?? 1));   // a good crystal in the instrument feeds them faster
      pulse = 1; lastNote = t; save();                                                                    // steady feeding grows them; mashing barely does
      morning.sound.tone(e.detail.hz, now + .01, 2.6, .05, 'sine');                                        // the ground answers in unison: one clean note, held
      if (open.p >= 1) { el.classList.add('done'); morning.say(open.def.done, 7); field?.calm(); field?.post('FIELD', 'A PATCH OF GROUND IS HELD.'); morning.sound.tone(e.detail.hz * 2, now + .9, 3.2, .03, 'sine'); } }   // a soft octave above, then silence. No chime.
    else { wrong = .6; open.p = Math.max(0, open.p - .015);
      morning.sound.tone(e.detail.hz + away * 4, now + .01, 1.5, .06, 'sine'); }                           // the ground answers out of tune: it beats against your note, faster the farther you are from the right one
  });

  morning.hooks.push(({ dist }) => {
    if (morning.phase !== 'limbo') return null;
    for (const patch of patches) if (dist(patch.x, patch.z) < 2.4) return patch.p >= 1 ? { label: BLOOM_COPY.healed, run: () => show(patch) } : { label: open === patch ? BLOOM_COPY.feed + ' · play the instrument' : BLOOM_COPY.seed, run: () => show(patch) };
    return null;
  });

  const HZ = [14, 21, 28, 35, 42, 56].map(n => 7.83 * n); let hum = null;
  const humOf = () => { if (hum) return hum; const ac = morning.sound.ctx; if (!ac) return null; const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; g.gain.value = 0; o.connect(g).connect(ac.destination); o.start(); return hum = { ac, o, g }; };
  return {
    patches, get healed() { return patches.filter(p => p.p >= 1).length; }, show, close,
    update(dt, time, quiet) {
      const limbo = morning.phase === 'limbo'; pulse = Math.max(0, pulse - dt * 2.5); wrong = Math.max(0, wrong - dt);
      { let near = null, nd = 9; if (limbo) for (const q of patches) { const d = Math.hypot(player.pos.x - q.x, player.pos.z - q.z); if (q.p < 1 && d < nd) { near = q; nd = d; } }
        const h = near || hum ? humOf() : null; if (h) { const t = h.ac.currentTime; if (near) { h.o.frequency.setTargetAtTime(HZ[near.def.pad] * (1 + Math.sin(time * 5.3 + near.x) * .012 * (1 - near.p)), t, .05); h.g.gain.setTargetAtTime(.035 * (1 - nd / 9) * (1 - near.p * .6), t, .4); } else h.g.gain.setTargetAtTime(0, t, 1.2); } }
      for (const patch of patches) { patch.g.visible = limbo; if (!limbo) continue; const p = patch.p;
        patch.bad.material.opacity = (1 - p) * (quiet ? .85 : .78 + Math.sin(time * 3 + patch.x) * .16); patch.good.material.opacity = p * .85; if (!quiet) patch.bad.rotation.z = Math.sin(time * .23 + patch.x) * .12;
        for (const m of patch.motes) { m.visible = p < 1; const a = m.userData.a + (quiet ? 0 : time * .4); m.position.set(Math.cos(a) * m.userData.r, .25 + Math.sin(time + m.userData.a) * .12 + .3, Math.sin(a) * m.userData.r); }
        patch.beam.visible = p < 1 && !!field?.state.sight;                            // in a greyout you can see where the ground is hurt, from anywhere
        patch.sprouts.forEach((s, i) => s.scale.setScalar(Math.max(0, Math.min(1, p * 1.6 - i * .09)))); }
      if (open) { if (Math.hypot(player.pos.x - open.x, player.pos.z - open.z) > 4) close(); else { bar.style.width = Math.round(open.p * 100) + '%';
          el.querySelector('.hint').textContent = open.p >= 1 ? BLOOM_COPY.healed : open.p > 0 ? `growing · pad ${open.def.pad + 1} · keep time` : 'one note feeds them. the wrong ones shake. listen for the one that holds still.';
          if ((drawT -= dt) < 0) { drawT = quiet ? .4 : .07; draw(time, open); } } }
    },
  };
}
