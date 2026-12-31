// other-end.js: The Other End. Kudos, in the Odaiba mall at night, finds his half of the mushroom network and answers home.
// First person all the way: he is only ever a pair of hands (KT, 27 Dec 2026). The mall: venusfort-world.js. Rules and words: other-end-game.js.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BloomEffect, Effect, EffectAttribute, EffectComposer, EffectPass, RenderPass, SMAAEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from 'postprocessing';
import * as P from './venusfort-plan.js?v=2';
import { buildVenusFort } from './venusfort-world.js?v=look8';
import { mend } from './mend.js?v=1';
import { makeLook } from './look.js?v=look10';
import { carve, mirrorOnly, rect } from './maps-look.js?v=look8';
import { makeHands } from './flight222-cast.js?v=look8';
import { AIM, CAPS, EVERY, PATCHES, ROOT, ROUNDS, SAY, STAND, START, TRAVEL, stroll, join, load, makeLink, makeTune, near, save } from './other-end-game.js?v=last1';
import { makeWeb } from './other-end-web.js?v=last1';
import { makeSound } from './other-end-sound.js?v=1';
import { rootPlace } from './spore-web.js?v=web14';
import { chapterHandoff } from './chapter-demo.js?v=web14';
const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), TEST = q.has('test'), small = Math.min(innerWidth, innerHeight) < 600, TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, calmQ = matchMedia('(prefers-reduced-motion:reduce)'), calm = () => calmQ.matches;
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, turn = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));
const EYE = 1.68, WALK = 3.2, RUN = 5.6, tall = () => innerWidth < innerHeight;

/* ---------- picture ---------- */
const R = new T.WebGLRenderer({ canvas: $('stage'), powerPreference: 'high-performance', preserveDrawingBuffer: TEST }); let dpr = TEST ? 1 : Math.min(devicePixelRatio, small ? 1.4 : 1.6); R.setPixelRatio(dpr); R.toneMapping = T.NoToneMapping;
const cam = new T.PerspectiveCamera(66, 1, .05, 420); cam.rotation.order = 'YXZ'; const W = buildVenusFort(T, { renderer: R, mobile: small, merge: g => mend(mergeGeometries(g, false)) }), scene = W.scene; scene.add(cam);
W.setZone('fort', 2); W.setOpen(false); for (const k in W.coins) W.coins[k].visible = false; for (const k in W.plaques) W.plaques[k].visible = false;
W.sky.top.value.set('#05061f'); W.sky.low.value.set('#1a1d55'); W.sky.cloud.value.set('#2a2f6c'); W.sun.intensity *= .55; W.glow = .62;   // after closing: night outside the painted night
const web = makeWeb({ scene, mobile: small }), look = makeLook({ renderer: R, scene, mobile: small, still: calm() });
{ const lvl = () => cam.position.y > .2 && cam.position.y < P.F3 + .3, f = look.floor({ strength: .42, rough: .85, blur: 1.5, x: -30.5, z: 0, w: 221, d: 36, y: 0, when: lvl }); carve(f, [rect(-141, -18, 80, 18)], [rect(-36, 7, -24, 17)]); mirrorOnly(look, scene, o => W.reads.has(o.material) || web.wet.has(o)); }
const hands = makeHands({ phone: small }); hands.group.visible = false; cam.add(hands.group); look.hide.push(hands.group); const palm = new T.PointLight('#8dffd0', 0, 1.6, 1.8); hands.group.add(palm);
const comp = new EffectComposer(R, { frameBufferType: T.HalfFloatType, multisampling: small ? 0 : 4 }), PP = { Effect, EffectAttribute }; comp.addPass(new RenderPass(scene, cam));
comp.addPass(new EffectPass(cam, ...(small ? [new SMAAEffect()] : []), new BloomEffect({ mipmapBlur: true, luminanceThreshold: .72, luminanceSmoothing: .3, intensity: small ? .8 : .95, radius: .72 }), new ToneMappingEffect({ mode: ToneMappingMode.AGX }), new VignetteEffect({ darkness: .46, offset: .24 }), look.grade(PP, 'night')));
const fit = () => { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = tall() ? 74 : 64; cam.updateProjectionMatrix(); R.setSize(w, h); comp.setSize(w, h); }; addEventListener('resize', fit); fit();

