// dream-signal.js — under the mall, past the guards, the scout finds Kudos (KT, 25 Dec 2026).
// Chapter I's 'lower' beat, between Sonny's Daycare and the Mushroom Trail:
//   sneak  → from the escalator bay to the Poolrooms, past the guards who already walk that floor (dream-pursuit.js).
//   launch → at the small pool KT sends the scout up. Its noise fills the guards' radios, so they leave.
//   tune   → the scout throws its picture on the steam. It comes and goes; hold it three times while it is clear.
//   talk   → Kudos, in Odaiba. One press, one line, so nobody misses any of it.
//   follow → the mushrooms by the pool have woken. They lead to the trail.
// createSignal keeps the steps and the save and knows nothing about three.js, so tests/mall-world-signal.test.mjs can run it.
// Words are Claude's placeholders for Astra [ph]. Kudos is only a shape in the light: how he looks is KT's to decide.
export const SIGNAL_KEY = 'mw-kudos-v1', NEED = 3;
export const TALK = [
  ['Kudos', 'KT? Say something. Say anything.'],
  ['KT', 'It’s me. I’m under the mall. Where are you?'],
  ['Kudos', 'Odaiba. I went out for coffee and the sky was painted on. Every door just goes to more mall.'],
  ['KT', 'Sonny’s safe. She’s in her room with the lights on.'],
  ['Kudos', 'Okay. Then we can do this.'],
  ['Kudos', 'The screens here all say it was an accident. They all have CRYNET’s name on them.'],
  ['Kudos', 'There are mushrooms coming up through the tiles. They’re humming.'],
  ['KT', 'Here too. I think they’re the same ones.'],
  ['Kudos', 'Then wake yours up. I’ll look for the other end.'],
];
const GOALS = {
  sneak: 'Stay out of the guards’ light. The Poolrooms are past the food court.',
  launch: 'Send the scout up over the small pool.',
  tune: 'Someone is on the other end. When the picture clears, hold it.',
  talk: 'It’s him.',
  quiet: 'The Poolrooms are past the food court.',
  back: 'The scout is still up. Go back to the small pool.',
  follow: 'The mushrooms by the pool are awake. Follow them.',
};
// How clear the picture is, 0 to 1. Each catch leaves it clearer; each miss makes the next clear moment longer.
export const clarity = (t, caught = 0, missed = 0) => { const s = .5 + .5 * Math.sin(t * 1.55 + Math.sin(t * .6) * .9); return Math.min(1, Math.max(0, s * (1.06 + missed * .1) + caught * .05)); };
export const CLEAR = .72;

export function createSignal({ storage = null } = {}) {
  let met = false, launched = false, caught = 0, missed = 0, line = -1;
  try { const v = JSON.parse(storage?.getItem(SIGNAL_KEY) || 'null'); met = v?.v === 1 && v.met === true; launched = met || v?.v === 1 && v.up === true; } catch {}
  const save = () => { try { storage?.setItem(SIGNAL_KEY, JSON.stringify({ v: 1, up: true, met })); } catch {} };
  return {
    get met() { return met; }, get caught() { return caught; }, get missed() { return missed; }, get line() { return TALK[line] ?? null; }, get left() { return TALK.length - 1 - line; },
    step(inPools) { return met ? 'follow' : !inPools && !launched ? 'sneak' : !launched ? 'launch' : caught < NEED ? 'tune' : 'talk'; },
    goal(inPools, { guards = true, near = true } = {}) { const s = this.step(inPools); return s === 'sneak' && !guards ? GOALS.quiet : (s === 'tune' || s === 'talk') && !near ? GOALS.back : GOALS[s]; },
    launch() { launched = true; save(); }, get launched() { return launched; },
    hold(clear) { if (!launched || caught >= NEED) return false; if (clear >= CLEAR) { caught++; missed = 0; return true; } missed = Math.min(5, missed + 1); return false; },
    next() { if (caught < NEED || met) return null; if (line < TALK.length - 1) return TALK[++line]; met = true; save(); return null; },
  };
}

