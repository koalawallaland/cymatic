// The mushroom network inside the world (KT, 17 Dec 2026). Once the Mushroom Trail's notes have been played back, a ring
// of mushrooms stands at every place, glowing threads cross the sky between the places that are joined, and the live map
// shows KT, the W4TCHER drone and the ground plan as they are now. Before that this module builds nothing.
import * as T from 'three';
import { CAP, PLACES, ROOTS, byId, mountMap, portUrl, readPlan, readWeb, ring, rootPlace, savePlan, standAt } from '../spore-web.js?v=web14';

const REACH = 2.1, SEEN = 130, PLAN = 30;
const gap = (x, z, b) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
// A clear bit of floor beside where you arrive, with no wall between the two.
export function findSpot([px, pz], colliders, room = .5) {
  const near = colliders.filter(b => gap(px, pz, b) < 6), clear = (x, z, r) => near.every(b => gap(x, z, b) >= r);
  for (const r of [2.6, 3.2, 2, 3.8, 1.6]) for (const a of [.6, -.6, 1, -1, .25, -.25, 1.5, -1.5, 2.2, -2.2, 3.1]) {
    const x = px + Math.sin(a) * r, z = pz - Math.cos(a) * r; if (!clear(x, z, room)) continue;
    let open = true; for (let k = 1; k < 8 && open; k++) open = clear(px + (x - px) * k / 8, pz + (z - pz) * k / 8, .12); if (open) return [x, z]; }
  return [px + 1, pz - 1];
}
export const planOf = ([x, z], colliders, cap) => ({ at: [+x.toFixed(1), +z.toFixed(1)], cap, walls: colliders.filter(b => b.maxX > x - PLAN - 6 && b.minX < x + PLAN + 6 && b.maxZ > z - PLAN && b.minZ < z + PLAN).slice(0, 220).map(b => [b.minX, b.minZ, b.maxX, b.maxZ].map(n => +n.toFixed(1))) });
export function nearestPlace(x, z, positions, reach = 46) { let best = null, d = reach; for (const p of PLACES) { if (p.kind !== 'world' || !positions[p.id]) continue; const q = Math.hypot(positions[p.id][0] - x, positions[p.id][1] - z); if (q < d) { d = q; best = p.id; } } return best; }

