// dream-avatar.js — play as KT. When the kt model slot is filled, her model walks where the player walks and the
// camera follows from behind her shoulder. V (or the View button) switches between this and the first-person view.
import * as T from 'three';
import { bindRightHand } from './dream-reach.js';
import { loadSlot } from '@mall/dream-glb';

const FOOT_PACE = { walk: 1.43, run: 3.1 };
const HEIGHT = 1.66, CAM_DIST = 3.1, CAM_MIN = .7, HEAD = 1.5;
export function mountAvatar({ scene, world, player, camera, mobile, isDriving = () => false, isFramed = () => false }) {
  const body = new T.Group(); body.visible = false; scene.add(body);
  const inner = new T.Group(); body.add(inner);
  let ready = false, third = true, facing = 0, phase = 0, moveAmt = 0, mixer = null, clips = {}, playing = null, camDist = CAM_DIST, statue = null;
  const previous = new T.Vector3(), aim = new T.Vector3();
  let sampled = false, reach = 0, hand = null, shoulder = null, elbow = null;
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
    hand = bindRightHand(m.scene);
    shoulder = m.scene.getObjectByName('ShoulderR'); elbow = m.scene.getObjectByName('ElbowR');
    if (m.animations.length) { mixer = new T.AnimationMixer(m.scene); for (const a of m.animations) { const n = a.name.toLowerCase(); for (const key of ['idle', 'walk', 'run']) if (n.includes(key) && !clips[key]) clips[key] = mixer.clipAction(a); } clips.idle ??= mixer.clipAction(m.animations[0]); }
    facing = player.yaw + Math.PI; ready = true; button.hidden = false;
  });
  const play = key => { const next = clips[key] ?? clips.walk ?? clips.idle; if (!next || next === playing) return; next.reset().fadeIn(.2).play(); playing?.fadeOut(.2); playing = next; };
  // How far back the camera can sit before it would be inside a wall or a piece of furniture.
  const clear = (hx, hz, dx, dz, want) => { let ok = CAM_MIN; for (let d = CAM_MIN; d <= want + .001; d += .2) { const x = hx + dx * d, z = hz + dz * d, r = .22; let hit = false;
      for (const b of world.colliders) if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) { hit = true; break; } if (hit) break; ok = d; } return ok; };

  return {
    get third() { return ready && third; }, get ready() { return ready; }, body,
    get pace() { return ready && third && !isDriving() && !isFramed() ? FOOT_PACE : undefined; },
    setReach(point, weight) { if (point) aim.copy(point); reach = weight; },
    update(dt, active, quiet) {
      const on = ready && third && !isDriving() && !isFramed();
      body.visible = on;
      statue ??= scene.getObjectByName('model:kt')?.parent ?? null; if (statue) statue.visible = !on;   // one KT at a time: the studio's stands in only when you are not her
      const dx = player.pos.x-previous.x, dz = player.pos.z-previous.z;
      const displacement = Math.hypot(dx,dz);
      const distance = active && sampled && displacement < .65 ? displacement : 0;
      previous.copy(player.pos); sampled = on && active;
      if (!on) return;
      const speed = dt > 0 ? distance/dt : 0, moving = speed > .06;
      if (moving || reach > 0) {
        // Angle the right shoulder slightly toward the handle.
        const want = reach > 0 ? Math.atan2(aim.x-player.pos.x,aim.z-player.pos.z)+1.18 : Math.atan2(dx,dz);
        const delta = want-facing;
        facing += Math.atan2(Math.sin(delta),Math.cos(delta)) * (1-Math.exp(-(reach > 0 ? 18 : 12)*dt));
      }
      moveAmt += ((moving ? Math.min(1,speed/3) : 0)-moveAmt)*(1-Math.exp(-8*dt));
      phase += distance*5;
      body.position.set(player.pos.x, 0, player.pos.z); body.rotation.y = facing;
      if (mixer) {
        // Restore the arm before the mixer samples it; reach is a per-frame overlay.
        if (hand) { shoulder.quaternion.identity(); elbow.quaternion.identity(); }
        const gait = speed > 1.9 && clips.run ? 'run' : 'walk';
        play(moving ? gait : 'idle');
        if (moving && playing === clips[gait]) {
          const stride = gait === 'run' ? 1.42 : .99;
          playing.timeScale = speed * playing.getClip().duration / stride;
        } else if (playing) playing.timeScale = 1;
        mixer.update(active ? dt : 0);
        if (hand && reach > 0) hand(aim,reach);
      }
      else if (quiet) { inner.position.y = 0; inner.rotation.set(0, 0, 0); }
      else { inner.position.y = Math.abs(Math.sin(phase)) * .035 * moveAmt + Math.sin(phase * .25) * .006; inner.rotation.x = .09 * moveAmt * Math.min(1.6, speed / 3); inner.rotation.z = Math.sin(phase) * .035 * moveAmt; }
      // Camera: orbit her head with the same yaw and pitch the first-person view uses.
      const pitch = Math.max(-.55, Math.min(1.1, -player.pitch + .12)), cp = Math.cos(pitch), bx = Math.sin(player.yaw), bz = Math.cos(player.yaw);
      const free = clear(player.pos.x, player.pos.z, bx, bz, CAM_DIST * cp); camDist += (Math.min(CAM_DIST, free / Math.max(.25, cp)) - camDist) * (1 - Math.exp(-(free < camDist * cp ? 30 : 5) * dt));
      const side = mobile ? 0 : .35 * Math.min(1, camDist / CAM_DIST);
      const y = Math.max(.35, Math.min(2.75, HEAD + Math.sin(pitch) * camDist));
      camera.position.set(player.pos.x + bx * cp * camDist + bz * side, y, player.pos.z + bz * cp * camDist - bx * side);
      camera.lookAt(player.pos.x + bz * side * .6 - bx * 1.2, HEAD - Math.sin(pitch) * .6, player.pos.z - bx * side * .6 - bz * 1.2);
    },
  };
}
