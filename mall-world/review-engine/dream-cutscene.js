// dream-cutscene.js — animated cutscenes in the engine (KT, 22 Dec 2026). The director takes the camera for a few
// seconds: letterbox bars, shots that move between keyframes, KT acting through her rig (where she faces, a flinch,
// where she looks), and a title card. Skip with E, Esc, Enter or Space, the SKIP button, or A or B on a controller.
// Time is the game's own (update(dt)), so the film tools can step through a cutscene frame by frame.
// Automated browsers don't get cutscenes (navigator.webdriver), so test routes keep their timing; ?cutscenes turns them on.
// The title card is our own design (KT, 22 Dec: softer and dreamier): a frosted plum pill with a pink-to-cyan glow and Fraunces italic (OFL), not any game's interface art.
// Words on screen are Claude's placeholders [ph] for Astra.
import * as T from 'three';

const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // in and out
const lerp = (a, b, k) => a + (b - a) * k;
const v3 = a => new T.Vector3(a[0], a[1], a[2]);

export function mountDirector({ camera, player, avatar, mobile, isQuiet = () => false }) {
  const calm = () => isQuiet() || matchMedia('(prefers-reduced-motion: reduce)').matches;   // quiet mode or reduced motion: each shot holds still, no shake
  const q = new URLSearchParams(location.search);
  const allowed = q.has('cutscenes') || !navigator.webdriver;
  const css = document.createElement('style');
  css.textContent = `#cut{position:fixed;inset:0;z-index:8;pointer-events:none}#cut[hidden]{display:none}
  #cut i{position:absolute;left:0;right:0;height:0;background:#07040b;transition:height .45s cubic-bezier(.2,.8,.2,1)}#cut i.t{top:0}#cut i.b{bottom:0}#cut.on i{height:11.5vh}
  @font-face{font-family:'Fraunces';font-style:italic;font-weight:500;font-display:swap;src:url(fonts/files/fraunces-latin-500-italic.woff2) format('woff2')}
  #cut-card{position:absolute;left:max(22px,env(safe-area-inset-left));bottom:calc(11.5vh + 64px);max-width:min(560px,86vw);padding:12px 30px 13px 24px;border-radius:999px;
  background:linear-gradient(100deg,#3a1d52e8,#2a2256e0 58%,#1d3550e0);box-shadow:0 0 0 1px #ffd1f399,0 0 34px #ff8fdc55,0 0 70px #8fe9ff33;
  opacity:0;transform:translateY(10px);filter:blur(6px);transition:opacity .7s ease,transform .9s cubic-bezier(.2,.8,.2,1),filter .7s ease}
  #cut-card.in{opacity:1;transform:none;filter:none}
  #cut-card b{display:block;font:500 italic clamp(26px,4.4vw,48px)/1.02 'Fraunces',Georgia,serif;color:#fff;text-shadow:0 0 14px #ff7fd6aa,0 0 2px #fff}
  #cut-card small{display:block;margin-top:6px;font:600 clamp(12px,1.4vw,14px) ui-monospace,Menlo,monospace;letter-spacing:.24em;color:#ffd9f4;text-transform:lowercase}
  #cut-card::after{content:'';position:absolute;left:26px;right:30px;bottom:6px;height:2px;border-radius:2px;background:linear-gradient(90deg,#ff8fdc,#d9c2ff,#8fe9ff);opacity:0;transition:opacity .9s .3s}#cut-card.in::after{opacity:.85}
  #cut-skip{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:calc(11.5vh + 12px);pointer-events:auto;padding:8px 14px;min-height:44px;border:1px solid #ffffff55;border-radius:999px;background:#07040bcc;color:#f4ecfb;font:600 12px ui-monospace,monospace;letter-spacing:.14em}
  #cut-line{position:absolute;left:0;right:0;bottom:calc(11.5vh + 64px);text-align:center;font:italic 500 clamp(15px,2.1vw,22px)/1.35 "Inter Tight",system-ui,sans-serif;color:#fff;text-shadow:0 2px 12px #000c;padding:0 8vw;opacity:0;transition:opacity .4s}#cut-line.in{opacity:1}
  @media (prefers-reduced-motion: reduce){#cut i,#cut-card,#cut-card::after{transition:none;filter:none}}
  #cut-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  body.mw-cut :is(#use,#quiet-bar,#tooth-chip,#objective,#zone,#mode-toast,#drone-prompt,#drone-toast,#dash,#jump,#touch,#hud,#dream-hud,#chatwin,#pd-dock,#view-mode,#sig,#atmosphere,#hint){visibility:hidden!important}`;
  document.head.append(css);
  const el = document.createElement('div'); el.id = 'cut'; el.hidden = true; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Cutscene');
  el.innerHTML = '<i class="t"></i><i class="b"></i><div id="cut-card"><b></b><small></small></div><p id="cut-line" aria-live="polite"></p><button id="cut-skip" type="button">' + (mobile ? 'SKIP ›' : 'SKIP · E ›') + '</button>';
  document.body.append(el);
  const sr = document.createElement('p'); sr.id = 'cut-sr'; sr.setAttribute('aria-live', 'polite'); document.body.append(sr);   // what the card says, for screen readers
  const card = el.querySelector('#cut-card'), cardT = card.querySelector('b'), cardS = card.querySelector('small'), line = el.querySelector('#cut-line');

  let seen = new Set(); try { seen = new Set(JSON.parse(localStorage.getItem('mw-cut') || '[]')); } catch {}
  let cur = null;   // { id, shots, i, t, total, onEnd, title }
  const from = new T.Vector3(), to = new T.Vector3(), lf = new T.Vector3(), lt = new T.Vector3(), look = new T.Vector3();

  function finish(skipped) {
    if (!cur) return; const c = cur; cur = null;
    el.classList.remove('on'); card.classList.remove('in'); line.classList.remove('in'); setTimeout(() => { if (!cur) el.hidden = true; }, 450);
    document.body.classList.remove('mw-cut'); player.frozen = c.wasFrozen; Object.assign(avatar.actor, { show: false, face: null, brace: 0, look: null, mood: null });
    if (c.fov) { camera.fov = c.fov; camera.updateProjectionMatrix(); }
    dispatchEvent(new CustomEvent('mallworld:cut-end', { detail: { id: c.id, skipped } }));
    c.onEnd?.(skipped);
  }
  // A cutscene: shots in order. Each shot has dur (s) and either fixed or moving camera keys:
  //   { dur, cam: [x,y,z] | [[x,y,z],[x,y,z]], at: [x,y,z] | [[...],[...]], fov, kt: { face, brace, look:[x,y,z], show }, say, card:[title, sub], act(t, k) }
  // cam and at may also be functions of k (0..1 through the shot) returning [x,y,z], for shots that follow KT.
  function play(id, shots, { once = true, onEnd, force = false } = {}) {
    if (!allowed && !force) { onEnd?.(true); return false; }
    if (cur || (once && seen.has(id))) { onEnd?.(true); return false; }
    if (once) { seen.add(id); try { localStorage.setItem('mw-cut', JSON.stringify([...seen])); } catch {} }
    cur = { id, shots, i: -1, t: 0, onEnd, wasFrozen: !!player.frozen, fov: camera.fov };
    player.frozen = true; player.keys?.clear?.(); player.touchInput = null; avatar.actor.show = true; document.body.classList.add('mw-cut');
    el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    dispatchEvent(new CustomEvent('mallworld:cut-start', { detail: { id } }));
    next(); return true;
  }
  function next() {
    cur.i++; cur.t = 0; const s = cur.shots[cur.i]; if (!s) return finish(false);
    if (s.kt) { const a = avatar.actor; if ('face' in s.kt) a.face = s.kt.face; if ('brace' in s.kt) a.brace = s.kt.brace; if ('mood' in s.kt) a.mood = s.kt.mood; if ('look' in s.kt) a.look = s.kt.look ? v3(s.kt.look) : null; }
    if (s.card) { cardT.textContent = s.card[0]; cardS.textContent = s.card[1] || ''; card.classList.add('in'); sr.textContent = s.card[0] + (s.card[1] ? ', ' + s.card[1] : ''); } else if (s.card === false) card.classList.remove('in');
    if (s.say !== undefined) { line.textContent = s.say || ''; line.classList.toggle('in', !!s.say); }
  }
  function place(s, k) {
    const still = calm(), e = still ? 1 : ease(k);
    const cam = typeof s.cam === 'function' ? s.cam(e) : Array.isArray(s.cam[0]) ? (from.set(...s.cam[0]), to.set(...s.cam[1]), from.lerp(to, e).toArray()) : s.cam;
    const at = typeof s.at === 'function' ? s.at(e) : Array.isArray(s.at[0]) ? (lf.set(...s.at[0]), lt.set(...s.at[1]), lf.lerp(lt, e).toArray()) : s.at;
    camera.position.set(cam[0], cam[1], cam[2]); look.set(at[0], at[1], at[2]); camera.lookAt(look);
    const fov = Array.isArray(s.fov) ? lerp(s.fov[0], s.fov[1], e) : s.fov;
    if (fov && Math.abs(camera.fov - fov) > .01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (s.shake && !still) { const a = s.shake(k); camera.rotation.z += (Math.random() - .5) * a; camera.position.y += (Math.random() - .5) * a * .4; }
  }
  const skip = () => { if (cur) finish(true); };
  el.querySelector('#cut-skip').addEventListener('click', skip);
  addEventListener('keydown', e => { if (!cur || e.repeat || !document.getElementById('intro')?.hidden || document.querySelector('dialog[open]')) return;   // a held key, the pause screen or a dialog never skips
    if (['KeyE', 'Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); skip(); } }, true);

  return {
    play, skip, get active() { return !!cur; }, get id() { return cur?.id ?? null; }, allowed, seen, get state() { return cur && { i: cur.i, t: cur.t, n: cur.shots.length }; },
    // After the avatar has placed the camera: move the cutscene on and take the camera.
    update(dt) {
      if (!cur) return false;
      const s = cur.shots[cur.i]; cur.t += dt; const k = Math.min(1, cur.t / s.dur);
      s.act?.(cur.t, k); if (!cur) return false;
      place(s, k);
      if (cur.t >= s.dur) next();
      return true;
    },
  };
}

// ---- The scenes ----

// The morning breaks (the event, at home): the needle, Boba, the flash outside the west window, the lights dying.
// Runs alongside dream-morning's own timeline for the event (needle .4 s, rumble 1.5 s, the light at 5 s, the blow at 6.4 s).
export function limboScene({ player, CX = 870 }) {
  const kt = () => [player.pos.x, 1.35, player.pos.z];
  const tall = typeof innerHeight === 'number' && innerHeight > innerWidth;   // a phone held upright: keep her in the narrow frame
  const west = -Math.PI / 2, WINDOW = [CX - 7.1, 1.75, 0];   // the window is on the west wall
  return [
    { dur: 1.7, cam: [[CX + .55, 1.5, 3.2], [CX + .8, 1.35, 3.5]], at: [CX + 1.6, .97, 4.68], fov: [44, 38], say: '',
      act: (t) => { if (t > .9 && player.seat) player.stand(); } },   // off camera, she is already out of the chair
    { dur: 1.6, cam: tall ? [[CX - 5.7, .7, 3.3], [CX - 5.4, .64, 3.4]] : [[CX - 4.35, .52, 3.6], [CX - 4.1, .48, 3.7]], at: tall ? [CX - 3.0, .5, 4.3] : [CX - 2.8, .5, 4.1], fov: 44, kt: { look: [CX - 2.75, .4, 4.15] } },   // Boba, three-quarter: ears up, staring at the door
    // Over her shoulder, pushing in on the west window as the light comes up behind it.
    { dur: 1.7, cam: k => { const [x, , z] = kt(); return [Math.min(CX + 6.6, x + 2.3) - .7 * k, 1.8, tall ? z + .12 : z - .75 + .15 * k]; }, at: WINDOW, fov: [50, 38], kt: { face: west, mood: 'wary', look: WINDOW }, shake: k => .008 + .03 * k * k },
    // The light. No sound. Close on her face, dead still.
    { dur: 1.22, cam: k => { const [x, , z] = kt(); return [x - 1.3 + .12 * k, 1.5, z - .62]; }, at: () => { const [x, , z] = kt(); return [x, 1.47, z]; }, fov: [36, 31], kt: { brace: .3, mood: 'shock', look: WINDOW } },
    // It arrives: from the far end of the room, low, with everything in the window coming at us past her.
    { dur: 1.7, cam: k => { const [x, , z] = kt(); return [Math.min(CX + 6.7, x + 1.75), 1.2 + .12 * k, z + .5 - .25 * k]; }, at: () => { const [x, , z] = kt(); return [x - 4, 1.6, z - (tall ? 1.1 : 2.0)]; }, fov: [70, 60], kt: { brace: 1, mood: 'shock' }, shake: k => .3 * (1 - k) ** 2 },
    // And stops. Glass, books and keycaps hang in the air; she lowers her arms and looks at them.
    { dur: 3.8, cam: k => { const [x, , z] = kt(), a = tall ? -.5 + .35 * k : -1.0 + .75 * k; return [Math.min(CX + 6.6, x + Math.cos(a) * 1.9), 1.2 + .5 * k, z + Math.sin(a) * 1.9]; },
      at: k => { const [x, , z] = kt(); return tall ? [x - .3 * k, 1.42 + .1 * k, z - .12 * k] : [x - .5 - .9 * k, 1.42 + .1 * k, z - .2 - .5 * k]; }, fov: [48, 60], kt: { brace: 0, mood: 'wary', look: [CX + 2.6, 2.1, 1.2] }, shake: () => .002 },
  ];
}

// Arriving somewhere for the first time: the camera starts in front of KT, swings round behind her while she looks
// about, and the place's name slides in.
export function arrivalScene({ player, avatar, title, sub }) {
  const reach = (x, z, a, want) => Math.max(1.2, Math.min(want, avatar.room(x, z, Math.sin(a), Math.cos(a), want) - .15));
  const yaw0 = player.yaw;
  const cam = k => {
    const x = player.pos.x, z = player.pos.z, a = yaw0 + (1 - k) * Math.PI * .92, r = reach(x, z, a, lerp(4.2, 3.1, k));
    return [x + Math.sin(a) * r, lerp(2.7, 2.05, k), z + Math.cos(a) * r];
  };
  const at = k => [player.pos.x - Math.sin(yaw0) * 1.2 * k, lerp(1.5, 1.35, k), player.pos.z - Math.cos(yaw0) * 1.2 * k];
  const fx = Math.sin(yaw0), fz = Math.cos(yaw0);
  return [
    { dur: 1.3, cam: k => cam(k * .45), at: k => at(k * .45), fov: [46, 50], card: [title, sub], kt: { face: yaw0 + Math.PI, look: [player.pos.x - fz * 3, 1.9, player.pos.z + fx * 3] } },
    { dur: 1.5, cam: k => cam(.45 + k * .55), at: k => at(.45 + k * .55), fov: [50, 70], kt: { look: [player.pos.x + fz * 3 - fx * 4, 1.7, player.pos.z - fx * 3 - fz * 4] } },
    { dur: .35, cam: () => cam(1), at: () => at(1), fov: 70, card: false, kt: { look: null, face: null } },
  ];
}

// Sky Node: the first time something answers the signal. The desk lights, the camera cranes up to the rings over the
// control room, then looks back down at KT looking up. Sky Node sits at x + SX (dream-sky-node.js); z is the hall's own.
export function skyAnswerScene({ player, SX = 12000 }) {
  const rings = [SX, 5.05, -49.6];
  return [
    { dur: 1.5, cam: [[SX + 1.4, 1.35, -54.4], [SX + .9, 1.25, -54.9]], at: [SX, 1.0, -56.8], fov: [40, 36], kt: { look: [SX, 1, -56.8] } },
    { dur: 2.6, cam: [[SX - 2.5, 1.4, -46], [SX - 3, 2.6, -44.5]], at: [[SX, 2.0, -52], rings], fov: [52, 60], card: ['Something answers', 'Sky Node · 45F'], kt: { look: rings } },
    { dur: 2.4, cam: k => { const dx = rings[0] - player.pos.x, dz = rings[2] - player.pos.z, n = Math.hypot(dx, dz) || 1, a = .5 + .4 * k;
        return [player.pos.x + dx / n * 1.7 + dz / n * a, .75 + .15 * k, player.pos.z + dz / n * 1.7 - dx / n * a]; },
      at: k => [player.pos.x, 1.5 + .1 * k, player.pos.z], fov: 50, card: false, kt: { look: rings } },
  ];
}

// The Pink Shrine, the first time: low under the blossom looking up the spire (as in the reel KT sent), a slow pass
// round the pagoda, then down behind KT where the walk begins. `at` is the pagoda's place in the world.
export function shrineScene({ player, at }) {
  const [px, pz] = at, P = (x, y, z) => [px + x, y, pz + z];
  return [
    { dur: 2.8, cam: [P(-4.4, .9, 11.5), P(-3.7, 1.15, 10.6)], at: [P(-.4, 11, 0), P(0, 13.5, 0)], fov: [54, 46], card: ['Pink Shrine', 'spring · always'] },
    { dur: 2.4, cam: [P(9, 4.8, 12), P(6.2, 3.6, 15.5)], at: [P(0, 7, 0), P(0, 5.5, 0)], fov: 50 },
    { dur: 1.9, cam: k => [lerp(px + 2.4, player.pos.x, k), lerp(3.2, 2.05, k), lerp(pz + 24, player.pos.z + 3.1, k)], at: k => [player.pos.x, lerp(3.5, 1.35, k), lerp(pz + 8, player.pos.z - 1.2, k)], fov: [50, 70], card: false },
  ];
}