/* ---------- state ---------- */
const sound = makeSound(), kept = load(), S = { at: 'title', t: 0, all: 0, woke: kept.at === 'walk' ? kept.woke : PATCHES.length, reach: 0, press: 0, tap: 0, hold: false, idle: 0, warm: 0, bob: 0, step: 0, lit: 0, seat: 0 }, me = { ...START, y: 0, pitch: .03 }, keys = new Set(), joy = { x: 0, y: 0, id: null }; let tune = makeTune(), link = makeLink();
let sayFor = 0; const say = (k, s = 4) => { $('say').textContent = SAY[k][0]; $('zh').textContent = SAY[k][1]; $('words').classList.add('on'); sayFor = s; }, hush = () => { sayFor = 0; $('words').classList.remove('on'); };
const GOAL = { walk: ['Follow the mushrooms.', '跟著蘑菇走。'], tune: ['Hold a cap until the light meets the white mark. Then let go.', '按住蘑菇，光碰到白線就放開。'], call: ['Watch the light. Then send it back.', '看光怎麼來，再照樣傳回去。'], answer: ['Your turn. Tap the same rhythm.', '換你了，點出一樣的節奏。'], both: ['Tap when the pink light lands.', '粉紅色的光到的時候，點一下。'] };   // [ph]
const goal = k => { $('goal').hidden = !k; if (k && $('goalEn').textContent !== GOAL[k][0]) { $('goalEn').textContent = GOAL[k][0]; $('goalZh').textContent = GOAL[k][1]; } };
const act = (en, zh, cls = '') => { const b = $('act'), k = en + cls; b.hidden = !en; $('game').classList.toggle('asking', !!en && !cls.includes('line')); if (b.dataset.k !== k) { b.dataset.k = k; b.className = 'btn go ' + cls; $('actT').innerHTML = en ? `${en}<small lang="zh-Hant">${zh}</small>` : ''; } };
function to(at) { S.at = at; S.t = 0; keys.clear(); joy.x = joy.y = 0; S.hold = false; const g = $('game').classList; g.toggle('walking', at === 'walk'); g.toggle('linked', at === 'link' || at === 'done'); ENTER[at]?.(); }
const ENTER = {
  walk() { goal('walk'); },
  tune() { goal('tune'); Object.assign(S, { seat: 1 }); web.root_(); say('root', 4.5); sound.warm(.3); save({ at: 'tune', woke: S.woke }); },
  link() { sound.hold(220, 0, AIM, false); goal('call'); S.lit = 1; act('', ''); link = makeLink(); link.t = -2.4; say('hum3', 3.6); sound.warm(.7); save({ at: 'link', woke: S.woke }); },
  done() { goal(''); act('', ''); $('pulses').replaceChildren(); join(); rootPlace('odaiba'); try { $('next').href = chapterHandoff('other', 'shrine', 'angel-machine.html'); } catch {}   // saved now, so a reload during the ending keeps it
    sound.joined(); sound.warm(1); },
  end() { hush(); $('skip').hidden = true; web.st.link = web.st.fine = 1; $('end').hidden = false; $('next').focus({ preventScroll: true }); },
};
function begin() { sound.start(); $('title').hidden = true; $('top').hidden = false; document.activeElement?.blur?.(); for (let k = 0; k < S.woke; k++) web.wake(k, true); const at = kept.at;
  if (at === 'walk') { if (S.woke) { const p = PATCHES[S.woke - 1]; me.x = p.x; me.z = p.z - Math.sign(p.z) * 1.4; } to('walk'); if (!S.woke) setSay = 1.2; } else { sit(); if (at === 'link') { tune.i = CAPS.length; web.root_(true); } to(at); } }
