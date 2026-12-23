// The people who work nights at Gate 0. Plain clothes of the job and no badge anywhere: black fatigues, camouflage, a grey
// sweatsuit, and one in an airline crew's navy. Built from shaped parts on a small joint rig, posed by hand every frame.
const R = Math.round;
export function makeGuard(T, look, { patch, shadow = true } = {}) {
  const g = new T.Group(), J = {}, C = { black: ['#1b1d22', '#14161a', '#0c0d10', '#2a2d34'], camo: ['#56604a', '#4c5542', '#1d1a15', '#3b4133'], grey: ['#8b8e93', '#7e8186', '#e4e3df', '#6d7075'], crew: ['#1d2a4d', '#18223f', '#0e0f14', '#d8c08a'] }[look];
  const m = (color, o = {}) => patch(new T.MeshStandardMaterial({ color, roughness: .86, ...o }), { rim: .55 }), cloth = m(look === 'camo' ? '#ffffff' : C[0], look === 'camo' ? { map: camo(T) } : {}), legs = look === 'camo' ? cloth : m(C[1]), boot = m(C[2], { roughness: .45 }), gear = m(C[3], { roughness: .6 }), skin = m({ black: '#b98a6d', camo: '#8a5d43', grey: '#d3a68a', crew: '#c79a7c' }[look], { roughness: .62 }), hair = m('#1a1411', { roughness: .7 });
  const put = (geo, mat, p, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = shadow; p.add(o); return o; };
  const joint = (n, p, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); p.add(o); return J[n] = o; };
  const lathe = pts => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 16);
  const crew = look === 'crew', hip = joint('hip', g, 0, .93, 0);
  put(lathe([[0, -.13], [.15, -.12], [.175, -.03], [.165, .07], [.15, .12]]), legs, hip, 0, 0, 0, 1, 1, .74);
  const chest = joint('chest', hip, 0, .1, 0);
  put(lathe(crew ? [[.172, -.13], [.17, -.04], [.148, .08], [.168, .22], [.186, .33], [.172, .41], [.12, .465], [.06, .49], [0, .49]] : [[.185, -.15], [.183, -.05], [.176, .08], [.196, .22], [.21, .33], [.196, .41], [.135, .47], [.066, .5], [0, .5]]), cloth, chest, 0, 0, 0, 1, 1, .66);
  put(new T.TorusGeometry(crew ? .15 : .178, .018, 8, 28), gear, chest, 0, .04, 0, 1.02, .68, 1).rotation.x = Math.PI / 2;
  if (look === 'black' || look === 'camo') {
    put(rounded(T, .35, .35, .295, .055), gear, chest, 0, .23, 0);
    for (const x of [-.1, 0, .1]) put(rounded(T, .085, .12, .05, .015), look === 'camo' ? m('#454c3b') : m('#202329'), chest, x, .14, .162);
    put(rounded(T, .06, .13, .045, .012), boot, chest, -.135, .34, .152); put(new T.CylinderGeometry(.005, .005, .16, 5), boot, chest, -.15, .47, .14);
    put(rounded(T, .1, .045, .006, .003), m('#0d0e11'), chest, .1, .35, .15);
  } else if (look === 'grey') { put(new T.TorusGeometry(.083, .022, 8, 20), cloth, chest, 0, .475, 0, 1, .9, 1).rotation.x = Math.PI / 2; put(rounded(T, .3, .06, .23, .03), gear, chest, 0, 0, 0); }
  else { const w = m('#efe9dd'), s = m('#b3476d', { roughness: .4 }); put(rounded(T, .1, .22, .02, .008), w, chest, 0, .33, .12); put(new T.TorusGeometry(.072, .024, 8, 18), s, chest, 0, .475, .01).rotation.x = 1.45; put(new T.ConeGeometry(.045, .13, 5), s, chest, .045, .4, .125).rotation.z = .5; for (const y of [.1, .19]) for (const x of [-.045, .045]) put(new T.SphereGeometry(.011, 8, 6), m(C[3], { metalness: .8, roughness: .3 }), chest, x, y, .118 + y * .06); }
  const neck = joint('neck', chest, 0, .5, 0); put(new T.CylinderGeometry(.05, .06, .1, 16), skin, neck, 0, .02, 0); if (look === 'black' || look === 'camo') { put(new T.CylinderGeometry(.066, .088, .075, 18, 1, true), cloth, neck, 0, -.008, .004); for (const q of [-1, 1]) { const e = put(rounded(T, .075, .05, .014, .006), cloth, neck, q * .042, -.022, .072); e.rotation.set(.5, q * .35, q * -.5); } }
  const head = joint('head', neck, 0, .08, .008); head.scale.setScalar(1.13); put(new T.SphereGeometry(.105, 24, 18), skin, head, 0, .1, 0, .84, 1.08, .97); put(new T.SphereGeometry(.07, 18, 12), skin, head, 0, .042, .024, .92, .82, .98);
  put(new T.ConeGeometry(.016, .04, 6), skin, head, 0, .085, .105).rotation.x = .3; for (const s of [-1, 1]) { put(new T.SphereGeometry(.022, 8, 6), skin, head, s * .094, .09, 0, .5, 1, .8); if (look === 'grey' || crew) { put(new T.SphereGeometry(.0105, 10, 8), hair, head, s * .034, .104, .089); put(rounded(T, .036, .007, .012, .003), hair, head, s * .034, .126, .093).rotation.z = s * -.08; } else put(rounded(T, .058, .034, .02, .012), m('#07080b', { roughness: .12, metalness: .3 }), head, s * .032, .104, .092).rotation.y = s * .28; } put(rounded(T, .04, .006, .01, .002), m('#7c4c40'), head, 0, .042, .09);
  if (look === 'black') { put(new T.SphereGeometry(.112, 20, 10, 0, 6.3, 0, 1.45), cloth, head, 0, .125, -.004, .93, .95, 1.02); put(new T.CylinderGeometry(.1, .108, .012, 18, 1, false, -.9, 1.8), cloth, head, 0, .135, .045, 1, 1, 1.25); }
  if (look === 'camo') { put(new T.CylinderGeometry(.088, .108, .09, 18), cloth, head, 0, .185, 0); put(new T.CylinderGeometry(.112, .19, .03, 22), cloth, head, 0, .142, 0); }
  if (look === 'grey') { const c = put(new T.SphereGeometry(.113, 24, 14, 0, 6.3, 0, 1.5), hair, head, 0, .108, -.012, .84, 1.06, .98); c.rotation.x = -.3; }
  if (crew) { { const c = put(new T.SphereGeometry(.118, 24, 14, 0, 6.3, 0, 1.72), hair, head, 0, .106, -.014, .86, 1.05, .98); c.rotation.x = -.42; } put(new T.SphereGeometry(.055, 12, 10), hair, head, 0, .08, -.125); put(new T.CylinderGeometry(.066, .074, .05, 18), cloth, head, .02, .222, -.01).rotation.z = -.14; }
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const sh = joint('sh' + n, chest, s * (crew ? .172 : .194), .385, 0); put(new T.SphereGeometry(.076, 18, 14), cloth, sh, s * -.012, -.012, 0, 1, 1.02, .98); put(sleeve(T, .07, .054, .27), cloth, sh);
    const el = joint('el' + n, sh, 0, -.275, 0); put(new T.SphereGeometry(.054, 14, 10), cloth, el); put(sleeve(T, .055, .042, .235), cloth, el);
    const ha = joint('ha' + n, el, 0, -.25, 0); put(rounded(T, .05, .1, .075, .02), look === 'black' || look === 'camo' ? boot : skin, ha, 0, -.03, .008);
    const th = joint('th' + n, hip, s * .088, -.05, 0); put(new T.SphereGeometry(.094, 16, 12), legs, th, 0, 0, 0, 1, 1, 1.08); put(sleeve(T, .095, .074, .42), legs, th, 0, 0, 0, 1, 1, 1.08); if (look === 'camo' || look === 'black') put(rounded(T, .035, .15, .12, .014), legs, th, s * .076, -.26, 0);
    const kn = joint('kn' + n, th, 0, -.42, 0); put(new T.SphereGeometry(.075, 14, 10), legs, kn, 0, 0, 0, 1, 1, 1.05); put(sleeve(T, .075, crew ? .07 : .066, look === 'grey' || crew ? .375 : .29), legs, kn, 0, 0, 0, 1, 1, 1.05); if (look === 'black' || look === 'camo') put(new T.TorusGeometry(.062, .02, 8, 18), legs, kn, 0, -.28, 0).rotation.x = Math.PI / 2;
    const an = joint('an' + n, kn, 0, -.4, 0); put(rounded(T, .095, .085, .25, .03), boot, an, 0, -.018, .045); if (look === 'black' || look === 'camo') put(new T.CylinderGeometry(.062, .058, .15, 12), boot, kn, 0, -.34, 0);
  }
  // the wand they run over you
  const wand = new T.Group(); J.haR.add(wand); wand.position.set(0, -.05, .03); put(new T.CylinderGeometry(.016, .02, .17, 10), boot, wand, 0, 0, .06).rotation.x = Math.PI / 2; const loop = put(new T.TorusGeometry(.05, .0095, 8, 32), new T.MeshBasicMaterial({ color: '#c9fff0', toneMapped: false }), wand, 0, 0, .21); loop.rotation.x = Math.PI / 2; loop.scale.set(.85, 1.6, 1); { const r = put(new T.TorusGeometry(.05, .012, 8, 32), gear, wand, 0, -.006, .21, .97, 1.78, 1); r.rotation.x = Math.PI / 2; put(rounded(T, .045, .035, .09, .01), gear, wand, 0, 0, .1); put(new T.SphereGeometry(.007, 8, 6), new T.MeshBasicMaterial({ color: '#ff4766' }), wand, 0, .02, .12); }
  g.userData.wand = wand; g.scale.setScalar({ black: 1.03, camo: 1.02, grey: 1.05, crew: .98 }[look]); let ph = 0, a = 0, k = 0, gr = 0;
  // pose: s is the guard from heist-rules.js
  g.userData.pose = (s, dt, t) => {
    a += (Math.min(1, s.spd / 1.35) - a) * Math.min(1, dt * 8); const run = Math.max(0, Math.min(1, (s.spd - 1.8) / 1.6)); k += (run - k) * Math.min(1, dt * 6); ph += dt * (s.spd * (3.9 - k * 1.1)); gr += ((s.st === 'grab' ? 1 : 0) - gr) * Math.min(1, dt * 7);
    const sw = Math.sin(ph), amp = a * (.42 + k * .36), alert = s.st === 'look' || s.st === 'search' ? 1 : 0;
    for (const [n, d] of [['L', 1], ['R', -1]]) { const p = ph + (d < 0 ? Math.PI : 0), q = Math.sin(p); J['th' + n].rotation.x = -q * amp - k * .12; J['kn' + n].rotation.x = a * (.12 + Math.max(0, Math.cos(p)) * (.72 + k * .7)); J['an' + n].rotation.x = -a * Math.max(0, q) * .22 + a * Math.max(0, -q) * .2; J['sh' + n].rotation.x = q * amp * .8; J['sh' + n].rotation.z = d * (.1 + k * .06); J['el' + n].rotation.x = -.18 - a * .14 - k * 1.05; }
    J.hip.position.y = .93 - Math.abs(sw) * .022 * a - k * .03 + Math.sin(t * 1.7 + s.path[0][0]) * .003; J.hip.rotation.y = sw * .09 * a; J.chest.rotation.y = -sw * .15 * a; J.chest.rotation.x = .03 + k * .2 + alert * .06; J.neck.rotation.y = s.look0 * .9 * (1 - gr); J.head.rotation.x = -k * .14 + (alert ? .05 : 0);
    if (a < .3 && s.st === 'patrol' && look !== 'crew') { const r = 1 - a / .3; J.shR.rotation.x += r * .34; J.shL.rotation.x += r * .34; J.elR.rotation.x -= r * .75; J.elL.rotation.x -= r * .75; J.shR.rotation.z -= r * -.02; J.elR.rotation.z = r * .5; J.elL.rotation.z = -r * .5; } else { J.elR.rotation.z = J.elL.rotation.z = 0; if (crew && a < .3) { J.elR.rotation.x -= .8; J.elR.rotation.z = .35; } }
    if (alert && a < .5) { J.shR.rotation.x -= .55; J.elR.rotation.x -= 1.1; }
    wand.visible = gr > .2; if (gr > .01) { J.shR.rotation.x = J.shR.rotation.x * (1 - gr) - gr * (1.15 + Math.sin(t * 2.6) * .42); J.elR.rotation.x = J.elR.rotation.x * (1 - gr) - gr * .35; }
  };
  return g;
}
function sleeve(T, a, b, L) { return new T.LatheGeometry([[0, -L], [b * .96, -L], [b * 1.02, -L * .7], [(a + b) / 2, -L * .4], [a, 0]].map(p => new T.Vector2(...p)), 16); }
export function rounded(T, w, h, d, r) { const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r; s.absarc(x, y, r, 0, Math.PI / 2); s.absarc(-x, y, r, Math.PI / 2, Math.PI); s.absarc(-x, -y, r, Math.PI, Math.PI * 1.5); s.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2); const b = Math.min(r * .7, d * .3), g = new T.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b * .7, bevelOffset: -b * .7, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -d / 2 + b); return g; }
let camoTex;
function camo(T) {
  if (camoTex) return camoTex; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let s = 9; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; x.fillStyle = '#6a7258'; x.fillRect(0, 0, 256, 256);
  for (const [col, n] of [['#4b5540', 26], ['#80805f', 18], ['#2f3429', 20]]) for (let i = 0; i < n; i++) { let px = rnd() * 256, py = rnd() * 256; x.fillStyle = col; for (let k = 0; k < 7; k++) { const w = 8 + rnd() * 26, h = 5 + rnd() * 12; for (const ox of [-256, 0, 256]) { x.beginPath(); x.ellipse(px + ox, py, w, h, rnd() * .6, 0, 7); x.fill(); } px += rnd() * 26 - 13; py += rnd() * 16 - 8; } }
  camoTex = new T.CanvasTexture(c); camoTex.wrapS = camoTex.wrapT = T.RepeatWrapping; camoTex.colorSpace = T.SRGBColorSpace; camoTex.repeat.set(R(2), R(2)); return camoTex;
}
