// dream-avatar.js — play as KT. When the kt model slot is filled, her model walks where the player walks and the
// camera follows from behind her shoulder. V (or the View button) switches between this and the first-person view.
// The model has no skeleton yet, so movement is a lean, a bob and a sway, not a walk cycle. If a rigged model with
// clips named like "idle" / "walk" / "run" is dropped into the slot later, those clips are used instead.
import * as T from 'three';
import { loadSlot } from '@mall/dream-glb';

const HEIGHT = 1.66, CAM_DIST = 3.1, CAM_MIN = .7, HEAD = 1.5;
export function mountAvatar({ scene, world, player, camera, mobile, isDriving = () => false, isFramed = () => false, onStep = () => {} }) {
  const body = new T.Group(); body.visible = false; scene.add(body);
  const inner = new T.Group(); body.add(inner);
  let ready = false, third = true, facing = 0, phase = 0, moveAmt = 0, lean = 0, lastStep = 0, mixer = null, clips = {}, playing = null, camDist = CAM_DIST, statue = null;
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
    if (m.animations.length) { mixer = new T.AnimationMixer(m.scene); for (const a of m.animations) { const n = a.name.toLowerCase(); for (const key of ['idle', 'walk', 'run']) if (n.includes(key) && !clips[key]) clips[key] = mixer.clipAction(a); } clips.idle ??= mixer.clipAction(m.animations[0]); }
    facing = player.yaw + Math.PI; ready = true; button.hidden = false;
  });
  const play = key => { const next = clips[key] ?? clips.walk ?? clips.idle; if (!next || next === playing) return; next.reset().fadeIn(.2).play(); playing?.fadeOut(.2); playing = next; };
  // How far back the camera can sit before it would be inside a wall or a piece of furniture.
  const clear = (hx, hz, dx, dz, want) => { let ok = CAM_MIN; for (let d = CAM_MIN; d <= want + .001; d += .2) { const x = hx + dx * d, z = hz + dz * d, r = .22; let hit = false;
      for (const b of world.colliders) if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) { hit = true; break; } if (hit) break; ok = d; } return ok; };

  return {
    get third() { return ready && third; }, get ready() { return ready; }, body,
    update(dt, active, quiet) {
      const on = ready && third && !isDriving() && !isFramed();
      body.visible = on;
      statue ??= scene.getObjectByName('model:kt')?.parent ?? null; if (statue) statue.visible = !on;   // one KT at a time: the studio's stands in only when you are not her
      if (!on) return;
      const speed = Math.hypot(player.vel.x, player.vel.z), moving = speed > .35;
      if (moving) { const want = Math.atan2(player.vel.x, player.vel.z); let d = want - facing; d = Math.atan2(Math.sin(d), Math.cos(d)); facing += d * (1 - Math.exp(-10 * dt)); }
      moveAmt += ((moving ? Math.min(1, speed / 3) : 0) - moveAmt) * (1 - Math.exp(-14 * dt)); phase = player.stride * (Math.PI / .75);   // one footfall every .75 m: her body follows the ground, not the clock
      lean += (Math.max(-1, Math.min(1, (player.accel || 0) / 18)) - lean) * (1 - Math.exp(-12 * dt));
      const stepNo = Math.floor(phase / Math.PI); if (moving && stepNo !== lastStep) onStep(speed); lastStep = stepNo;
      body.position.set(player.pos.x, 0, player.pos.z); body.rotation.y = facing;
      if (mixer) { play(speed > 5 ? 'run' : moving ? 'walk' : 'idle'); mixer.update(dt); inner.position.y = 0; inner.rotation.set(0, 0, 0); }
      else if (quiet) { inner.position.y = 0; inner.rotation.set(0, 0, 0); }
      else { const run = Math.min(1.6, speed / 3), land = Math.abs(Math.sin(phase));
        inner.position.y = (land * .06 + Math.sin(phase * .25) * .006) * moveAmt * Math.min(1.4, run);       // bounce on each footfall
        inner.rotation.x = (.09 * run + .12 * lean) * moveAmt + (moving ? 0 : .12 * lean);                     // lean into the start, rock back on the stop
        inner.rotation.z = Math.sin(phase) * .07 * moveAmt; inner.rotation.y = Math.sin(phase) * .09 * moveAmt; // hip roll and shoulder twist, alternating with each step
        inner.scale.set(1 + (1 - land) * .012 * moveAmt, 1 - (1 - land) * .02 * moveAmt, 1 + (1 - land) * .012 * moveAmt); }   // a little squash as the foot lands
      // Camera: orbit her head with the same yaw and pitch the first-person view uses.
      const tall = innerHeight > innerWidth * 1.15, pitch = Math.max(-.55, Math.min(1.1, -player.pitch + (tall ? .3 : .12))), cp = Math.cos(pitch), bx = Math.sin(player.yaw), bz = Math.cos(player.yaw);
      const free = clear(player.pos.x, player.pos.z, bx, bz, CAM_DIST * cp); camDist += (Math.min(CAM_DIST, free / Math.max(.25, cp)) - camDist) * (1 - Math.exp(-(free < camDist * cp ? 30 : 5) * dt));
      const side = mobile ? 0 : .35 * Math.min(1, camDist / CAM_DIST);
      const y = Math.max(.35, Math.min(2.75, HEAD + Math.sin(pitch) * camDist));
      camera.position.set(player.pos.x + bx * cp * camDist + bz * side, y, player.pos.z + bz * cp * camDist - bx * side);
      camera.lookAt(player.pos.x + bz * side * .6 - bx * 1.2, HEAD - Math.sin(pitch) * .6 - (tall ? .25 : 0), player.pos.z - bx * side * .6 - bz * 1.2);   // on a tall phone screen, look down a little so the frame is her and the floor, not the ceiling
    },
  };
}
