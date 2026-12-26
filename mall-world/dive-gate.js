// dive-gate.js: the testing room, a memory that plays once before the fall (KT, 24 Dec 2026: the pink drink, the Zener cards
// and CRYNET belong in a scene before going into Mall World). You sit at a school desk in front of a one-way mirror. Press play
// on the tape and the headphones go on; drink, guess three cards. The draw is truly random, nobody tells you how you did, and nothing depends on it.
// The last card turns itself over: waves. Then the mirror lets the sea in, and dive.js takes it from there.
// First person, so nobody has to be shown as a child. Words on screen are Claude's placeholders [ph] for Astra, except KT's own
// line ("I am beginning to remember I am more than my physical form") and Jung's on the wall (letter, 22 Oct 1916).
import * as T from 'three';
import { SHARK, sharkGeometry, sharkMaterial } from './dive-creatures.js?v=1';
import { SYMBOLS, cardFace, makeCard, makeTape, makeCup, makePhones, makeCord, studioLight, drawSymbol } from './gate-props.js?v=3';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const LINE = ['I am beginning to remember', 'I am more than my physical form.'];
export const pick = (n, rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) => Math.floor(rnd() * n);
const NAMES = { circle: 'Circle', plus: 'Plus', waves: 'Waves', square: 'Square', star: 'Star' };