export function mountSpores({ scene, world, player, morning, positions, travel, pause, enter, getActive = () => true, blocked = () => '', drone = () => null, news = () => ({}), spots = {}, mobile = false, teaser = false }) {
  if (teaser) return { awake: false, update() {}, open() { return false; } };
  const places = PLACES.filter(p => p.kind === 'world' && positions[p.id]), clusters = new Map(), threads = [], group = new T.Group(); group.name = 'spore-network'; scene.add(group);
  let web = readWeb(), built = false, tick = 0, btn = null;
  const here = () => nearestPlace(player.pos.x, player.pos.z, positions);
  const enemyAt = () => { const e = drone(); return e?.visible ? e : null; };
  const map = mountMap({
    base: new URL('../', import.meta.url), here, blocked,
    live: () => { const e = enemyAt(), at = e && nearestPlace(e.x, e.z, positions, 22), id = here(); return { news: news(), danger: at ? [at] : [], drone: e, pin: id ? { id, x: player.pos.x, z: player.pos.z, yaw: player.yaw, t: Date.now() } : readWeb().here, plan: k => positions[k] ? planOf(positions[k], world.colliders, clusters.get(k)?.at) : readPlan(k) }; },
    onOpen: pause0, onClose: enter,
    port(id) { if (byId[id].kind !== 'world') return false; flash(byId[id].color); travel(id); enter(); return true; },
  });
  function pause0() { pause(); document.getElementById('intro').hidden = true; }
  function flash(color) { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; const d = document.createElement('div'); d.style.cssText = `position:fixed;inset:0;z-index:30;pointer-events:none;background:radial-gradient(circle,transparent,${color});opacity:.85;transition:opacity .9s`; document.body.append(d); requestAnimationFrame(() => requestAnimationFrame(() => { d.style.opacity = 0; })); setTimeout(() => d.remove(), 1000); }

  // ---- shapes ----
  const capG = new T.LatheGeometry([[0, 1], [.34, .94], [.66, .74], [.9, .42], [1, .08], [.96, -.02], [.6, .06], [0, .1]].map(([x, y]) => new T.Vector2(x, y)), mobile ? 14 : 22), stemG = new T.CylinderGeometry(.5, .8, 1, 9); stemG.translate(0, .5, 0);
  const stemM = new T.MeshStandardMaterial({ color: '#f1e6f6', emissive: '#6d5a86', emissiveIntensity: .5, roughness: .8 });
  const rootG = (() => { const pos = [], col = []; let s = 3; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 9; i++) { let a = i / 9 * 6.283 + rnd() * .5, x = 0, z = 0, w = .05; const n = 12, len = 2 + rnd() * 2.6; let L = [x, z, x, z];
      for (let k = 1; k <= n; k++) { a += (rnd() - .5) * .7; x += Math.cos(a) * len / n; z += Math.sin(a) * len / n; w = .05 * (1 - k / (n + 1)); const R = [x - Math.sin(a) * w, z + Math.cos(a) * w, x + Math.sin(a) * w, z - Math.cos(a) * w], c0 = 1 - (k - 1) / n, c1 = 1 - k / n;
        for (const [X, Z, c] of [[L[0], L[1], c0], [R[0], R[1], c1], [L[2], L[3], c0], [L[2], L[3], c0], [R[0], R[1], c1], [R[2], R[3], c1]]) { pos.push(X, 0, Z); col.push(c, c, c); } L = R; } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g; })();
  const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.3, '#ffffff66'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const dull = new T.Color('#6f6488'), red = new T.Color('#ff4f7a'), tmp = new T.Color(), m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), e3 = new T.Euler();
  // A thread is a hair where it leaves the caps and thickens overhead, so it reads from far away without being a beam up close.
  function thread(curve, n) { const g = new T.TubeGeometry(curve, n, 1, 5, false), a = g.attributes.position, c = new T.Vector3(); for (let i = 0; i <= n; i++) { curve.getPointAt(i / n, c); const r = .012 + .15 * Math.min(1, Math.max(0, c.y - 3) / 22); for (let k = 0; k <= 5; k++) { const j = i * 6 + k; a.setXYZ(j, c.x + (a.getX(j) - c.x) * r, c.y + (a.getY(j) - c.y) * r, c.z + (a.getZ(j) - c.z) * r); } } g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g; }
  let floors = [];
  function floorAt(x, z) { const ray = new T.Raycaster(new T.Vector3(x, 1.3, z), new T.Vector3(0, -1, 0), 0, 2.2); const hit = ray.intersectObjects(floors, false).find(h => h.point.y > -.4 && h.point.y < .5); return hit ? hit.point.y : 0; }
  function build() {
    built = true; scene.updateMatrixWorld(); scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.visible && !Array.isArray(o.material) && (o.material?.opacity ?? 1) > .4) floors.push(o); });
    for (const p of places) { const at = spots[p.id] ?? findSpot(positions[p.id], world.colliders), g = new T.Group(); g.position.set(at[0], floorAt(...at) + .01, at[1]); g.name = `spore-${p.id}`;
      const color = new T.Color().setHSL(p.hue / 360, .9, .52), capM = new T.MeshStandardMaterial({ color: dull.clone(), emissive: color.clone(), emissiveIntensity: .05, roughness: .45, side: T.DoubleSide });
      const N = 6, caps = new T.InstancedMesh(capG, capM, N), stems = new T.InstancedMesh(stemG, stemM, N);
      for (let i = 0; i < N; i++) { const big = i === 0, a = i * 2.4 + p.x, r = big ? 0 : .3 + (i % 3) * .13, h = big ? .62 : .2 + ((i * 37) % 10) * .025, w = big ? .3 : .11 + ((i * 53) % 10) * .008; e3.set(Math.sin(a) * .12, 0, Math.cos(a) * .12); q4.setFromEuler(e3);
        stems.setMatrixAt(i, m4.compose(v3.set(Math.cos(a) * r, 0, Math.sin(a) * r), q4, s3.set(w * .26, h, w * .26))); caps.setMatrixAt(i, m4.compose(v3.set(Math.cos(a) * r + Math.cos(a) * -.12 * h * .8, h * .93, Math.sin(a) * r + Math.sin(a) * .12 * h * .8), q4, s3.set(w, w * .72, w))); }
      const rootsM = new T.MeshBasicMaterial({ color: color.clone(), vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }), roots = new T.Mesh(rootG, rootsM); roots.position.y = .02; roots.rotation.y = p.x;
      const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: color.clone(), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); halo.position.y = .6; halo.scale.setScalar(2.2);
      g.add(caps, stems, roots, halo); group.add(g); clusters.set(p.id, { p, at: [+at[0].toFixed(1), +at[1].toFixed(1)], g, capM, rootsM, halo, color, lit: 0, wave: 0 }); }
    floors = [];
    // Threads join only places standing in the world; scenes with their own page join through the map.
    for (const [a, b] of worldRoots()) { const A = clusters.get(a), B = clusters.get(b); if (!A || !B) continue; const d = A.g.position.distanceTo(B.g.position), up = Math.min(70, 12 + d * .32), low = A.g.position.clone().setY(.5), far = B.g.position.clone().setY(.5);
      const curve = new T.CubicBezierCurve3(low, low.clone().lerp(far, .06).setY(up), low.clone().lerp(far, .94).setY(up), far), mat = new T.MeshBasicMaterial({ color: A.color.clone().lerp(B.color, .5), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
      const mesh = new T.Mesh(thread(curve, Math.min(110, Math.max(40, Math.round(d / 4)))), mat), bead = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffffff', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })); bead.scale.setScalar(1.1); group.add(mesh, bead); threads.push({ a, b, d, curve, mesh, mat, bead, t: (threads.length * .31) % 1 }); }
    // Other modules cast rays at the whole scene (spray paint, for one). The network is light, not a surface: rays pass through.
    group.traverse(o => { o.raycast = () => {}; }); addButton(); paint(true);
  }
  function addButton() { const bar = document.getElementById('quiet-bar'); if (!bar || btn) return; btn = document.createElement('button'); btn.type = 'button'; btn.id = 'spore-btn'; btn.title = mobile ? 'Mushroom map' : 'Mushroom map (I)'; btn.setAttribute('aria-label', btn.title); btn.innerHTML = CAP('#8affd6'); btn.style.cssText = 'display:grid;place-items:center'; btn.onclick = e => { e.stopPropagation(); btn.blur(); map.open(here() ?? undefined); }; bar.append(btn); }
  function paint(now = false) { for (const [id, c] of clusters) { c.on = !!web.rooted[id]; if (now) c.lit = c.on ? 1 : 0; } for (const t of threads) t.to = web.rooted[t.a] && web.rooted[t.b] ? .62 : web.rooted[t.a] || web.rooted[t.b] ? .1 : 0; }
  function sync() { const w = readWeb(); if (!w.awake) return; web = w; if (!built) build(); else paint(); }
  function touch(id) {
    if (!rootPlace(id)) { map.open(id); return; } savePlan(id, planOf(positions[id], world.colliders, clusters.get(id).at)); const c = clusters.get(id); c.wave = 1; sync();
    const s = morning.sound; for (const [i, r] of [1, 1.25, 1.5, 2].entries()) s.tone(byId[id].hz * r, s.now + .02 + i * .1, 1.8, .06, i ? 'sine' : 'triangle'); morning.say(`${byId[id].label} is on the mushroom network.`, 5);
  }
  // `low` lets anything the story wants to say at the same spot go first.
  morning.hooks.push(({ dist }) => { if (!built) return null; for (const [id, c] of clusters) if (dist(c.g.position.x, c.g.position.z) < REACH) return { low: true, label: c.on ? 'Open the mushroom map' : 'Touch the mushrooms', run: () => touch(id) }; return null; });
  addEventListener('keydown', e => { if (e.code === 'KeyI' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && built && getActive() && !document.querySelector('dialog[open]') && !e.target.matches?.('input,textarea,select')) map.open(here() ?? undefined); });
  addEventListener('storage', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); }); sync();

  // ?spore=hotel: someone ported in from another scene.
  const asked = new URLSearchParams(location.search).get('spore'); let arrived = null;
  if (asked) { const u = new URL(location.href); u.searchParams.delete('spore'); try { history.replaceState(history.state, '', u); } catch {} if (web.rooted[asked] && positions[asked]) { travel(asked); arrived = asked; } }

  return {
    map, clusters, threads, sync, here, arrived, portUrl, get awake() { return built; }, open: id => map.open(id),
    update(dt, time, quiet) {
      if (!built) return; tick += dt; if (tick > 2 && getActive()) { tick = 0; const id = here(); if (id && !blocked()) { standAt({ id, x: player.pos.x, z: player.pos.z, yaw: player.yaw }); web = readWeb(); } }
      const e = enemyAt(), px = player.pos.x, pz = player.pos.z;
      for (const c of clusters.values()) { const x = c.g.position.x, z = c.g.position.z; c.g.visible = Math.hypot(x - px, z - pz) < SEEN; if (!c.g.visible) continue;
        c.lit += ((c.on ? 1 : 0) - c.lit) * Math.min(1, dt * 1.6); c.wave = Math.max(0, c.wave - dt * .5); const bad = e ? Math.max(0, 1 - Math.hypot(e.x - x, e.z - z) / 14) : 0, beat = quiet ? .5 : .5 + .5 * Math.sin(time * 1.4 + c.p.x);
        tmp.copy(c.color).lerp(red, bad); c.capM.color.copy(dull).lerp(tmp, .25 + c.lit * .75); c.capM.emissive.copy(tmp); c.capM.emissiveIntensity = .08 + c.lit * (.34 + beat * .22) + c.wave; c.rootsM.color.copy(tmp); c.rootsM.opacity = .05 + c.lit * .5; c.halo.material.color.copy(tmp); c.halo.material.opacity = c.lit * (.12 + beat * .08) + c.wave * .5; }
      for (const t of threads) { t.mat.opacity += ((t.to ?? 0) - t.mat.opacity) * Math.min(1, dt * 1.2); t.mesh.visible = t.mat.opacity > .01; const go = t.to > .5 && !quiet; t.bead.material.opacity = go ? .95 : 0; t.bead.visible = go; if (go) { t.t = (t.t + dt * 14 / t.d) % 1; t.curve.getPoint(t.t, t.bead.position); } }
    },
  };
}
// The map's tree passes through scenes that have their own page. In the world, each place joins the nearest world place on its way to the trail.
export function worldRoots() {
  const up = {}, queue = ['trail'], seen = new Set(queue); while (queue.length) { const a = queue.shift(); for (const [p, q] of ROOTS) { const b = p === a ? q : q === a ? p : null; if (b && !seen.has(b)) { seen.add(b); up[b] = a; queue.push(b); } } }
  const out = []; for (const p of PLACES) { if (p.kind !== 'world' || p.id === 'tokyo') continue; let a = up[p.id]; while (a && byId[a].kind !== 'world') a = up[a]; out.push([a ?? 'tokyo', p.id]); } return out;
}
