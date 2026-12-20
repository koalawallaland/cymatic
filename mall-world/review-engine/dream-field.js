// dream-field.js — the layer KT and Astra agreed on 30 Nov – 1 Dec 2026:
//   · four separate values: Resonance, Tension, Anchor, Insanity (Insanity stays owned by dream-loop; this only reads it)
//   · the chat window: followers on a normal morning, then nobody, then Listeners who are not followers
//   · anchors and anomalies: the blanket and the boba stay ordinary; the matcha bottle and the laptop do not
//   · the laptop cartoon: "Oh no" one second before the earthquake, 110/220/330 in its music, still looping on a dead battery
// Measured Schumann readings never feed Insanity. Nothing here explains the connections; the player works them out.
import { keyLabel } from './key-label.js?v=1';
import * as T from 'three';

// Words. Everything marked [ph] is Claude's placeholder for Astra to rewrite; the keys are what the code uses.
export const FIELD_COPY = {
  chat: {
    start: [['mochi_latte', 'gm ☕'], ['keeb_goblin', 'what are we making today']],                                   // [ph]
    door: [['hedgewitch22', 'tell the floof i said hi']],                                                             // [ph]
    kettle: [['mochi_latte', 'pour-over asmr pls'], ['resin_rat', 'the bloom!!']],                                    // [ph]
    speaker: [['keeb_goblin', 'playlist link?']],                                                                     // [ph]
    news: [['resin_rat', 'offshore swarm again huh']],                                                                // [ph]
    stove: [['hedgewitch22', 'egg in a hole supremacy']],                                                             // [ph]
    quake: [['keeb_goblin', 'did anyone else feel that'], ['mochi_latte', 'kt your camera is shaking']],              // [ph]
    blast: [['resin_rat', 'WHAT was that'], ['hedgewitch22', 'kt??']],                                                // [ph]
    lost: [['system', 'connection lost · 0 viewers']],
    limbo: [['system', 'channel_01 is offline.'], ['░░░', 'you can still hear us'], ['░░░', 'we are not your followers']],   // [ph]
    contact: [['110', 'find what is underneath the three tones']],                                                    // [ph]
    parts: [['░░░', 'the machines do not give you what you want first']],                                             // [ph]
    wire: [['░░░', 'the car. go in through the small battery']],                                                      // [ph]
    powered: [['░░░', 'good. one lamp is enough to be found by'], ['h.', 'there is a card in your little machine. read it']],   // [ph]
    built: [['h.', 'it does not need your grid. it never did']],                                                      // [ph]
    field: ['ELECTRICITY POWERS THE INSTRUMENTS. RESONANCE MAKES THEM INTELLIGIBLE.', 'WHEN THE CITY GOES SILENT, YOU MUST LEARN ANOTHER WAY TO LISTEN.', 'THE KEYS WERE MADE OF SOUND AND TEETH.'],   // Astra's foundational lines
  },
  blanket: 'It is only a blanket. That is the point.',                                                               // [ph]
  boba: ['Brown sugar. Still cold.', 'The pearls are exactly as chewy as they should be.', 'Last of it.'],          // [ph]
  bottle: { day: 'Sparkling white-strawberry Uji matcha. The bubbles climb.', limbo: 'The bubbles are going down. The glass rings when you tap it.' },   // [ph]
  cartoon: 'Oh no',
  // KT's body is part of how she perceives. Slow resting heart; standing and running send it racing; when the blood
  // drops, the edges close in and the field shows. [ph] wording.
  greyout: 'The edges close in. Stop. Stand still, or sit, until it passes.',
  recovered: 'It passes. For a little while afterwards you can see where the ground is hurt.',
  greyoutChat: ['░░░', 'you rested. good. now look'],
  lucid: 'You know this is the morning, and that it is not. You stay anyway.',
};