export function makeGate({ renderer, sound, calm = false, onDone }) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(52, 1, .02, 60), env = studioLight(renderer), V = (x, y, z) => new T.Vector3(x, y, z);
  const shared = { uTime: { value: 0 }, uDist: { value: 0 }, uFog: { value: new T.Color('#0b2bb8') }, uFogD: { value: .05 }, uKey: { value: new T.Color('#7fd0ff') } };
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .82, ...o }), box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); scene.add(o); return o; };
  const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  // ---- The room: painted block walls, one light that hums, and a mirror that isn't one
  const block = paint(512, 512, (g, w) => { g.fillStyle = '#b9aed6'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = `hsl(${256 + Math.random() * 10} ${26 + Math.random() * 6}% ${73 + Math.random() * 4}%)`; g.fillRect(x * 128 + (y % 2) * 64 + 2, y * 64 + 2, 124, 60); } }); block.wrapS = block.wrapT = T.RepeatWrapping; block.repeat.set(2, 1.4);
  const wallM = mat('#ffffff', { map: block }), W = 2.3, H = 2.7, ZB = -1.75;
  const win = { w: 2.5, h: 1.15, y: 1.72 };
  box(W * 2, win.y - win.h / 2, .1, wallM, 0, (win.y - win.h / 2) / 2, ZB); box(W * 2, H - win.y - win.h / 2, .1, wallM, 0, (H + win.y + win.h / 2) / 2, ZB); for (const s of [-1, 1]) { box(W - win.w / 2, win.h, .1, wallM, s * (W + win.w / 2) / 2, win.y, ZB); box(.1, H, 4.4, wallM, s * W, H / 2, .4); }
  box(W * 2, .1, 4.4, mat('#4d4470', { roughness: .95 }), 0, -.05, .4); box(W * 2, .1, 4.4, mat('#cfc6e6'), 0, H + .05, .4);
  const frame = mat('#3a3160', { roughness: .5 }); for (const y of [-1, 1]) box(win.w + .14, .07, .14, frame, 0, win.y + y * (win.h / 2 + .03), ZB + .02); for (const x of [-1, 1]) box(.07, win.h + .14, .14, frame, x * (win.w / 2 + .03), win.y, ZB + .02);
  const tubeM = new T.MeshBasicMaterial({ color: '#fff4ff' }); box(1.3, .03, .09, tubeM, 0, H - .06, -.3);
  const hemi = new T.HemisphereLight('#dcccff', '#4a3a80', .95), lamp = new T.PointLight('#ffe9f8', 3.4, 7, 1.5), blue = new T.PointLight('#3f7bff', 0, 7, 1.4), pink = new T.PointLight('#ff7fd0', .07, 1.1, 2); lamp.position.set(0, H - .25, -.1); blue.position.set(0, win.y, ZB + .35); pink.position.set(.23, .9, -.12); scene.add(hemi, lamp, blue, pink);
  // Behind the glass: dark water, and something enormous going by
  const sea = new T.Group(); scene.add(sea); const deep = new T.Mesh(new T.PlaneGeometry(40, 24), new T.ShaderMaterial({ uniforms: { uTime: shared.uTime, uOn: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform float uTime,uOn;void main(){vec2 p=(v-.5)*vec2(16.,10.);float r=sin(p.x*1.7+sin(p.y*1.1+uTime*.5)*1.6+uTime*.35)*sin(p.x*.6-uTime*.2);vec3 c=mix(vec3(.006,.014,.075),vec3(.03,.16,.86),uOn*(.55+.5*smoothstep(-5.,4.,p.y)));c+=vec3(.08,.3,.7)*pow(max(0.,r),3.)*smoothstep(-2.,5.,p.y)*(.12+.8*uOn);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); deep.position.set(0, 1.5, -16); sea.add(deep);
  const shark = new T.Mesh(sharkGeometry(), sharkMaterial(shared)); shark.frustumCulled = false; const sharkAt = new T.Group(); sharkAt.add(shark); sea.add(sharkAt); shark.material.uniforms.uGlow.value = 1.1;
  const glassM = new T.MeshBasicMaterial({ color: '#10123c', transparent: true, opacity: .62, depthWrite: false }), glass = new T.Mesh(new T.PlaneGeometry(win.w, win.h), glassM); glass.position.set(0, win.y, ZB + .06); scene.add(glass);
  const sheen = new T.Mesh(new T.PlaneGeometry(win.w, win.h), new T.MeshBasicMaterial({ transparent: true, opacity: .2, depthWrite: false, blending: T.AdditiveBlending, map: paint(512, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#000'); q.addColorStop(.32, '#8f86c8'); q.addColorStop(.4, '#000'); q.addColorStop(.62, '#000'); q.addColorStop(.68, '#6d66a4'); q.addColorStop(.8, '#000'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = '#e9defc'; g.fillRect(w * .28, 12, w * .44, 7); }) })); sheen.position.set(0, win.y, ZB + .065); scene.add(sheen);
  const red = new T.Mesh(new T.SphereGeometry(.011, 10, 8), new T.MeshBasicMaterial({ color: '#ff2f4f' })); red.position.set(win.w / 2 - .16, win.y + win.h / 2 - .13, ZB + .03); scene.add(red);
  // On the wall
  const poster = new T.Mesh(new T.PlaneGeometry(.86, .6), mat('#ffffff', { roughness: .6 })); poster.position.set(-W + .06, 1.62, -.62); poster.rotation.y = Math.PI / 2; scene.add(poster);
  const drawPoster = () => { poster.material.map?.dispose(); poster.material.map = paint(1032, 720, (g, w, h) => { g.fillStyle = '#fff7ee'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e79ac4'; g.lineWidth = 8; g.strokeRect(26, 26, w - 52, h - 52); for (let i = 0; i < 5; i++) { g.save(); g.translate(w / 2 + (i - 2) * 96, 556); drawSymbol(g, i, 25); g.restore(); } g.fillStyle = '#3b1c4d'; g.textAlign = 'center'; g.font = 'italic 500 82px Fraunces, Georgia, serif'; g.fillText('Who looks outside, dreams;', w / 2, 210); g.fillText('who looks inside, awakes.', w / 2, 322); g.font = '34px "Inter Tight", sans-serif'; g.fillText('C. G. Jung', w / 2, 410); }); poster.material.needsUpdate = true; }; drawPoster();
  // ---- The desk
  const top = .74, deskTop = mat('#a08a94', { roughness: .74, map: paint(512, 256, (g, w, h) => { g.fillStyle = '#e6d2d6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(120,80,70,${.03 + Math.random() * .07})`; g.lineWidth = .5 + Math.random() * 2; const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * .3, y + 5, w * .6, y - 6, w, y + 3); g.stroke(); } }) }); box(1.3, .035, .66, deskTop, 0, top - .0175, 0); box(1.3, .02, .02, mat('#5a5470', { metalness: .6, roughness: .4 }), 0, top - .045, .32); for (const x of [-.6, .6]) for (const z of [-.28, .28]) box(.03, top, .03, mat('#5a5470', { metalness: .6, roughness: .4 }), x, top / 2 - .02, z);
  const tape = new T.Group(); scene.add(tape); let cassette = null, cup = null, phones = null, cord = null, faces = [], card = null, deck = [];
  const player = new T.Group(); player.position.set(-.31, top, -.02); player.rotation.y = .2; scene.add(player); const shell = mat('#8d86b4', { roughness: .4, envMap: env, envMapIntensity: .5 }), pbox = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); player.add(o); return o; };
  pbox(.23, .046, .19, shell, 0, .023, 0); pbox(.128, .004, .086, mat('#1b1730'), 0, .0475, -.028); const keys = [0, 1, 2, 3, 4].map(i => pbox(.034, .012, .032, mat(i === 3 ? '#ff8fc9' : '#d9d3ee', { roughness: .4 }), -.078 + i * .039, .05, .066)); const led = new T.Mesh(new T.SphereGeometry(.004, 8, 6), new T.MeshBasicMaterial({ color: '#5a2036' })); led.position.set(.098, .048, -.075); player.add(led);
  function dress() { faces = [0, 1, 2, 3, 4].map(cardFace); const back = cardFace(-1);
    cassette = makeTape(env); cassette.rotation.set(-Math.PI / 2, 0, 0); cassette.position.set(0, .0525, -.028); player.add(cassette);
    cup = makeCup(env); cup.position.set(.27, top, .02); cup.rotation.y = -.12; scene.add(cup);
    phones = makePhones(env); cord = makeCord(env); scene.add(phones, cord); wear(0);
    for (let i = 0; i < 6; i++) { const c = makeCard(faces[0], back); c.rotation.set(Math.PI / 2, 0, .06 * Math.sin(i * 7)); c.position.set(.02, top + .001 + i * .0011, -.17); scene.add(c); deck.push(c); }
    card = makeCard(faces[0], back, .096, .137); card.visible = false; scene.add(card); }

  // The headphones wait on the desk, plugged into the tape. k is 0 there and 1 on your head; after that only the cord shows.
  const REST = V(-.085, top, .015), YAW = -.5, plug = V(-.31 + .118, top + .02, .03), on = V(0, 0, 0), tail = V(0, 0, 0);
  function wear(k) { const e = ease(k), m = phones.userData.mid + .02; on.set(pos.x, pos.y - m, pos.z); phones.position.lerpVectors(REST, on, e); phones.position.y += Math.sin(e * Math.PI) * .03; phones.rotation.set(-.05 * (1 - e), lerp(YAW, Math.atan2(pos.x - look.x, pos.z - look.z), e), 0); phones.visible = k < 1; phones.updateMatrixWorld(true); phones.userData.cord.getWorldPosition(tail);
    const lie = (x, z) => V(lerp(x, lerp(plug.x, tail.x, .5), e), lerp(top + .0075, (plug.y + tail.y) / 2 - .05, e), lerp(z, lerp(plug.z, tail.z, .5), e)); cord.userData.lay(k < 1 ? [plug, V(plug.x + .02, top + .012, plug.z + .025), lie(-.165, .115), lie(-.1, .15), lie(-.045, .115), tail.clone()] : [plug, V(plug.x + .02, top + .012, plug.z + .03), V(-.17, top + .03, .16), V(-.14, .86, .34), V(-.12, .98, .6), V(-.11, 1.06, .95)]); }

  // ---- What happens
  const G = { on: false, t: 0, at: 'look', since: 0, round: 0, truth: 0, guess: -1, hits: 0, seen: [], done: false, need: '' }; let ui = null;
  const go = at => { G.at = at; G.since = G.t; ui.show(at); };
  const face = i => { const m = card.userData.f.material; m.map = m.emissiveMap = faces[i]; };
  const deal = () => { G.truth = pick(5); G.guess = -1; face(G.truth); card.visible = true; go('deal'); sound.card(); };
  function act(i) {
    if (!G.on) return;
    if (G.at === 'tape') { sound.click(); led.material.color.set('#ff5fae'); sound.tape(true); go('playing'); }
    else if (G.at === 'cup') { sound.sip(); go('drink'); }
    else if (G.at === 'guess' && i >= 0) { G.guess = G.guess0 = i; G.seen.push([i, G.truth]); if (i === G.truth) G.hits++; go('turn'); sound.card(); }
  }
  const POSE = { wall: [V(.35, 1.2, .72), V(-2.2, 1.58, -.6), 46], desk: [V(0, 1.22, .74), V(0, .86, -.4), 52], tape: [V(-.1, 1.15, .62), V(-.2, .79, -.04), 48], cup: [V(.12, 1.1, .56), V(.25, .8, 0), 44], sip: [V(.125, 1.12, .58), V(.125, 1.0, 0), 50], card: [V(0, 1.17, .66), V(0, 1.1, -.6), 50], sea: [V(0, 1.4, .3), V(0, 1.7, -4), 56], through: [V(0, 1.7, -2.4), V(0, 1.7, -9), 70] };
  const LOW = V(0, .93, -.6);   // on a sideways phone the card sits higher, clear of the five buttons
  const look = V(0, 1, 0), pos = V(0, 1.2, .7), tmp = V(0, 0, 0); let fov = 50, first = true;
  function step(dt) {
    if (!G.on || G.done) return; G.t += dt; shared.uTime.value += dt; const s = G.t - G.since, tall = innerHeight > innerWidth * 1.1;
    // who goes where
    let P = 'desk', k = 2.4;
    if (G.at === 'look') { P = s < 3.4 ? 'wall' : 'desk'; if (s > 5) go('tape'); }
    if (G.at === 'tape' || G.at === 'playing') { P = 'tape'; if (G.at === 'playing' && phones.visible) wear((s - .35) / 1.75); keys[3].position.y = G.at === 'tape' ? .05 : .044; if (G.at === 'playing' && s > 3.1) go('cup'); }
    if (G.at === 'cup' || G.at === 'drink') P = 'cup';
    // You drink it: the cup comes up to your mouth and tips toward you (KT, 25 Dec), pivoting on the rim
    if (G.at === 'drink') { P = s > .25 && s < 2.75 ? 'sip' : 'cup'; const u = clamp(s / 3), lift = ease(u / .3) * (1 - ease((u - .78) / .22)), tip = 1.28 * ease((u - .24) / .34) * (1 - ease((u - .74) / .16)), h = cup.userData.height, my = pos.y - .066, mz = pos.z - .155;   // the rim, just under your eyes
     
      cup.position.set(lerp(.27, pos.x, lift), lerp(top, my - h * Math.cos(tip), lift), lerp(.02, mz - h * Math.sin(tip), lift)); cup.rotation.x = tip; cup.rotation.y = -.12 * (1 - lift); cup.userData.level(1 - ease((u - .36) / .36), tip); if (s > 3.2) { G.round = 0; deal(); } }
    if (G.at === 'deal' || G.at === 'guess' || G.at === 'turn') { P = 'card'; const up = G.at === 'deal' ? ease(s / .8) : 1, turn = G.at === 'turn' ? ease((s - .15) / .6) : 0, away = G.at === 'turn' ? ease((s - 2.1) / .5) : 0; card.position.set(lerp(.02, 0, up), lerp(top + .01, 1.12, up) + (calm ? 0 : Math.sin(G.t * 1.4) * .004) - away * .3, lerp(-.17, -.02, up)); card.rotation.set(lerp(Math.PI / 2, 0, up), Math.PI * (1 - turn), 0); card.visible = away < .98;
      if (G.at === 'deal' && s > .9) go('guess'); if (G.at === 'turn' && s > 2.7) { if (++G.round < 3) deal(); else { face(2); card.visible = true; G.truth = 2; go('last'); sound.card(); } } }
    if (G.at === 'last') { P = s < 2.6 ? 'card' : 'sea'; const up = ease(s / .8), turn = ease((s - 1.3) / .8); card.position.set(0, lerp(top + .01, 1.12, up) + ease((s - 2.8) / 1.6) * .5, lerp(-.17, -.02, up) - ease((s - 2.8) / 1.6) * 1.4); card.rotation.set(lerp(Math.PI / 2, 0, up), Math.PI * (1 - turn), Math.max(0, s - 2.8) * .3); if (s > 1.4 && !G.woke) { G.woke = true; sound.wake(); } if (s > 3.4) go('line'); }
    if (G.at === 'line') { P = 'sea'; k = 1.2; if (s > 5.4) go('through'); }
    if (G.at === 'through') { P = 'through'; k = 1.5; if (s > 1.9) { G.done = true; G.on = false; sound.tape(false); ui.hide(); onDone(); return; } }
    const open = G.at === 'last' ? ease((s - 1.4) / 2.2) * .55 : G.at === 'line' ? .55 + .45 * ease(s / 4) : G.at === 'through' ? 1 : 0;
    // light and water
    const hum = calm ? 1 : .97 + .03 * Math.sin(G.t * 9) * Math.sin(G.t * 2.3); lamp.intensity = 3.4 * hum * (1 - open * .93); hemi.intensity = .95 * (1 - open * .7); tubeM.color.setScalar(hum * (1 - open * .85)); blue.intensity = open * 16; deep.material.uniforms.uOn.value = Math.max(.1, open); glassM.opacity = .62 * (1 - open); sheen.material.opacity = .2 * (1 - open); red.visible = open < .3 && (calm || Math.sin(G.t * 2.6) > -.6); shared.uFogD.value = lerp(.085, .03, open); shared.uFog.value.set('#050c3a').lerp(new T.Color('#0f39d8'), open);
    // She passes three times: once while you look up, once behind the cards, and close at the end
    const run = G.at === 'line' || G.at === 'through' || (G.at === 'last' && s > 1.4) ? null : (G.t * .8) % 26 - 10; if (run !== null) { sharkAt.position.set(run, 2.15, -9.5); sharkAt.rotation.set(0, -Math.PI / 2, 0); } else { const q = G.t - (G.sea ??= G.t); sharkAt.position.set(lerp(-9.5, 2.2, ease(q / 8.5)), 1.5 + Math.sin(q * .6) * .15, lerp(-7.5, -5.4, ease(q / 7))); sharkAt.rotation.set(0, -Math.PI / 2 - .25, .06, 'YXZ'); }
    if (G.at === 'drink' || G.at === 'cup') pink.intensity = .16; else pink.intensity += (.07 - pink.intensity) * dt;
    // camera
    const [p, l0, f] = POSE[P], l = P === 'card' && innerHeight < 480 ? LOW : l0, back = tall ? 1.16 : 1; tmp.copy(p); if (tall && P !== 'through') tmp.z = p.z * back + .04; const e = first ? 1 : 1 - Math.exp(-k * dt); first = false; pos.lerp(tmp, e); look.lerp(l, e); fov += ((tall ? f * 1.26 : f) - fov) * e; camera.position.copy(pos); if (!calm) { camera.position.x += Math.sin(G.t * .7) * .006; camera.position.y += Math.sin(G.t * 1.1) * .004; } camera.lookAt(look); camera.aspect = innerWidth / innerHeight; camera.fov = fov; camera.updateProjectionMatrix();
  }
  // ---- Words and buttons: real buttons, so keyboards, switches and screen readers can play it too
  { const css = document.createElement('style'); css.textContent = `#gate{position:fixed;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px;padding:80px 14px calc(max(18px,env(safe-area-inset-bottom)) + 3vh);pointer-events:none;text-align:center}
#gate p{margin:0;font-size:19px;font-weight:600;text-shadow:0 1px 12px #0a0630,0 0 4px #0a0630}#gate p.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}#gate button{pointer-events:auto}#gate .do{min-height:54px;padding:0 30px;border-radius:27px;background:#ffd9ee;color:#3b1c4d;font-weight:700;font-size:17px;text-shadow:none;box-shadow:0 6px 34px #ff6fbc88}
#gate .five{display:flex;gap:clamp(6px,2vw,14px);justify-content:center}#gate .five button{padding:0;width:clamp(56px,17.4vw,82px);aspect-ratio:5/7;border-radius:12px;background:linear-gradient(150deg,#fff7fc,#e6d8ff);box-shadow:0 4px 22px #ff9edc66;justify-content:center;transition:transform .18s}#gate .five canvas{width:66%;pointer-events:none}@media(hover:hover){#gate .five button:hover{transform:translateY(-6px)}}#gate .five button[aria-pressed=true]{box-shadow:0 0 0 3px #ff7fc4,0 4px 26px #ff7fc4}
@font-face{font-family:Fraunces;font-style:italic;font-weight:500;font-display:swap;src:url(${new URL('./fonts/files/fraunces-latin-500-italic.woff2', import.meta.url)}) format('woff2')}#gate .line{position:absolute;inset:0;display:grid;place-content:center;font:italic 500 clamp(27px,6vw,62px)/1.25 Fraunces,Georgia,serif;color:#fff;text-shadow:0 0 34px #020a4c,0 2px 16px #020a4c,0 0 5px #020a4c;background:radial-gradient(ellipse 62% 30% at 50% 50%,#04105c99,#04105c00);opacity:0;transition:opacity 1.4s}#gate .line.show{opacity:1}@media(max-height:480px){#gate{gap:6px;padding-bottom:max(8px,env(safe-area-inset-bottom))}#gate p{font-size:16px}#gate .five button{width:48px}#gate .do{min-height:46px}}@media(prefers-reduced-motion:reduce){#gate *{transition:none!important}}`; document.head.append(css);
    const el = document.createElement('div'); el.id = 'gate'; el.hidden = true; el.innerHTML = `<div class="line" aria-hidden="true"><span>${LINE.join('<br>')}</span></div><p role="status"></p><button class="do" type="button" hidden></button><div class="five" role="group" aria-label="The five cards" hidden></div>`; document.body.append(el);
    const p = el.querySelector('p'), b = el.querySelector('.do'), five = el.querySelector('.five'); b.onclick = () => act(-1);
    SYMBOLS.forEach((n, i) => { const c = document.createElement('button'), k = document.createElement('canvas'); k.width = k.height = 200; const g = k.getContext('2d'); g.translate(100, 100); drawSymbol(g, i, 72); c.type = 'button'; c.setAttribute('aria-label', NAMES[n]); c.append(k); c.onclick = () => act(i); five.append(c); });
    const words = { look: '', tape: '', playing: 'Hello again.', cup: '', drink: '', deal: '', guess: ['Which one is it?', 'And this one?', 'Last one.'], turn: '', last: 'This one is for you.', line: '', through: '' }, buttons = { tape: 'Press play', cup: 'Drink' };   // [ph]
    ui = { el, show(at) { el.hidden = false; const w = words[at]; p.classList.toggle('sr', at === 'line'); p.textContent = at === 'line' ? LINE.join(' ') : at === 'turn' ? `It was ${NAMES[SYMBOLS[G.truth]].toLowerCase()}.` : Array.isArray(w) ? w[G.round] : w; b.hidden = !buttons[at]; b.textContent = buttons[at] || ''; five.hidden = at !== 'guess' && at !== 'turn' && at !== 'deal'; five.style.visibility = at === 'deal' ? 'hidden' : ''; [...five.children].forEach((c, i) => { c.setAttribute('aria-pressed', at === 'turn' && i === G.guess); c.disabled = at !== 'guess'; }); if (!b.hidden) b.focus({ preventScroll: true }); else if (at === 'guess' && (document.activeElement === document.body || el.contains(document.activeElement))) five.children[Math.max(0, G.guess0 ?? 0)].focus({ preventScroll: true }); el.querySelector('.line').classList.toggle('show', at === 'line'); }, hide() { el.hidden = true; } }; }
  const ray = new T.Raycaster(); renderer.domElement.addEventListener('pointerup', e => { if (!G.on || (G.at !== 'tape' && G.at !== 'cup')) return; ray.setFromCamera(new T.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); if (ray.intersectObjects(G.at === 'tape' ? [player, phones] : [cup], true).length) act(-1); });
  addEventListener('keydown', e => { if (G.on && G.at === 'guess' && /^[1-5]$/.test(e.key)) act(+e.key - 1); });
  return { G, scene, camera, act, step, draw: () => { if (G.on || G.t) renderer.render(scene, camera); },
    // What the picture shows, for anyone who can't see it. dive.js puts its own words back afterwards.
    about: 'A school desk in front of a one-way mirror. On it: a tape player, beige-pink headphones, a deck of cards and a small cup of something pink. A whale shark passes behind the glass. The poster says: Who looks outside, dreams; who looks inside, awakes. C. G. Jung.',
    async begin() { await Promise.race([Promise.all(['40px Michroma', '40px "Inter Tight"', 'italic 500 40px Fraunces'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {}); if (G.done) return; drawPoster(); dress(); G.on = true; G.t = 0; go('look'); },
    stop() { G.on = false; G.done = true; sound.tape(false); ui.hide(); } };
}
