// dream-reaper-ally.js: the Reaper on KT's team (KT, 18 Dec 2026). It was one of the Wakeful, reprogrammed by the
// W4TCHERS; after the drive it is itself again and flies beside her. "Send the Reaper" takes it to the nearest W4TCHERS
// camera, which goes blind, or to the patrol drone, which is jammed. Only after the Event, and not in places with their own quiet.
import * as T from 'three';
import { makeReaperAngel, recruited } from '../reaper-angel.js?v=1';
const CAM_REACH = 20, DRONE_REACH = 16, FLY = 1.1, AHEAD = 2.8;

export function mountReaperAlly({ scene, camera, player, morning, tags, drones, hidden = () => false, has = () => false, teaser = false }) {
  const off = { on: false, update() {}, get visible() { return false; }, join() {} }; if (teaser) return off;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, pos = new T.Vector3(), want = new T.Vector3(), to = new T.Vector3(), from = new T.Vector3();
  let on = recruited(), angel = null, shown = false, job = null, cool = 0, turn = 0, hi = true, size = .24;
  const out = () => on && morning.phase === 'limbo' && !player.seat && !hidden();
  function build() { angel = makeReaperAngel(T, { still: calm, light: false }); angel.group.name = 'The Reaper · KT’s team'; angel.group.traverse(o => { o.raycast = () => {}; }); scene.add(angel.group); }
  function target() {
    let best = null, d = has('wings') ? CAM_REACH * 1.9 : CAM_REACH; const blind = new Set(tags?.blinded ?? []);
    for (const c of tags?.cams ?? []) { if (blind.has(c.i)) continue; const q = Math.hypot(c.root.position.x - player.pos.x, c.root.position.z - player.pos.z); if (q < d) { d = q; best = { kind: 'camera', cam: c, at: c.root.position }; } }
    const e = drones?.enemy; if (e?.visible && e.state === 'patrol') { const q = Math.hypot(e.x - player.pos.x, e.z - player.pos.z); if (q < DRONE_REACH && q < d) best = { kind: 'drone', at: new T.Vector3(e.x, 2.9, e.z) }; }
    return best;
  }
  function send(t) { job = { ...t, t: 0, done: false }; from.copy(pos); const s = morning.sound; s.tone(392, s.now + .02, .5, .05, 'triangle'); s.tone(784, s.now + .14, .6, .04, 'sine'); }
  function land() {
    job.done = true; const s = morning.sound; s.tone(1175, s.now + .01, .35, .05, 'triangle'); s.tone(196, s.now + .03, .5, .05, 'sawtooth');
    if (job.kind === 'camera') { const near = has('twin') && tags.cams.filter(c => c !== job.cam && !tags.blinded.includes(c.i)).map(c => [c, c.root.position.distanceTo(job.cam.root.position)]).filter(q => q[1] < 16).sort((a, b) => a[1] - b[1])[0]?.[0];
      if (tags.blindCam(job.cam.i)) { if (near) tags.blindCam(near.i); morning.say('The Reaper blinds it. ' + tags.blinded.length + ' of ' + tags.cams.length + ' W4TCHERS cameras dark.', 5); } }   // [ph]
    else if (drones.stun(10)) morning.say('The Reaper jams the patrol drone. It remembers that program.', 5);                                                                       // [ph]
  }
  morning.hooks.push(() => { if (!out() || !shown || job || cool > 0) return null; const t = target(); return t ? { low: true, label: 'Send the Reaper', run: () => send(t) } : null; });
  return {
    get on() { return on; }, get visible() { return !!angel && angel.group.visible; }, get position() { return pos; }, get busy() { return !!job; }, target, join() { on = true; },
    update(dt, time) {
      if (!out()) { if (angel) angel.group.visible = false; shown = false; job = null; return; }
      if (!angel) build(); cool = Math.max(0, cool - dt);
      const y = player.yaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
      // A phone held upright sees a narrow slice, so it flies closer in and smaller there.
      const half = AHEAD * Math.tan(camera.fov * Math.PI / 360) * camera.aspect, side = Math.min(1.7, half * .5); size = Math.min(.24, half * .15);
      want.set(player.pos.x + fx * AHEAD - rx * side, player.pos.y + .75 + (calm ? 0 : Math.sin(time * 1.5) * .06), player.pos.z + fz * AHEAD - rz * side);
      let strike = 0, face = Math.atan2(fx, fz) + Math.PI - .5;
      if (job) {
        job.t += dt; const k = Math.min(1, job.t / FLY), e = k * k * (3 - 2 * k); to.copy(job.at); to.y -= .3;
        const dx = player.pos.x - to.x, dz = player.pos.z - to.z, n = Math.hypot(dx, dz) || 1; to.x += dx / n * .9; to.z += dz / n * .9;
        if (k < 1) { pos.lerpVectors(from, to, e); pos.y += Math.sin(k * Math.PI) * .8; strike = k; face = Math.atan2(job.at.x - from.x, job.at.z - from.z); }
        else { if (!job.done) land(); strike = Math.max(-1, 1 - (job.t - FLY) * 8); face = Math.atan2(job.at.x - pos.x, job.at.z - pos.z); if (job.t > FLY + .7) { job = null; cool = has('wings') ? 0 : 2; } }
      } else if (!shown || pos.distanceTo(want) > 30) pos.copy(want); else pos.lerp(want, calm ? 1 : 1 - Math.exp(-3 * dt));
      const d = Math.atan2(Math.sin(face - turn), Math.cos(face - turn)); turn += d * (calm ? 1 : 1 - Math.exp(-6 * dt));
      angel.group.position.copy(pos); angel.group.rotation.y = turn; angel.group.scale.setScalar(size * (job ? 1.6 : 1)); angel.group.visible = shown = true; angel.update(time, { good: 1, strike, wind: 0 });
      if (hi) { hi = false; let met = false; try { met = localStorage.getItem('mw-reaper-met') === '1'; localStorage.setItem('mw-reaper-met', '1'); } catch {} if (!met) morning.say('The Reaper is with you. Near a W4TCHER, send it.', 7); }   // [ph]
    },
  };
}