let setSay = 0; const seatX = () => STAND.x + (tall() ? .75 : 0), sit = () => Object.assign(me, { x: seatX(), z: STAND.z, yaw: STAND.yaw });
function skip() { sound.start(); hush(); if (S.at === 'walk') { while (S.woke < PATCHES.length) web.wake(S.woke++, true); sit(); to('tune'); } else if (S.at === 'tune') { tune.i = CAPS.length; to('link'); } else if (S.at === 'link') { S.warm = S.lit = 1; web.st.fine = 1; to('done'); } else if (S.at === 'done') to('end'); }

/* ---------- each part ---------- */
function touch() { const k = S.woke; web.wake(k); S.woke++; S.press = 1; sound.touch(k); say_('p' + k); save({ at: 'walk', woke: S.woke }); act('', ''); }
const say_ = k => { if (SAY[k]) say(k); };
const PART = {
  title() { me.yaw = PI / 2 + Math.sin(S.all * .12) * .12; },
  walk(dt) {
    if (setSay > 0 && (setSay -= dt) <= 0) say('start', 4.6);
    const f = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - joy.y, s = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) + joy.x, l = Math.hypot(f, s), v = l > .08 ? Math.min(1, l) * (keys.has('ShiftLeft') || joy.far ? RUN : WALK) : 0;
    S.v = ease(S.v ?? 0, v, 9, dt); if (S.v > .05) { if (l > .08) { S.dx = (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) / l; S.dz = (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) / l; } const n = Math.max(1, Math.ceil(S.v * dt / .12)), a = S.dx * S.v * dt / n, b = S.dz * S.v * dt / n; for (let i = 0; i < n; i++) stroll(me, a, b); S.bob += S.v * dt * 1.9; if ((S.step += S.v * dt) > .82) { S.step = 0; sound.step(); } }
    const at = near(me, S.woke), dip = at && S.woke < PATCHES.length || S.press > .2; S.drag = Math.max(0, (S.drag ?? 0) - dt); if (!S.drag) { if (dip) { S.dip = 1; me.pitch = ease(me.pitch, -.44, 2.6, dt); } else if (S.dip) { me.pitch = ease(me.pitch, -.04, 2, dt); if (me.pitch > -.07) S.dip = 0; } }   // he looks down at what he is about to touch, unless you are looking somewhere yourself
    if (S.woke < PATCHES.length) act(at ? 'Touch it' : '', '碰碰它'); else { act('', ''); if (at) { me.fromX = me.x; me.fromZ = me.z; to('tune'); } }
    S.reach = ease(S.reach, S.press > 0 ? 1 : at && S.woke < PATCHES.length ? .42 : 0, 7, dt); },
  tune(dt) {
    me.x = ease(me.x, seatX(), 2.2, dt); me.z = ease(me.z, STAND.z, 2.2, dt); if (S.t < 2.5) { me.yaw = ease(me.yaw, turn(me.yaw, STAND.yaw), 3, dt); me.pitch = ease(me.pitch, tall() ? -.36 : -.30, 3, dt); }
    const i = tune.i; for (const e of tune.step(dt, S.hold && S.t > .8)) { if (e === 'hum') { sound.hum(i); if (i < 2) say('hum' + (i + 1), 2.2); S.tap = 1; } if (e === 'over' || e === 'under') { sound.no(); say(e, 2.6); } if (e === 'done') S.after = 1.4; }
    if (tune.done) { act('', ''); if ((S.after -= dt) <= 0) to('link'); } else { const now = S.hold && tune.right; act(now ? 'Let go' : 'Hold', now ? '放開' : '按住', S.hold ? 'down' : ''); $('ring').classList.toggle('now', now); sound.hold(CAPS[tune.i].hz, tune.v, AIM, tune.v > .02); } if (tune.done || S.at !== 'tune') sound.hold(220, 0, AIM, false);
    S.reach = ease(S.reach, S.hold ? 1 : .5, 6, dt); },
  link(dt) {
    if (S.t < 3) { me.x = ease(me.x, seatX(), 2.2, dt); me.z = ease(me.z, STAND.z, 2.2, dt); me.yaw = ease(me.yaw, turn(me.yaw, STAND.yaw), 2.4, dt); me.pitch = ease(me.pitch, tall() ? .34 : .27, 1.7, dt); }
    for (const e of link.step(dt)) told(e); if (S.at !== 'link') return; const a = link.at; goal(a === 'both' ? 'both' : a === 'answer' ? 'answer' : 'call'); if (link.at === 'answer' || a === 'both') act('Tap', '點', 'line'); else act('Tap', '點', 'line wait');
    $('act').classList.toggle('beat', a === 'both' && link.off() < .12 && link.t > TRAVEL - .1); dots(); S.warm = ease(S.warm, link.i ? .35 + link.i * .2 : link.at === 'call' ? 0 : .3, 1.6, dt); if (a === 'both') S.warm = Math.max(S.warm, .8 + .2 * link.sync); web.st.fine = Math.max(web.st.fine, Math.min(1, link.i * .22 + link.sync * .34)); S.reach = ease(S.reach, .55, 4, dt); },
  done(dt) { S.warm = ease(S.warm, 1.15, 2, dt); web.st.fine = 1; me.pitch = ease(me.pitch, tall() ? .42 : .36, .8, dt); const n = Math.floor(S.t / .55); if (n !== S.n) { S.n = n; if (S.t < 9) web.pulse(n % 2 ? 'him' : 'home', 1.6); } if (S.t > .5 && !S.a) { S.a = 1; say('joined', 4.4); } if (S.t > 5.2 && S.a === 1) { S.a = 2; say('end', 3.4); } if (S.t > 9) to('end'); S.reach = ease(S.reach, .55, 4, dt); },
  end() { const n = Math.floor(S.t / 1.4); if (n !== S.n) { S.n = n; web.pulse(n % 2 ? 'him' : 'home', 1.8); } S.reach = Math.max(0, S.reach - .03); },
};
function told(e) {
  const i = link.i; if (e === 'send') web.pulse('home', TRAVEL); if (e === 'land') { web.land(); sound.home(); }
  if (e === 'heard') { if (!link.miss) say('in' + i, 6); } if (e === 'again') say('again', 3); if (e === 'pulse') { web.pulse('him', TRAVEL); sound.him(); S.tap = 1; }
  if (e === 'said') { S.reply = .55; } if (e === 'both') say('both', 3.4); if (e === 'joined') to('done');
}
function dots() { const box = $('pulses'), both = link.at === 'both', n = link.at === 'answer' ? ROUNDS[link.i].beats.length : 0, k = both ? 'both' : 'n' + n; if (box.dataset.k !== k) { box.dataset.k = k; box.innerHTML = both ? '<div class="bar"><b></b></div>' : '<i></i>'.repeat(n); } if (both) box.querySelector('b').style.width = link.sync * 100 + '%'; else [...box.children].forEach((d, j) => d.classList.toggle('on', j < link.taps.length)); }

