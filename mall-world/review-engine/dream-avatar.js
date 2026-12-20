// dream-avatar.js — play as KT. When the kt model slot is filled, her model walks where the player walks and the
// camera follows from behind her shoulder. V (or the View button) switches between this and the first-person view.
import * as T from 'three';
import { bindRightHand } from './dream-reach.js';
import { loadSlot } from '@mall/dream-glb';

const FOOT_PACE = { walk: 1.43, run: 3.1 };
const HEIGHT = 1.66, CAM_DIST = 3.1, CAM_MIN = .7, HEAD = 1.5, SIT_HIP = .86;   // SIT_HIP: how high her hip joints are when she stands
export function mountAvatar({ scene, world, player, camera, mobile, isDriving = () => false, isFramed = () => false, onStep = () => {} }) {
  const body = new T.Group(); body.visible = false; scene.add(body);
  const inner = new T.Group(); body.add(inner);
  let ready = false, third = true, facing = 0, phase = 0, moveAmt = 0, lean = 0, lastStep = 0, mixer = null, clips = {}, playing = null, camDist = CAM_DIST, shoulderX = 0, statue = null;
  const previous = new T.Vector3(), aim = new T.Vector3();
  let reachTurn = true;
  let sampled = false, reach = 0, hand = null, grip = null, shoulder = null, elbow = null, legs = null, pelvis = null, sitAmt = 0, air = 0;
  try { third = localStorage.getItem('mw-view') !== 'first'; } catch {}
  const button = document.createElement('button'); button.id = 'view-mode'; button.hidden = true; button.setAttribute('aria-label', 'Switch between playing as KT and first person');
  const label = () => { button.textContent = third ? 'View · KT' : 'View · eyes'; };
  const toggle = () => { third = !third; label(); try { localStorage.setItem('mw-view', third ? 'third' : 'first'); } catch {} };
  button.onclick = toggle; label(); document.getElementById('characters')?.after(button);
  if (mobile) button.style.cssText = 'position:fixed;right:12px;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 190px);z-index:4';   // off the crowded top bar on phones
  addEventListener('keydown', e => { if (e.code === 'KeyV' && !e.repeat && ready && !e.target.matches?.('input,textarea,select')) toggle(); });

  loadSlot('kt').then(m => {
    if (!m) return;
    const b = new T.Box3().setFromObject(m.scene), size = b.getSize(new T.Vector3()), c = b.getCenter(new T.Vector3()), k = HEIGHT / size.y;
    m.scene.scale.setScalar(k); m.scene.position.set(-c.x * k, -b.min.y * k, -c.z * k); inner.add(m.scene);
    hand = bindRightHand(m.scene); grip = m.scene.getObjectByName('GripR');
    shoulder = m.scene.getObjectByName('ShoulderR'); elbow = m.scene.getObjectByName('ElbowR');
    const bone = n => m.scene.getObjectByName(n); pelvis = bone('Pelvis');
    legs = [['HipL', 'KneeL'], ['HipR', 'KneeR']].map(([h, k]) => ({ hip: bone(h), knee: bone(k) })).filter(l => l.hip && l.knee).map(l => ({ ...l, hip0: l.hip.quaternion.clone(), knee0: l.knee.quaternion.clone() })); if (legs.length < 2) legs = null;
    if (m.animations.length) { mixer = new T.AnimationMixer(m.scene); for (const a of m.animations) { const n = a.name.toLowerCase(); for (const key of ['idle', 'walk', 'run']) if (n.includes(key) && !clips[key]) clips[key] = mixer.clipAction(a); } clips.idle ??= mixer.clipAction(m.animations[0]); }
    facing = player.yaw + Math.PI; ready = true; button.hidden = false;
  });
  const play = key => { const next = clips[key] ?? clips.walk ?? clips.idle; if (!next || next === playing) return; next.reset().fadeIn(.2).play(); playing?.fadeOut(.2); playing = next; };
  // How far back the camera can sit before it would be inside a wall or a piece of furniture.
  const clear = (hx, hz, dx, dz, want, from = CAM_MIN) => { let ok = from; for (let d = from; d <= want + .001; d += .2) { const x = hx + dx * d, z = hz + dz * d, r = .22; let hit = false;
      for (const b of world.colliders) { if (hx > b.minX && hx < b.maxX && hz > b.minZ && hz < b.maxZ) continue;   // sitting on it: the thing under you does not block the view
        if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) { hit = true; break; } } if (hit) break; ok = d; } return ok; };

  return {
    get third() { return ready && third; }, get ready() { return ready; }, body,
    get pace() { return ready && third && !isDriving() && !isFramed() ? FOOT_PACE : undefined; },
    setReach(point, weight, turn = true) { if (point) aim.copy(point); reach = weight; reachTurn = turn; },
    gripWorld(out) { return grip && body.visible ? grip.getWorldPosition(out) : null; },
    update(dt, active, quiet) {
      const on = ready && third && !isDriving() && !isFramed();
      body.visible = on;
      document.body.classList.toggle('third-person', on); // no first-person aiming dot over KT’s shoulder
      statue ??= scene.getObjectByName('model:kt')?.parent ?? null; if (statue) statue.visible = !on;   // one KT at a time: the studio's stands in only when you are not her
      const dx = player.pos.x-previous.x, dz = player.pos.z-previous.z;
      const displacement = Math.hypot(dx,dz);
      const distance = active && sampled && displacement < .65 ? displacement : 0;
      previous.copy(player.pos); sampled = on && active;
      if (!on) return;
      const seat = player.seat, speed = dt > 0 && !seat ? distance/dt : 0, moving = speed > .06;
      sitAmt += ((seat ? 1 : 0) - sitAmt) * (1 - Math.exp(-9 * dt)); air += ((player.airborne ? 1 : 0) - air) * (1 - Math.exp(-16 * dt));
      if (seat && seat.yaw !== undefined) { const d = seat.yaw + Math.PI - facing; facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-10 * dt)); }   // sit facing the way the seat faces
      if (moving || (reach > 0 && reachTurn)) {
        // Angle the right shoulder slightly toward the handle.
        const want = reach > 0 && reachTurn ? Math.atan2(aim.x-player.pos.x,aim.z-player.pos.z)+1.18 : Math.atan2(dx,dz);
        const delta = want-facing;
        facing += Math.atan2(Math.sin(delta),Math.cos(delta)) * (1-Math.exp(-(reach > 0 ? 18 : 12)*dt));
      }
      moveAmt += ((moving ? Math.min(1, speed / 3) : 0) - moveAmt) * (1 - Math.exp(-14 * dt)); phase = player.stride * (Math.PI / .75);   // one footfall every .75 m: her body follows the ground, not the clock
      lean += (Math.max(-1, Math.min(1, (player.accel || 0) / 18)) - lean) * (1 - Math.exp(-12 * dt));
      const stepNo = Math.floor(phase / Math.PI); if (moving && stepNo !== lastStep) onStep(speed); lastStep = stepNo;
      // Seated: her hips come down to the seat. In the air: she leaves the floor with you.
      body.position.set(player.pos.x, (player.lift || 0) - sitAmt * Math.max(0, SIT_HIP - (seat?.height ?? player.lastSeatHeight ?? .5)), player.pos.z); body.rotation.y = facing;
      if (mixer) {
        // Restore the arm before the mixer samples it; reach is a per-frame overlay.
        if (hand) { shoulder.quaternion.identity(); elbow.quaternion.identity(); }
        if (legs) for (const l of legs) { l.hip.quaternion.copy(l.hip0); l.knee.quaternion.copy(l.knee0); }   // same for the legs: a clip with no leg track must not let the sit pose pile up frame after frame
        const gait = speed > 1.9 && clips.run ? 'run' : 'walk';
        play(moving && !player.airborne ? gait : 'idle');
        if (moving && playing === clips[gait]) {
          const stride = gait === 'run' ? 1.42 : .99;
          playing.timeScale = speed * playing.getClip().duration / stride;
        } else if (playing) playing.timeScale = 1;
        mixer.update(active ? dt : 0);
        if (hand && reach > 0) hand(aim,reach);
        // Poses laid over the clip: thighs forward and shins down for sitting, a small tuck in the air.
        if (legs && (sitAmt > .001 || air > .001)) for (const l of legs) { l.hip.rotateX(-(1.5 * sitAmt + .5 * air)); l.knee.rotateX(1.5 * sitAmt + .9 * air); }
      }
      else if (quiet) { inner.position.y = 0; inner.rotation.set(0, 0, 0); }
      else { const run = Math.min(1.6, speed / 3), land = Math.abs(Math.sin(phase));
        inner.position.y = (land * .06 + Math.sin(phase * .25) * .006) * moveAmt * Math.min(1.4, run);       // bounce on each footfall
        inner.rotation.x = (.09 * run + .12 * lean) * moveAmt + (moving ? 0 : .12 * lean);                     // lean into the start, rock back on the stop
        inner.rotation.z = Math.sin(phase) * .07 * moveAmt; inner.rotation.y = Math.sin(phase) * .09 * moveAmt; // hip roll and shoulder twist, alternating with each step
        inner.scale.set(1 + (1 - land) * .012 * moveAmt, 1 - (1 - land) * .02 * moveAmt, 1 + (1 - land) * .012 * moveAmt); }   // a little squash as the foot lands
      // Camera: orbit her head with the same yaw and pitch the first-person view uses.
      const tall = innerHeight > innerWidth * 1.15, pitch = Math.max(-.55, Math.min(1.1, -player.pitch + (tall ? .3 : .12))), cp = Math.cos(pitch), bx = Math.sin(player.yaw), bz = Math.cos(player.yaw);
      const free = clear(player.pos.x, player.pos.z, bx, bz, CAM_DIST * cp); camDist += (Math.min(CAM_DIST, free / Math.max(.25, cp)) - camDist) * (1 - Math.exp(-(free < camDist * cp ? 30 : 5) * dt));
      // With a wall close behind her the camera would look into her hair, so it slides out past her right shoulder, as far as the room allows.
      const close = Math.max(0, Math.min(1, (2.1 - camDist) / 1)), wantSide = (mobile ? 0 : .35 * Math.min(1, camDist / CAM_DIST)) * (1 - close) + .5 * close;
      const roomy = close > 0 ? Math.max(0, clear(player.pos.x + bx * cp * camDist, player.pos.z + bz * cp * camDist, bz, -bx, wantSide, .1)) : wantSide;
      shoulderX += (Math.min(wantSide, roomy) - shoulderX) * (1 - Math.exp(-8 * dt)); const side = shoulderX;
      const head = HEAD + (player.lift || 0) * .6 - sitAmt * .42;                                                 // the camera follows her head down into a chair, and part of the way up on a jump
      const y = Math.max(.35, Math.min(2.75, head + Math.sin(pitch) * camDist));
      camera.position.set(player.pos.x + bx * cp * camDist + bz * side, y, player.pos.z + bz * cp * camDist - bx * side);
      camera.lookAt(player.pos.x + bz * side * .6 - bx * 1.2, head - Math.sin(pitch) * .6 - (tall ? .25 : 0), player.pos.z - bx * side * .6 - bz * 1.2);   // on a tall phone screen, look down a little so the frame is her and the floor, not the ceiling
    },
  };
}