const CX = 870, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function mountField({ scene, world, morning, mobile, player = null, getInsanity = () => 0, getBuilt = () => false }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...extra });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };

  // ---------- Stats ----------
  const st = { resonance: 0, tension: 0, anchor: 20, taps: 0, sips: 0 };
  try { Object.assign(st, JSON.parse(localStorage.getItem('mw-field') ?? '{}')); } catch {}
  if (new URLSearchParams(location.search).has('morning')) Object.assign(st, { resonance: 0, tension: 0, anchor: 20, taps: 0, sips: 0 });
  let saveT = 0; const save = () => { try { localStorage.setItem('mw-field', JSON.stringify(st)); } catch {} };
  const css = document.createElement('style');
  css.textContent = `#field-stats{display:grid;grid-template-columns:auto 1fr;gap:2px 6px;align-items:center;font:10px ui-monospace,Menlo,monospace;letter-spacing:.06em;margin-top:2px}
  #field-stats i{display:block;height:6px;border-radius:4px;background:#ffffff22;overflow:hidden;min-width:70px}#field-stats i b{display:block;height:100%;border-radius:4px;transition:width .5s}
  #field-pulse{display:block;font:10px ui-monospace,Menlo,monospace;letter-spacing:.08em;margin-top:2px;color:#ffb7dd}#field-pulse.fast{color:#ff6b8f}
  #chatwin{position:fixed;z-index:4;left:12px;bottom:max(64px,env(safe-area-inset-bottom));width:min(62vw,250px);font:11px/1.45 ui-monospace,Menlo,monospace;color:#3b2f4a;background:#fdf3fa;border:2px solid #b79be0;border-radius:10px;box-shadow:3px 3px 0 #b79be0aa;overflow:hidden}
  #chatwin header{display:flex;justify-content:space-between;gap:6px;background:linear-gradient(90deg,#c8b3f2,#f6bfd8);color:#fff;font-weight:700;padding:3px 8px;letter-spacing:.04em;text-shadow:0 1px #8a6fc0;cursor:pointer}
  #chatwin ol{list-style:none;margin:0;padding:5px 8px;max-height:104px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}
  #chatwin li b{color:#8a5fd0}#chatwin li.sys{color:#9a8aa8;font-style:italic}#chatwin li.them b{color:#e0457f}
  #chatwin li.field{color:#fff;background:#1b2be0;padding:1px 5px;margin:1px 0;text-shadow:1px 0 #ff2d6f,-1px 0 #36e0ff;letter-spacing:.05em}
  #chatwin.shut ol{display:none}#chatwin.limbo{background:#fbeef9}
  @media (pointer:coarse){#chatwin{left:8px;top:auto;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 190px);width:min(46vw,190px);font-size:10px}#chatwin ol{max-height:74px}}`;
  document.head.append(css);
  const hud = document.getElementById('dream-hud'), stats = document.createElement('div'); stats.id = 'field-stats';
  const pulseEl = document.createElement('span'); pulseEl.id = 'field-pulse'; pulseEl.setAttribute('aria-label', 'heart rate');
  const grey = document.createElement('div'); grey.style.cssText = 'position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 55%,#0000 18%,#d9d4e6cc 62%,#f4f0ffee 100%);transition:opacity .4s'; document.body.append(grey);
  const lucidBtn = document.createElement('button'); lucidBtn.textContent = keyLabel('stay lucid · L'); lucidBtn.hidden = true; lucidBtn.style.cssText = 'position:fixed;z-index:7;left:50%;top:38%;transform:translateX(-50%);padding:9px 16px;border-radius:99px;border:2px solid #ffb7dd;background:#fff8fdee;color:#8a5fd0;font:700 13px ui-monospace,Menlo,monospace;letter-spacing:.08em;box-shadow:0 0 24px #ffd3ec'; document.body.append(lucidBtn);
  let bpm = 48, still = 0, surge = 0, exert = 0, needRest = false, sightT = 0, greyAmt = 0, sight = false, greySaid = false, lucid = false;
  const bars = {}; for (const [k, label, c] of [['resonance', 'RES', '#9fe3ff'], ['tension', 'TEN', '#ff9d6b'], ['anchor', 'ANC', '#ffd3e6']]) { const l = document.createElement('span'); l.textContent = label; const i = document.createElement('i'), b = document.createElement('b'); b.style.background = c; i.append(b); i.setAttribute('role', 'meter'); i.setAttribute('aria-label', k); stats.append(l, i); bars[k] = b; }
  hud?.querySelector('meter')?.after(stats); stats.after(pulseEl);

  // ---------- Chat ----------
  const win = document.createElement('section'); win.id = 'chatwin'; win.innerHTML = '<header><span>channel_01.exe</span><span id="chat-count"></span></header><ol aria-live="polite"></ol>';
  document.body.append(win); const list = win.querySelector('ol'), count = win.querySelector('#chat-count');
  if (mobile) win.classList.add('shut'); win.querySelector('header').onclick = () => win.classList.toggle('shut');
  let listeners = 23, queue = [], nextAt = 0; const fired = new Set();
  const post = (who, text, stamp) => { const li = document.createElement('li'); li.className = who === 'system' ? 'sys' : who === 'FIELD' ? 'field' : ['░░░', 'h.', '110'].includes(who) ? 'them' : '';
    if (who === 'system' || who === 'FIELD') li.textContent = text; else { const b = document.createElement('b'); b.textContent = who + ' '; li.append(b, text); }
    if (stamp) { const t = document.createElement('i'); t.textContent = ' · ' + stamp; t.style.cssText = 'color:#b79be0;font-style:normal;font-size:9px'; li.append(t); }
    list.append(li); while (list.children.length > 7) list.firstChild.remove(); };
  const fire = (key, once = true) => { if (once && fired.has(key)) return; fired.add(key); for (const line of FIELD_COPY.chat[key] ?? []) queue.push(line); };
  addEventListener('mallworld:task', e => { fire(e.detail.id); listeners += 3 + Math.floor(Math.random() * 4); st.anchor = clamp(st.anchor + 9, 0, 100); });
  let fieldLine = 0, fieldAt = 40;
  // A resonant charm hums. Carrying one is a little like having been tuned.
  addEventListener('mallworld:charm', e => { if (e.detail.resonant && st.taps < 12) { st.taps += 2; save(); } if (e.detail.tier === 'mythic' || e.detail.tier === 'epic') post('FIELD', e.detail.tier === 'mythic' ? 'SOMEONE JUST PULLED A TOOTH.' : 'THE MACHINE GAVE SOMETHING BACK.'); });

  // ---------- Anchors and anomalies in the room ----------
  // Matcha bottle on the low table. Bubbles climb on a normal day and sink in limbo.
  const bottle = new T.Group(); bottle.position.set(CX - 4.3, .325, 1.2); scene.add(bottle);
  add(new T.CylinderGeometry(.035, .035, .16, 14), mat('#f7e7ee', { transparent: true, opacity: .45, roughness: .1 }), 0, .08, 0, bottle);
  add(new T.CylinderGeometry(.031, .031, .1, 14), mat('#cfe6b8', { transparent: true, opacity: .8 }), 0, .055, 0, bottle);
  add(new T.CylinderGeometry(.016, .02, .05, 10), mat('#f7e7ee', { transparent: true, opacity: .6 }), 0, .185, 0, bottle); add(new T.CylinderGeometry(.018, .018, .015, 10), mat('#f3a0b8'), 0, .215, 0, bottle);
  const bubbles = []; for (let i = 0; i < 7; i++) bubbles.push(add(new T.SphereGeometry(.004, 5, 4), mat('#ffffff', { emissive: '#ffffff', emissiveIntensity: .5 }), Math.cos(i * 2.4) * .018, .02 + i * .012, Math.sin(i * 2.4) * .018, bottle));
  // Laptop on the desk, playing an original cartoon.
  const lap = new T.Group(); lap.position.set(CX + 5.38, .755, 4.1); lap.rotation.y = Math.PI + .25; scene.add(lap);
  add(new T.BoxGeometry(.34, .014, .23), mat('#e9dff2'), 0, .007, 0, lap);
  const cv = document.createElement('canvas'); cv.width = 192; cv.height = 120; const g = cv.getContext('2d'), tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.magFilter = T.NearestFilter;
  const lidG = new T.Group(); lidG.position.set(0, .014, -.115); lidG.rotation.x = -.3; lap.add(lidG);
  add(new T.BoxGeometry(.34, .22, .01), mat('#e9dff2'), 0, .11, 0, lidG); add(new T.PlaneGeometry(.31, .19), new T.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, .11, .006, lidG);
  let drawT = 0, stare = 0, stareAt = 14, motifAt = 6;
  function drawCartoon(time, mode) {          // mode: 'play' | 'ohno' | 'loop'
    const loopT = mode === 'loop' ? time % 2.2 : time, oh = mode === 'ohno' || (mode === 'loop' && loopT > .5);
    g.fillStyle = mode === 'loop' ? '#f6d9ec' : '#cfeeff'; g.fillRect(0, 0, 192, 120); g.fillStyle = '#fff6c9'; g.beginPath(); g.arc(160, 24, 13, 0, 7); g.fill();
    g.fillStyle = mode === 'loop' ? '#d9c8f2' : '#bfe8b0'; g.fillRect(0, 92, 192, 28);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#ffffff'; const cx = (i * 80 + (oh ? 0 : time * 9)) % 230 - 20; g.fillRect(cx, 18 + i * 9, 26, 7); g.fillRect(cx + 6, 13 + i * 9, 14, 6); }
    const bx = 78, by = oh ? 70 : 70 - Math.abs(Math.sin(time * 4)) * 12;                 // the little guy: a mint dumpling with a sprout
    g.fillStyle = '#a8ecd2'; g.beginPath(); g.ellipse(bx, by, 24, oh ? 19 : 20 + Math.sin(time * 8) * 1.5, 0, 0, 7); g.fill(); g.fillRect(bx - 20, by + 8, 40, 14);
    g.strokeStyle = '#5fb894'; g.lineWidth = 3; g.beginPath(); g.moveTo(bx, by - 19); g.quadraticCurveTo(bx + 3, by - 30, bx + 11, by - 31); g.stroke(); g.fillStyle = '#7fd66f'; g.beginPath(); g.ellipse(bx + 13, by - 32, 6, 3.5, -.4, 0, 7); g.fill();
    const look = stare > 0; g.fillStyle = '#2b2440';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(bx + s * 9, by - 2, oh ? 4.5 : 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx + s * 9 + (look ? 0 : oh ? -1 : 1), by - 3 - (look ? 0 : 1), 1.3, 0, 7); g.fill(); g.fillStyle = '#2b2440'; }
    g.fillStyle = '#f7a8c4'; for (const s of [-1, 1]) g.fillRect(bx + s * 16 - 3, by + 4, 6, 3);
    g.fillStyle = '#2b2440'; if (oh) { g.beginPath(); g.ellipse(bx, by + 8, 3, 4, 0, 0, 7); g.fill(); } else g.fillRect(bx - 4, by + 7, 8, 2);
    if (oh) { g.fillStyle = '#fff'; g.fillRect(112, 30, 62, 26); g.beginPath(); g.moveTo(118, 56); g.lineTo(108, 66); g.lineTo(130, 56); g.fill(); g.fillStyle = '#2b2440'; g.font = 'bold 16px ui-monospace,monospace'; g.fillText(FIELD_COPY.cartoon, 119, 49); }
    if (mode === 'loop') { g.fillStyle = '#2b244022'; for (let y = (time * 30) % 4; y < 120; y += 4) g.fillRect(0, y, 192, 1); }
    tex.needsUpdate = true;
  }
  drawCartoon(0, 'play');
  const motif = vol => { for (const [i, hz] of [110, 220, 330].entries()) morning.sound.tone(hz, morning.sound.now + .1 + i * .9, 1.2, vol, 'sine'); };

  let blanketAt = -99, wasPhase = morning.phase, said = false;
  // A slip: for a few seconds the room is the morning again. Nothing announces it and nothing explains it.
  const slipEl = document.createElement('div'); slipEl.style.cssText = 'position:fixed;inset:0;z-index:3;pointer-events:none;opacity:0;transition:opacity 1.2s;background:radial-gradient(circle at 30% 40%,#fff3d6aa,#ffd9ec55 60%,#0000)'; document.body.append(slipEl);
  let slip = 0, slipAt = 70 + Math.random() * 50, slips = 0;
  const goLucid = () => { if (slip <= 0 || lucid) return; lucid = true; st.lucids = (st.lucids ?? 0) + 1; save(); slip = 12; lucidBtn.hidden = true; st.anchor = clamp(st.anchor + 10, 0, 100); morning.say(FIELD_COPY.lucid, 6); };   // a lucid dreamer can hold a slip open
  lucidBtn.onclick = goLucid; addEventListener('keydown', e => { if (e.code === 'KeyL' && !e.repeat) goLucid(); });
  const SLIP_STAMPS = ['tomorrow 09:14', 'in 3 hours', 'yesterday, again', '11 hours from now'];
  morning.hooks.push(({ dist, home, time }) => {
    if (!home) return null;
    const opts = [];
    if (time - blanketAt > 20) opts.push([dist(CX - 2.9, .15), { label: 'Pull the blanket over you', run: () => { blanketAt = time; st.anchor = clamp(st.anchor + 25, 0, 100); st.tension = clamp(st.tension - 15, 0, 100); morning.say(FIELD_COPY.blanket, 4); save(); } }]);
    if (st.sips < FIELD_COPY.boba.length) opts.push([dist(CX - 4.3, .55), { label: 'Drink the boba', run: () => { morning.say(FIELD_COPY.boba[st.sips++], 3); st.anchor = clamp(st.anchor + 8, 0, 100); save(); } }]);
    opts.push([dist(CX - 4.3, 1.2), { label: 'Tap the glass', run: () => { const limbo = morning.phase === 'limbo'; morning.say(limbo ? FIELD_COPY.bottle.limbo : FIELD_COPY.bottle.day, 4);
      morning.sound.tone(limbo ? 109.62 : 880, morning.sound.now + .02, limbo ? 3 : .5, .05, 'sine'); morning.sound.tone(limbo ? 219.24 : 1760, morning.sound.now + .02, limbo ? 1.5 : .25, .015, 'sine');   // in limbo the glass rings at the fundamental: 7.83 × 14
      if (limbo && st.taps < 5) { st.taps++; save(); } } }]);
    const best = opts.filter(o => o[0] < 1.25).sort((a, b) => a[0] - b[0])[0];
    return best ? best[1] : null;
  });

  const state = { get insanity() { return getInsanity(); }, get tension() { return st.tension; }, get resonance() { return st.resonance; }, get anchor() { return st.anchor; }, get listeners() { return listeners; }, get bpm() { return bpm; }, get sight() { return sight; }, get phase() { return morning.phase; }, get step() { return morning.step; } };
  window.MallWorldState = state;                                              // the shared state Astra asked for: read-only values, one place

  return {
    state, post, fire, get slipping() { return slip > 0; }, get lucid() { return lucid; }, goLucid, forceSlip() { slipAt = 0; }, calm() { st.tension = clamp(st.tension - 20, 0, 100); st.anchor = clamp(st.anchor + 15, 0, 100); save(); },
    update(dt, time, active, home, quiet, refuge=false) {
      const phase = morning.phase, step = morning.step, eT = morning.eventT;
      // ----- stats -----
      if (active) {
        if (refuge) { st.tension=clamp(st.tension-dt*5,0,100);st.anchor=clamp(st.anchor+dt*3.5,0,100); }
        else if (phase === 'day') st.tension = Math.max(0, st.tension - dt * 4);
        else if (phase === 'event') st.tension = clamp(Math.max(st.tension, eT > 5 ? 70 : eT > 1.5 ? 35 : 5), 0, 100);
        else { const target = clamp((home ? 30 : 48) - (step === 'powered' ? 18 : 0) - st.anchor * .2, 4, 100); st.tension += clamp(target - st.tension, -dt * 2, dt * 2); st.anchor = Math.max(0, st.anchor - dt * (home ? .03 : .08)); }
        const res = phase === 'limbo' ? clamp(((window.MallWorldState?.gear ?? {}).resonance ?? 0) + (step === 'contact' ? 0 : 20) + morning.got.length * 12 + (step === 'powered' ? 14 : 0) + st.taps * 2 + (getBuilt() ? 20 : 0), 0, 100) : 0;
        st.resonance += clamp(res - st.resonance, -dt * 6, dt * 6);
        if ((saveT += dt) > 5) { saveT = 0; save(); }
      }
      if (active && player) {                                          // the body: slow at rest, racing on standing or running, greying out past a point
        const speed = refuge?0:Math.hypot(player.vel.x, player.vel.z), moving = speed > .5;
        if (!moving) still += dt; else { if (still > 4) surge = 1; still = 0; }
        surge = Math.max(0, surge - dt / 7); exert = clamp(exert + dt * (speed > 4.5 ? .1 : -.15), 0, 1);      // a long run does it too
        const target = 48 + Math.min(1, speed / 7) * 62 + surge * 46 + exert * 34 + st.tension * .18 - Math.min(12, st.anchor * .1);
        bpm += clamp(target - bpm, -dt * 9, dt * 26);
        greyAmt = clamp(greyAmt + dt * (bpm > 122 ? .45 : -.3), 0, 1);
        // Astra, 2 Dec: a greyout asks you to stop and recover. Pushing into it earns nothing. The sight comes afterwards, once you have rested.
        if (greyAmt > .45 && !greySaid) { greySaid = true; needRest = true; morning.say(FIELD_COPY.greyout, 6); }
        if (needRest && greyAmt === 0 && !moving && bpm < 85) { needRest = false; greySaid = false; sightT = 25 * ((window.MallWorldState?.gear ?? {}).sight ?? 1); morning.say(FIELD_COPY.recovered, 6); if (phase === 'limbo') post(...FIELD_COPY.greyoutChat); }
        sightT = Math.max(0, sightT - dt); sight = sightT > 0;
        grey.style.opacity = quiet ? greyAmt * .5 : greyAmt;
      }
      pulseEl.textContent = '♥ ' + Math.round(bpm) + (sight ? ' · field sight' : needRest ? ' · rest' : ''); pulseEl.classList.toggle('fast', bpm > 110);
      for (const k of ['resonance', 'tension', 'anchor']) bars[k].style.width = Math.round(st[k]) + '%';
      // ----- chat -----
      if (active) {
        if (!said) { said = true; if (phase === 'day') fire('start'); else { fired.add('limbo'); listeners = 3; } }
        if (phase === 'event') { if (eT > 2) fire('quake'); if (eT > 5.6) fire('blast'); if (eT > 7.4) { fire('lost'); listeners = 0; } }
        if (phase === 'limbo'&&!refuge) {
          if (wasPhase !== 'limbo') { listeners = 0; nextAt = time + 6; }
          fire('limbo'); if (fired.has('limbo') && queue.length === 0 && listeners < 3) listeners = 3;
          if (!morning.alertOpen) fire(step);
          if (getBuilt()) fire('built');
          listeners = Math.max(listeners, 3 + Math.round(st.resonance / 6));
          if ((fieldAt -= dt) < 0 && queue.length === 0) { fieldAt = 55 + Math.random() * 40; post('FIELD', FIELD_COPY.chat.field[fieldLine++ % FIELD_COPY.chat.field.length]); }
        }
        wasPhase = phase;
        if (phase === 'limbo' && home && !morning.alertOpen) {
          if (slip > 0) { slip -= dt; lucidBtn.hidden = lucid; if (slip <= 0) { slipEl.style.opacity = 0; lucidBtn.hidden = true; if (!lucid) st.tension = clamp(st.tension + 6, 0, 100); lucid = false; } }
          else if ((slipAt -= dt * (1 + Math.min(st.lucids ?? 0, 4) * .25)) < 0) {   // Astra, 2 Dec: slips follow lucidity, not Insanity. The more often you have stayed, the more often they come slip = 5; slipAt = 80 + Math.random() * 70; slipEl.style.opacity = quiet ? 0 : 1;
            const [who, text] = FIELD_COPY.chat.start[slips % FIELD_COPY.chat.start.length]; post(who, text, SLIP_STAMPS[slips++ % SLIP_STAMPS.length]); }
        } else if (slip > 0) { slip = 0; slipEl.style.opacity = 0; lucidBtn.hidden = true; lucid = false; }
        if (!refuge && queue.length && time > nextAt) { const [who, text] = queue.shift(); post(who, text); nextAt = time + 1.1 + Math.random() * 1.6; }
      }
      win.classList.toggle('limbo', phase === 'limbo'); count.textContent = phase === 'limbo' ? `listeners ${listeners}` : phase === 'event' && eT > 7.4 ? 'offline' : `♥ ${listeners}`;
      // ----- the room's small things, only when you are there -----
      if (!home) return;
      const dir = phase === 'limbo' && slip <= 0 ? -1 : 1;
      if (!quiet) for (const [i, b] of bubbles.entries()) { b.position.y += dir * dt * (.03 + i * .004); if (b.position.y > .1) b.position.y = .012; if (b.position.y < .012) b.position.y = .1; }
      if ((drawT -= dt) < 0) { drawT = quiet ? .5 : .11;
        const mode = phase === 'day' || slip > 0 ? 'play' : phase === 'event' ? (eT > .5 ? 'ohno' : 'play') : 'loop';
        if (phase === 'limbo' && !quiet) { stareAt -= .11; if (stareAt < 0) { stare = 2.2; stareAt = 15 + Math.random() * 12; } if (stare > 0) stare -= .11; } else stare = 0;
        drawCartoon(time, mode);
      }
      if (active && !refuge && !quiet && (motifAt -= dt) < 0) { motifAt = phase === 'day' ? 16 : 34; if (phase === 'day' || (phase === 'limbo' && !morning.alertOpen)) motif(phase === 'day' ? .012 : .02); }
    },
  };
}