/* ---------- one step of everything ---------- */
function placeHands(dt) {
  const on = ['walk', 'tune', 'link', 'done'].includes(S.at) && S.reach > .02; hands.group.visible = on; if (!on) return; const w = tall(), r = smooth(0, 1, S.reach), t = S.tap, sway = calm() ? 0 : Math.sin(S.all * 1.3) * .006, half = Math.tan(cam.fov * PI / 360);
  const link_ = S.at === 'link' || S.at === 'done', o = hands.right, l = hands.left, side = Math.min(.24, half * cam.aspect * .36);
  if (link_) { for (const [h, s] of [[o, 1], [l, -1]]) { h.visible = true; h.position.set(s * side * (w ? .95 : 1.25), mix(-.62, w ? -.205 : -.15, r) + sway + t * .012, w ? -.52 : -.46); h.rotation.set(0, 0, 0); h.rotateY(s * .22); h.rotateX(-PI / 2 + .55 + t * .06); h.rotateY(s * 1.32); } palm.position.set(0, -.12, -.52); }      // both palms up, the light between them
  else { l.visible = false; o.visible = true; o.position.set(mix(side * 1.5, side * .55, r), mix(-.66, w ? -.16 : -.15, r) + sway - (S.at === 'tune' && S.hold ? .012 : 0), mix(-.34, -.56, r)); o.rotation.set(0, 0, 0); o.rotateY(.16); o.rotateX(-PI / 2 + mix(-.1, .42, r)); o.rotateY(-.25); palm.position.set(side * .55, -.05, -.74); }
  palm.color.set(S.at === 'tune' ? CAPS[Math.min(2, tune.i)].color : link_ ? '#ffc4dc' : '#c9ffe6'); palm.intensity = (S.at === 'tune' ? .12 + tune.v * .7 : link_ ? .22 + t * 1.1 : .1 + S.press * .8) * .9;
}
function step(dt) {
  S.all += dt; S.t += dt; if (sayFor > 0 && (sayFor -= dt) <= 0) $('words').classList.remove('on'); S.press = Math.max(0, S.press - dt * 1.1); S.tap = Math.max(0, S.tap - dt * 3); if (S.reply > 0 && (S.reply -= dt) <= 0) say('out' + link.i, 3.2);
  PART[S.at]?.(dt); web.st.me.set(me.x, 0, me.z); web.st.link = S.lit ? Math.min(1, web.st.link + dt / 3.2) : 0; web.st.warm = S.warm; web.update(S.all, dt, { calm: calm(), tune: S.at === 'tune' ? tune : null }); W.update(S.all, dt, calm()); if ((S.lampT = (S.lampT ?? 0) - dt) < 0) { S.lampT = .2; W.assign(me.x, 0, me.z); }
  const ring = $('ring'), show = S.at === 'tune' && !tune.done && S.t > .8; ring.hidden = !show; if (show) { const C = 389.6, b = tune.band; ring.style.setProperty('--cap', CAPS[tune.i].color); const m = ring.querySelector('.g'), f = ring.querySelector('.f'); m.style.strokeDasharray = `${C * b * 2} ${C}`; m.style.strokeDashoffset = -C * (AIM - b); f.style.strokeDasharray = `${C * clamp(tune.v, .001)} ${C}`; const v = new T.Vector3(web.SING[tune.i].x, web.SING[tune.i].s * 1.12, web.SING[tune.i].z).project(cam); ring.style.left = clamp((v.x + 1) * 50, 17, 83) + '%'; ring.style.top = clamp((1 - v.y) * 50, 18, 62) + '%'; }
  const y = EYE + (calm() ? 0 : Math.sin(S.bob * PI) * .022) - (S.at === 'tune' ? .34 * smooth(0, 1.6, S.t) : S.at === 'link' ? .34 * (1 - smooth(0, 2, S.t)) : 0) - S.press * .16 * (S.at === 'walk' ? 1 : 0); cam.position.set(me.x, y, me.z); cam.rotation.set(me.pitch, me.yaw, 0); cam.updateMatrixWorld(); placeHands(dt);
}
const draw = () => { look.draw(cam); comp.render(); };

