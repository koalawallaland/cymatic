// dream-hail.js — cut one open. Hailstones lie near each poisoned patch. Cut one and its rings show.
//   REAL  — hail grows in layers as it is carried up through a storm again and again. Milky rings are dry growth
//           (air trapped in the ice), clear rings are wet growth. A hailstone is a record of its own storm.
//   STORY — the number of milky rings is the note the ground nearby answers to.
// Wording marked [ph] is Claude's placeholder for Astra.
import * as T from 'three';

export const HAIL_COPY = {
  take: 'Cut the hailstone open',
  real: 'REAL · Hail grows in layers. Each milky ring is one trip up through the storm; the clear ice between is where it fell and got wet.',
  story: 'STORY · Count the milky rings. The ground here answers to that note.',                    // [ph]
  said: 'It is colder than ice should be. The rings are perfectly even.',                           // [ph]
};

const onePath = () => document.body.classList.contains('mw-quiet') && !document.body.classList.contains('mw-extras');   // parked while the one path is being played
export function mountHail({ scene, player, morning, bloom, mobile }) {
  const geo = new T.IcosahedronGeometry(.17, 2), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 1 + .16 * Math.sin(x * 31 + y * 17) * Math.cos(z * 23 + x * 11); pos.setXYZ(i, x * k, y * k * .85, z * k); } geo.computeVertexNormals();
  const ice = new T.MeshStandardMaterial({ color: '#f4fbff', roughness: .15, metalness: .05, transparent: true, opacity: .82, emissive: '#bfe6ff', emissiveIntensity: .25 });
  const stones = bloom.patches.map((patch, i) => { const a = 1.1 + i * 2.2, x = patch.x + Math.cos(a) * 3.1, z = patch.z + Math.sin(a) * 3.1, m = new T.Mesh(geo, ice); m.position.set(x, .15, z); m.rotation.set(i, i * 2, 0); scene.add(m);
    for (let k = 0; k < 4; k++) { const s = new T.Mesh(geo, ice); s.scale.setScalar(.3 + (k % 2) * .2); s.position.set(x + Math.cos(k * 1.9) * (.4 + k * .12), .05, z + Math.sin(k * 1.9) * (.4 + k * .12)); scene.add(s); m.userData.kin = [...(m.userData.kin ?? []), s]; }
    return { patch, x, z, m, rings: patch.def.pad + 1 }; });

  const css = document.createElement('style');
  css.textContent = `#hail{position:fixed;z-index:8;inset:0;display:grid;place-items:center;background:#05070cd9}#hail[hidden]{display:none}
  #hail div{width:min(92vw,360px);text-align:center;color:#eaf6ff;font:11px/1.5 ui-monospace,Menlo,monospace}#hail canvas{position:static;inset:auto;width:100%;aspect-ratio:1;display:block}
  #hail h3{margin:0;font:800 20px system-ui;letter-spacing:.04em;color:#fff;text-shadow:0 0 14px #bfe6ff}#hail p{margin:6px 0 0}#hail .story{color:#ffd3ec}#hail button{margin-top:10px;font:inherit;padding:8px 14px;border-radius:99px;border:2px solid #bfe6ff;background:#0000;color:#eaf6ff}`;
  document.head.append(css);
  const el = document.createElement('section'); el.id = 'hail'; el.hidden = true; el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div><h3>Cut one open.</h3><canvas width="360" height="360" aria-hidden="true"></canvas><p class="count"></p><p class="real"></p><p class="story"></p><button type="button">put it down</button></div>';
  document.body.append(el); const g = el.querySelector('canvas').getContext('2d'); let open = null, t = 0, cut = false;
  el.querySelector('button').onclick = () => { open = null; el.hidden = true; };
  const lump = (cx, cy, R, seed, squash = 1) => { g.beginPath(); for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2, r = R * (1 + .07 * Math.sin(a * 7 + seed) + .04 * Math.sin(a * 13 + seed * 2)); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r * squash); } g.closePath(); };
  function draw(stone) {                                         // two halves part; the slice between them shows the rings
    g.clearRect(0, 0, 360, 360); const part = Math.min(1, t / 1.4), e = 1 - Math.pow(1 - part, 3), gap = e * 108, R = 96;
    for (const [dy, seed] of [[-gap, 1], [gap, 4]]) { lump(180, 180 + dy, R, seed, .62); const grad = g.createRadialGradient(150, 160 + dy, 8, 180, 180 + dy, R); grad.addColorStop(0, '#ffffff'); grad.addColorStop(.7, '#dfeaf2'); grad.addColorStop(1, '#8fa6b8'); g.fillStyle = grad; g.fill(); g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; g.stroke(); }
    if (e > .15) { g.save(); g.globalAlpha = Math.min(1, (e - .15) * 2.2); lump(180, 180, R, 2.5, .62); g.fillStyle = '#1a2430'; g.fill(); g.strokeStyle = '#eaf6ff'; g.lineWidth = 3; g.stroke(); g.clip();
      const n = stone.rings, shown = Math.min(n, Math.floor(Math.max(0, t - 1.2) / .45) + (t > 1.2 ? 1 : 0));
      for (let k = n; k >= 1; k--) { const r = R * (.16 + .8 * k / n); g.beginPath(); g.ellipse(180, 180, r, r * .62, 0, 0, 7); g.fillStyle = k <= shown ? '#f4fbff' : '#2a3644'; g.fill(); g.beginPath(); g.ellipse(180, 180, r - R * .8 / n * .5, (r - R * .8 / n * .5) * .62, 0, 0, 7); g.fillStyle = '#1a2430'; g.fill(); }
      g.beginPath(); g.ellipse(180, 180, R * .1, R * .062, 0, 0, 7); g.fillStyle = '#ffffff'; g.fill();
      for (let i = 0; i < 40; i++) { const a = i * 2.4, r = R * (.2 + (i * 37 % 70) / 100); g.fillStyle = '#ffffff55'; g.fillRect(180 + Math.cos(a) * r, 180 + Math.sin(a) * r * .62, 1.5, 3); }
      g.restore(); el.querySelector('.count').textContent = shown ? `${shown} milky ring${shown > 1 ? 's' : ''}` + (shown === n ? ` · pad ${n}` : '…') : ''; }
  }
  morning.hooks.push(({ dist }) => { if (morning.phase !== 'limbo' || onePath()) return null;
    for (const s of stones) if (dist(s.x, s.z) < 1.9) return { label: HAIL_COPY.take, run: () => { open = s; t = 0; cut = true; el.hidden = false; el.querySelector('.real').textContent = HAIL_COPY.real; el.querySelector('.story').textContent = HAIL_COPY.story; el.querySelector('.count').textContent = '';
      morning.say(HAIL_COPY.said, 5); morning.sound.tone(2400, morning.sound.now + .05, .12, .03, 'triangle'); for (let k = 0; k < s.rings; k++) morning.sound.tone(7.83 * [14, 21, 28, 35, 42, 56][s.patch.def.pad], morning.sound.now + 1.3 + k * .45, .5, .04, 'sine'); } };
    return null; });
  return { stones, get open() { return !!open; }, get cut() { return cut; },
    update(dt, time, quiet) { const limbo = morning.phase === 'limbo' && !onePath(); for (const s of stones) { s.m.visible = limbo; for (const k of s.m.userData.kin) k.visible = limbo; if (limbo && !quiet) s.m.rotation.y += dt * .2; }
      if (open) { t += dt; draw(open); if (Math.hypot(player.pos.x - open.x, player.pos.z - open.z) > 5) { open = null; el.hidden = true; } } } };
}