const POOL = [715, -330.5], STAND = [715, -335], LANDING = [690, -307.6], CAPS = [718.9, -335.1];

export async function mountSignal({ scene, player, avatar = null, morning, concourse, pursuit, beat, onward }) {
  const T = await import('three'); let store = null; try { store = globalThis.localStorage; } catch {}
  let leaving = false, quiet = false;
  const sig = createSignal({ storage: store }), on = () => (beat() === 'lower' || leaving) && morning.phase === 'limbo';
  { const css = document.createElement('style'); css.textContent = '#concourse-map{transition:opacity .4s}body.signal-live #concourse-map{opacity:0}'; document.head.append(css); }   // the map would sit on top of him
  const root = new T.Group(); root.name = 'signal'; root.visible = false; scene.add(root);
  const add = (geo, m, x, y, z, to = root) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; };

  // ---- the picture on the steam ----
  const W = 320, H = 200, art = document.createElement('canvas'), out = document.createElement('canvas'); art.width = out.width = W; art.height = out.height = H;
  { const g = art.getContext('2d'), sky = g.createLinearGradient(0, 0, 0, 120); sky.addColorStop(0, '#2f7fae'); sky.addColorStop(1, '#ffc7dc'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff3f8'; for (const [x, y, r] of [[50, 26, 13], [68, 24, 17], [88, 29, 12], [218, 40, 11], [236, 35, 16], [256, 41, 12], [150, 18, 9], [162, 16, 12]]) { g.beginPath(); g.ellipse(x, y, r * 1.5, r * .7, 0, 0, 7); g.fill(); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const w = 46 - i * 9, x = 160 + s * (150 - i * 34), y = 48 + i * 12, h = 112 - i * 21; g.fillStyle = ['#c98d74', '#b97a6e', '#a56a6b', '#8f5d68'][i]; g.fillRect(x - w / 2, y, w, h); g.fillStyle = '#ffe2a0'; for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(x, y + h * (.28 + k * .42), w * .2, Math.PI, 0); g.rect(x - w * .2, y + h * (.28 + k * .42), w * .4, h * .13); g.fill(); } }   // two rows of old-town fronts, lit from inside
    const fl = g.createLinearGradient(0, 118, 0, H); fl.addColorStop(0, '#8c6673'); fl.addColorStop(1, '#4b3a55'); g.fillStyle = fl; g.beginPath(); g.moveTo(120, 118); g.lineTo(200, 118); g.lineTo(W, 160); g.lineTo(W, H); g.lineTo(0, H); g.lineTo(0, 160); g.fill();
    g.save(); g.translate(62, 14); g.fillStyle = '#d9cfd9'; g.beginPath(); g.ellipse(160, 126, 25, 6, 0, 0, 7); g.fill(); g.fillStyle = '#8fdcf0'; g.beginPath(); g.ellipse(160, 124.5, 21, 4, 0, 0, 7); g.fill(); g.fillStyle = '#d9cfd9'; g.fillRect(157, 104, 6, 20); g.restore();
    g.save(); g.translate(-78, 4); const B = '#171226'; g.fillStyle = g.strokeStyle = B; g.lineCap = g.lineJoin = 'round';                                                      // him, against the light: standing, one arm up, a deck in the other hand
    g.beginPath(); g.ellipse(160, 88, 11.5, 13.5, 0, 0, 7); g.fill(); g.fillRect(155, 98, 10, 10); g.beginPath(); g.moveTo(134, 118); g.quadraticCurveTo(136, 106, 152, 105); g.lineTo(168, 105); g.quadraticCurveTo(184, 106, 186, 118); g.lineTo(181, 164); g.lineTo(139, 164); g.fill();
    g.lineWidth = 11; g.beginPath(); g.moveTo(182, 115); g.lineTo(200, 96); g.lineTo(203, 70); g.stroke(); g.beginPath(); g.moveTo(138, 116); g.lineTo(130, 138); g.lineTo(146, 149); g.stroke(); g.lineWidth = 15; g.beginPath(); g.moveTo(149, 160); g.lineTo(146, 197); g.moveTo(171, 160); g.lineTo(175, 197); g.stroke();
    g.fillStyle = '#6fe9e0'; g.fillRect(142, 141, 26, 15); g.fillStyle = '#0d1408'; g.fillRect(145, 144, 20, 9); const gl = g.createRadialGradient(155, 146, 2, 155, 146, 40); gl.addColorStop(0, '#6fe9e077'); gl.addColorStop(1, '#6fe9e000'); g.fillStyle = gl; g.fillRect(110, 100, 90, 90);
    g.strokeStyle = '#ffd3e6aa'; g.lineWidth = 1.6; g.beginPath(); g.arc(160, 88, 12.5, -2.6, -.4); g.stroke(); g.restore(); }
  const o = out.getContext('2d'), tex = new T.CanvasTexture(out); tex.colorSpace = T.SRGBColorSpace; let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const noise = document.createElement('canvas'); noise.width = noise.height = 128; { const n = noise.getContext('2d'), d = n.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { const v = rnd() * 255; d.data[i] = v * .85; d.data[i + 1] = v; d.data[i + 2] = v; d.data[i + 3] = 255; } n.putImageData(d, 0, 0); }
  const paint = (k, calm) => { o.globalAlpha = 1; o.fillStyle = '#0c2430'; o.fillRect(0, 0, W, H); o.globalAlpha = .12 + k * .88; const tear = (1 - k) * (calm ? 6 : 34);
    for (let y = 0; y < H; y += 8) o.drawImage(art, 0, y, W, 8, (rnd() - .5) * tear, y, W, 8); o.globalAlpha = (1 - k) * .8; const ox = calm ? 0 : rnd() * 128 | 0, oy = calm ? 0 : rnd() * 128 | 0; for (let x = -ox; x < W; x += 128) for (let y = -oy; y < H; y += 128) o.drawImage(noise, x, y); o.globalAlpha = .13; o.fillStyle = '#000'; for (let y = 0; y < H; y += 3) o.fillRect(0, y, W, 1); o.globalAlpha = 1; tex.needsUpdate = true; };
  const steamM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { map: { value: tex }, uA: { value: 0 }, uT: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float uA, uT; varying vec2 vU; void main(){ vec2 p = vU; p.x += sin(p.y * 9. + uT * .8) * .004; vec4 c = texture2D(map, p); float e = smoothstep(0., .13, vU.x) * smoothstep(1., .87, vU.x) * smoothstep(0., .16, vU.y + sin(vU.x * 14. + uT) * .025) * smoothstep(1., .86, vU.y + sin(vU.x * 11. - uT * .7) * .03); gl_FragColor = vec4(c.rgb * 1.25, e * uA); }' });
  const screen = add(new T.PlaneGeometry(6.4, 4), steamM, POOL[0], 2.3, POOL[1] + 1.1); screen.rotation.y = Math.PI; screen.renderOrder = 4;
  const beamM = new T.MeshBasicMaterial({ color: '#8ff0ea', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), beam = add(new T.ConeGeometry(2.8, 1.1, 28, 1, true), beamM, POOL[0], 3.95, POOL[1] + 1.1); beam.scale.z = .12;

  // ---- the scout ----
  let scout = null, asked = false, up = 0; const fetchScout = () => { if (asked) return; asked = true; import('./scout-model.js?v=1').then(m => m.loadScout(T, .85)).then(s => { scout = s; scout.visible = false; root.add(s); }).catch(e => console.warn('the scout did not load; the signal still works', e)); };

  // ---- the mushrooms: asleep until he has spoken ----
  const caps = [['#8ff0c8', 0, 0, .34], ['#c9a4ff', .42, .22, .26], ['#ffb65c', -.4, .16, .29], ['#8ff0c8', .72, -.12, .17], ['#c9a4ff', -.68, -.14, .19], ['#ffb65c', .16, .42, .16]].map(([c, x, z, s]) => { const g = new T.Group(); g.position.set(CAPS[0] + x, .02, CAPS[1] + z); root.add(g); const m = new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(.7), emissive: c, emissiveIntensity: .4, roughness: .5 });
    add(new T.CylinderGeometry(.05, .085, .55, 12), new T.MeshStandardMaterial({ color: '#f4eadb', emissive: c, emissiveIntensity: .18, roughness: .7 }), 0, .27, 0, g); const cap = add(new T.SphereGeometry(.3, 24, 12, 0, 6.3, 0, 1.6), m, 0, .5, 0, g); cap.scale.y = .72; for (let k = 0; k < 5; k++) add(new T.SphereGeometry(.035, 8, 6), new T.MeshBasicMaterial({ color: '#fffaf2' }), Math.cos(k * 1.3) * .19, .5 + .14 + (k % 2) * .03, Math.sin(k * 1.3) * .19, g); g.userData = { s, m }; g.scale.setScalar(.001); return g; });
  // where to stand: a soft ring on the tiles, until the scout is up
  const ring = add(new T.RingGeometry(.5, .62, 40), new T.MeshBasicMaterial({ color: '#d8ff3e', transparent: true, opacity: .7, depthWrite: false }), STAND[0], .035, STAND[1]); ring.rotation.x = -Math.PI / 2;

  const tone = (hz, at, dur, vol, type = 'sine') => { try { const s = morning.sound; s.tone(hz, s.now + at, dur, vol, type); } catch {} };
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), still = () => calm.matches || quiet, guardsOn = () => !!pursuit && globalThis.document?.getElementById('guards')?.checked !== false, d2 = p => Math.hypot(player.pos.x - p[0], player.pos.z - p[1]);
  const chased = () => !!pursuit?.level?.guards.some(g => ['spot', 'chase', 'wind', 'swing', 'rest'].includes(g.mode));
  let t = 0, clear = 0, fade = 0, grow = sig.met ? 1 : 0, painted = 0, told = false, turned = false;
  const speak = () => { const l = sig.line; if (l) { morning.say((l[0] === 'KT' ? '' : l[0] + ': ') + '“' + l[1] + '”', 12); tone(l[0] === 'KT' ? 520 : 330, 0, .1, .018, 'triangle'); } };

  morning.hooks.unshift(({ active }) => {
    if (!active || !on() || !concourse.inside || player.seat || leaving) return null; const step = sig.step(concourse.inPools);
    if (step === 'follow') return d2(CAPS) > 2.1 ? null : { label: 'Follow the mushrooms', chapterGate: true, run() { leaving = true; tone(523, 0, .5, .03); tone(659, .15, .5, .03); tone(784, .3, .8, .03); if (!onward()) { leaving = false; morning.say('The next part could not save. Allow browser storage before leaving.', 6); } } };
    if (step === 'sneak' || d2(STAND) > 2.4) return null;
    if (step === 'launch') return chased() ? null : {   // a guard is on her: leave the button to the paint and the lockers
      label: 'Send the scout up', run() { sig.launch(); t = 0; up = 0; if (pursuit) pursuit.rest = true; morning.say(guardsOn() ? 'It hums. Every radio on this floor fills with the same hum, and the guards walk off to find out why.' : 'It hums, and the water hums back.', 6); for (let i = 0; i < 5; i++) tone(180 + i * 60, i * .09, .16, .03, 'sawtooth'); } };
    if (step === 'tune') return { label: clear >= CLEAR ? 'Hold it · clear' : 'Hold the signal', run() { const got = sig.hold(clear); if (got) { tone(440 * [1, 1.25, 1.5][sig.caught - 1], 0, .5, .05); if (sig.caught === NEED) { sig.next(); speak(); } else morning.say(['Someone is standing there.', 'He’s waving.'][sig.caught - 1], 4); } else { tone(140, 0, .16, .03, 'square'); morning.say('Too much snow. Wait for it to clear.', 3); } } };
    return { label: sig.left ? 'Keep talking' : '“I will.”', run() { const l = sig.next(); if (l) speak(); else { morning.say('The steam closes over him. By the pool, something starts to hum.', 6); [392, 494, 587].forEach((h, i) => tone(h, .4 + i * .3, 1.4, .03)); } } };
  });

  return {
    get step() { return sig.step(concourse.inPools); }, get met() { return sig.met; }, get clear() { return clear; }, get caught() { return sig.caught; }, get line() { return sig.line; }, get near() { return on() && concourse.inside && d2(STAND) < 3; },
    objective: () => !on() ? '' : leaving ? '' : !concourse.inside ? Math.hypot(player.pos.x - 708, player.pos.z + 230) < 60 ? 'Take the escalator back down.' : 'The way on is under the mall. Pause, and choose Continue Chapter I.' : sig.goal(concourse.inPools, { guards: guardsOn(), near: d2(STAND) < 3.2 }),
    // Where the chapter puts her: at the foot of the escalator, or back by the pool if she has already reached him.
    place() { const [x, z] = sig.launched ? STAND : LANDING; player.stand?.(); player.pos.set(x, player.pos.y, z); player.vel.set(0, 0, 0); player.yaw = sig.met ? -2.4 : sig.launched ? Math.PI : 0; player.pitch = 0; },
    get launched() { return sig.launched; },
    update(dt, active, calmer = false) { quiet = calmer; document.body.classList.toggle('under-mall', concourse.inside);
      const here = on() && concourse.inside; root.visible = here; document.body.classList.toggle('signal-live', here && sig.step(true) === 'tune' && up > .5 || here && sig.step(true) === 'talk'); if (!here) { if (turned && avatar?.actor) { avatar.actor.face = null; turned = false; } if (told && pursuit) { pursuit.rest = false; told = false; } return; }
      fetchScout(); t += dt; const step = sig.step(concourse.inPools), live = step === 'tune' || step === 'talk';
      if (pursuit && (live || sig.met) && !pursuit.rest) pursuit.rest = true; told = told || live || sig.met;
      { const watch = live && d2(STAND) < 3 && Math.hypot(player.vel.x, player.vel.z) < .2, act = avatar?.actor; if (act && watch !== turned) { turned = watch; act.face = watch ? Math.atan2(POOL[0] - 1.2 - player.pos.x, POOL[1] + 1.1 - player.pos.z) : null; } }   // she watches him, unless you walk her somewhere
      up = Math.max(0, Math.min(1, up + (live ? dt / 1.8 : -dt / 1.4))); const e = up * up * (3 - 2 * up);
      if (scout) { scout.visible = up > .01; scout.position.set(STAND[0] + (POOL[0] - STAND[0]) * e, 1.2 + e * 3.1 + (still() ? 0 : Math.sin(t * 2.3) * .05), STAND[1] + .6 + (POOL[1] + 1.1 - STAND[1] - .6) * e); scout.rotation.y = Math.PI + (still() ? 0 : Math.sin(t * .7) * .12); }
      clear = step === 'tune' ? up < 1 ? 0 : clarity(t, sig.caught, sig.missed) : step === 'talk' ? Math.min(1, clear + dt * 1.5) : Math.max(0, clear - dt);
      fade += ((live && up > .85 ? .94 : 0) - fade) * Math.min(1, dt * 2.2); steamM.uniforms.uA.value = fade; steamM.uniforms.uT.value = still() ? 0 : t; beamM.opacity = fade * .1; screen.visible = beam.visible = fade > .01;
      if (screen.visible && (painted -= dt) <= 0) { painted = still() ? .25 : .07; paint(step === 'talk' ? .82 + clear * .12 : clear * .9, still()); }
      grow = Math.min(1, grow + (sig.met ? dt / 2.4 : 0)); caps.forEach((g, i) => { const k = Math.max(0, Math.min(1, grow * 1.9 - i * .16)), b = 1 + (still() ? 0 : Math.sin(t * 2 + i * 1.3) * .04); g.visible = k > 0; g.scale.setScalar(Math.max(.001, g.userData.s / .22 * k * b)); g.userData.m.emissiveIntensity = .36 + (still() ? 0 : Math.sin(t * 2.4 + i) * .14); }); ring.visible = step === 'launch'; ring.material.opacity = still() ? .7 : .5 + Math.sin(t * 3) * .25;
    },
  };
}