/* ---------- input ---------- */
const lookBy = (x, y) => { if (!['walk', 'link'].includes(S.at)) return; S.drag = 1.2; me.yaw -= x * .0034; me.pitch = clamp(me.pitch - y * .0034, -1.2, 1.2); };
function down() { sound.start(); if (S.at === 'walk') { if (!$('act').hidden && S.woke < PATCHES.length && near(me, S.woke)) touch(); } else if (S.at === 'tune') S.hold = true; else if (S.at === 'link') { $('act').classList.add('down'); setTimeout(() => $('act').classList.remove('down'), 120); for (const e of link.tap()) told(e); } }
const up = () => { S.hold = false; };
// A switch or a screen reader only clicks: once to hold, once to let go.
{ const b = $('act'); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} down(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, up); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); let last = -1e4; for (const n of ['pointerdown', 'pointerup']) b.addEventListener(n, () => { last = performance.now(); });   // a long press must not start a text selection, which would end the hold
  b.addEventListener('click', e => { if (e.detail || performance.now() - last < 700) return; if (S.at !== 'tune') down(); else if (S.hold) up(); else down(); }); }
const USE = ['Space', 'Enter', 'KeyE']; addEventListener('keydown', e => { if (e.repeat && USE.includes(e.code) && S.at !== 'title' && S.at !== 'end' && !e.target.closest?.('#top')) e.preventDefault(); if (e.repeat || e.ctrlKey || e.metaKey || S.at === 'title' || S.at === 'end') return; if (USE.includes(e.code)) { if (e.target.closest?.('#top')) return; e.preventDefault(); down(); } else { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } });
addEventListener('keyup', e => { keys.delete(e.code); if (USE.includes(e.code)) up(); }); addEventListener('blur', () => { keys.clear(); up(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { keys.clear(); up(); sound.sleep(); } else sound.wake(); });
// Drag to look. At the caps, holding the mushroom itself works like the button.
{ const c = $('stage'); let id = null, x = 0, y = 0, far = 0; c.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; far = 0; try { c.setPointerCapture(id); } catch {} sound.start(); if (S.at === 'tune') down(); }); c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const a = e.clientX - x, b = e.clientY - y; far += Math.abs(a) + Math.abs(b); lookBy(a * (TOUCH ? 1.25 : 1), b * (TOUCH ? 1.25 : 1)); x = e.clientX; y = e.clientY; }); const end = e => { if (e.pointerId === id) { id = null; if (S.at === 'tune') up(); } }; c.addEventListener('lostpointercapture', end); c.addEventListener('contextmenu', e => { if (S.at === 'tune') e.preventDefault(); }); c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end); }
{ const pad = $('pad'), knob = $('knob'), mv = e => { const r = pad.getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46; const m = Math.hypot(x, y); joy.far = m > 1.35; if (m > 1) { x /= m; y /= m; } joy.x = x; joy.y = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`; }, off = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; joy.far = false; knob.style.transform = ''; };
  pad.addEventListener('pointerdown', e => { joy.id = e.pointerId; pad.setPointerCapture(e.pointerId); mv(e); sound.start(); }); pad.addEventListener('pointermove', e => { if (e.pointerId === joy.id) mv(e); }); pad.addEventListener('pointerup', off); pad.addEventListener('pointercancel', off); }
if (TOUCH) $('game').classList.add('touch'); $('how').textContent = TOUCH ? 'Stick to walk, push it further to run. Drag to look.' : 'WASD or arrows to walk, Shift to run, drag to look. Space or E to touch.';
for (const b of [$('skip'), $('mute')]) b.addEventListener('click', e => { if (e.detail) b.blur(); });   // after a mouse click the keys belong to the game again
$('skip').onclick = skip; $('mute').onclick = () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', on); sound.start(); sound.mute(!on); }; $('again').onclick = () => { try { localStorage.removeItem('mw-other-end'); } catch {} location.reload(); };

/* ---------- go ---------- */
W.assign(me.x, 0, me.z); step(1 / 60); draw(); { const b = $('begin'); b.disabled = false; b.textContent = kept.at !== 'walk' || kept.woke ? 'Go on' : 'Look for them'; b.onclick = begin; } document.documentElement.dataset.ready = '1';
if (TEST) window.__oe = { S, me, web, W, look, cam, R, keys, get tune() { return tune; }, get link() { return link; }, down, up, draw, info: () => ({ at: S.at, woke: S.woke, tune: tune.i, v: +tune.v.toFixed(2), link: link.at, i: link.i, sync: +link.sync.toFixed(2), x: +me.x.toFixed(1), z: +me.z.toFixed(1), say: $('words').classList.contains('on') ? $('say').textContent : '' }), told, tick(h) { step(h); draw(); }, run: s => { for (let i = Math.round(s * 30); i > 0; i--) step(1 / 30); } };
else { let last = performance.now(), slow = 0, seen = 0; const loop = now => { const raw = now - last, dt = clamp(raw / 1000, 0, .05); last = now; if (!document.hidden) { step(dt); draw(); if (seen++ > 40 && raw < 400) { slow = Math.max(0, slow + (raw > 40 ? 1 : -1)); if (slow > 70 && dpr > .8) { slow = 0; dpr *= .82; R.setPixelRatio(dpr); fit(); } } } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
