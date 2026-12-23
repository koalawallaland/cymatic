// dream-avatar.js — play as KT. When the kt model slot is filled, her model walks where the player walks and the
// camera follows from behind her shoulder. V (or the View button) switches between this and the first-person view.
import * as T from 'three';
import { bindRightHand } from './dream-reach.js';
import { loadSlot } from '@mall/dream-glb';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

// Her pace in metres a second. Quicker than a stroll since 22 Dec (Zenless Zone Zero's pace, KT); the clips speed up
// with her, and their stride lengthens as she goes faster so her feet still meet the floor.
const FOOT_PACE = { walk: 1.9, run: 5.4 };
const GHOSTS = 3, GHOST_LIFE = .34;   // afterimages a dash leaves behind
const HEIGHT = 1.66, CAM_DIST = 3.1, CAM_MIN = .7, HEAD = 1.5, SIT_HIP = .86;   // SIT_HIP: how high her hip joints are when she stands
export function mountAvatar({ scene, world, player, camera, mobile, isDriving = () => false, isFramed = () => false, onStep = () => {} }) {
  const body = new T.Group(); body.visible = false; scene.add(body);
  const inner = new T.Group(); body.add(inner);
  let ready = false, third = true, facing = 0, phase = 0, moveAmt = 0, lean = 0, lastStep = 0, mixer = null, clips = {}, playing = null, camDist = CAM_DIST, shoulderX = 0, statue = null;
  const previous = new T.Vector3(), aim = new T.Vector3();
  let reachTurn = true;
  let sampled = false, reach = 0, hand = null, grip = null, shoulder = null, elbow = null, legs = null, pelvis = null, sitAmt = 0, air = 0;
  let headBone = null, braceAmt = 0, lookAmt = 0;
  const actor = { show: false, face: null, brace: 0, look: null };   // a cutscene's hold on her: shown even in first person, which way she faces, a flinch, where she looks
  const lookQ = new T.Quaternion(), headW = new T.Vector3(), upY = new T.Vector3(0, 1, 0);
  let chest = null, arms = null, dashAmt = 0, backAmt = 0, sprintAmt = 0, landAmt = 0, ghostAt = 0, bones = [];
  const follow = new T.Vector3(), ghosts = [];
  addEventListener('mallworld:land', () => { landAmt = 1; });
  // An afterimage: a copy of her in flat pink light, posed as she is at that instant, fading where she was.
  // How much an afterimage may show: almost none when it sits between the camera and KT (seen from behind, it would cover her).
  const sightV = new T.Vector3(), sightW = new T.Vector3();
  const inSight = p => { sightV.subVectors(body.position, camera.position); sightW.subVectors(p, camera.position); const t = sightW.dot(sightV) / Math.max(1e-6, sightV.lengthSq());
    if (t >= 1 || t <= 0) return 1; return Math.min(1, .12 + sightW.addScaledVector(sightV, -t).length() / .8); };
  const leaveGhost = () => {
    const g = ghosts.find(x => x.life <= 0) ?? ghosts.reduce((a, b) => (a && a.life < b.life ? a : b), null); if (!g) return;
    g.root.position.copy(body.position); g.root.rotation.copy(body.rotation); g.inner.position.copy(inner.position); g.inner.rotation.copy(inner.rotation);
    for (let i = 0; i < bones.length; i++) { g.bones[i].quaternion.copy(bones[i].quaternion); g.bones[i].position.copy(bones[i].position); }
    g.life = GHOST_LIFE; g.root.visible = true;
  };
  try { third = localStorage.getItem('mw-view') !== 'first'; } catch {}
  const button = document.createElement('button'); button.id = 'view-mode'; button.hidden = true; button.setAttribute('aria-label', 'Switch between playing as KT and first person');
  const label = () => { button.textContent = third ? 'View · KT' : 'View · eyes'; };
  const toggle = () => { third = !third; label(); try { localStorage.setItem('mw-view', third ? 'third' : 'first'); } catch {} };
  button.onclick = toggle; label(); document.getElementById('characters')?.after(button);
  if (mobile) button.style.cssText = 'position:fixed;right:96px;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 190px);z-index:4';   // left of DASH, which sits above Jump   // off the crowded top bar on phones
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
    chest = bone('Chest'); headBone = bone('Head'); arms = [['ShoulderL', 'ElbowL', 1], ['ShoulderR', 'ElbowR', -1]].map(([a, b, side]) => ({ up: bone(a), low: bone(b), side })).filter(a => a.up && a.low);
    m.scene.traverse(o => { if (o.isBone) bones.push(o); });
    for (let i = 0; i < GHOSTS; i++) {
      const root = new T.Group(), gin = new T.Group(), copy = cloneRig(m.scene), gb = [];
      const mat = new T.MeshBasicMaterial({ color: i % 2 ? 0x7ef9ff : 0xff4fd8, transparent: true, opacity: 0, depthWrite: true, fog: false });   // normal blending, writing depth: one flat silhouette, not every layer of hair and cloth adding up
      copy.traverse(o => { if (o.isBone) gb.push(o); if (o.isMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
      gin.add(copy); root.add(gin); root.visible = false; scene.add(root); ghosts.push({ root, inner: gin, bones: gb, mat, life: 0 });
    }
    facing = player.yaw + Math.PI; ready = true; button.hidden = false;
  });
  const play = key => { const next = clips[key] ?? clips.walk ?? clips.idle; if (!next || next === playing) return; next.reset().fadeIn(.2).play(); playing?.fadeOut(.2); playing = next; };
  // How far back the camera can sit before it would be inside a wall or a piece of furniture.
  const clear = (hx, hz, dx, dz, want, from = CAM_MIN) => { let ok = from; for (let d = from; d <= want + .001; d += .2) { const x = hx + dx * d, z = hz + dz * d, r = .22; let hit = false;
      for (const b of world.colliders) { if (hx > b.minX && hx < b.maxX && hz > b.minZ && hz < b.maxZ) continue;   // sitting on it: the thing under you does not block the view
        if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) { hit = true; break; } } if (hit) break; ok = d; } return ok; };

  return {
    get third() { return ready && third; }, get ready() { return ready; }, body, actor, get ghosts() { return ghosts; },   // ghosts: for tests
    room: (x, z, dx, dz, want) => clear(x, z, dx, dz, want, .3),   // how far a camera can sit from (x, z) along (dx, dz) before a wall
    get pace() { return ready && third && !isDriving() && !isFramed() ? FOOT_PACE : undefined; },
    setReach(point, weight, turn = true) { if (point) aim.copy(point); reach = weight; reachTurn = turn; },
    gripWorld(out) { return grip && body.visible ? grip.getWorldPosition(out) : null; },
    update(dt, active, quiet) {
      const on = ready && (third || actor.show) && !isDriving() && !isFramed();
      body.visible = on;
      document.body.classList.toggle('third-person', on); // no first-person aiming dot over KT’s shoulder
      statue ??= scene.getObjectByName('model:kt')?.parent ?? null; if (statue) statue.visible = !on;   // one KT at a time: the studio's stands in only when you are not her
      const dx = player.pos.x-previous.x, dz = player.pos.z-previous.z;
      const displacement = Math.hypot(dx,dz);
      const distance = active && sampled && displacement < .65 ? displacement : 0;
      previous.copy(player.pos); sampled = on && active;
      if (!on) { for (const g of ghosts) if (g.life > 0) { g.life = 0; g.root.visible = false; } return; }
      const seat = player.seat, speed = dt > 0 && !seat ? distance/dt : 0, moving = speed > .06;
      const dashing = !!player.dashing && !seat;
      sitAmt += ((seat ? 1 : 0) - sitAmt) * (1 - Math.exp(-9 * dt)); air += ((player.airborne ? 1 : 0) - air) * (1 - Math.exp(-16 * dt));
      if (seat && seat.yaw !== undefined) { const d = seat.yaw + Math.PI - facing; facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-10 * dt)); }   // sit facing the way the seat faces
      if (actor.face !== null) { const d = actor.face - facing; facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-6 * dt)); }   // a cutscene turns her
      else if (moving || (reach > 0 && reachTurn)) {
        // Angle the right shoulder slightly toward the handle. A dash turns her almost at once; a hop back keeps her facing ahead.
        const want = reach > 0 && reachTurn ? Math.atan2(aim.x-player.pos.x,aim.z-player.pos.z)+1.18 : dashing && player.dashBack ? facing : dashing ? Math.atan2(player.dashDir.x, player.dashDir.y) : Math.atan2(dx,dz);
        const delta = want-facing;
        facing += Math.atan2(Math.sin(delta),Math.cos(delta)) * (1-Math.exp(-(reach > 0 ? 18 : dashing ? 40 : speed > 3 ? 16 : 12)*dt));
      }
      // How much of each hand-keyed pose to lay over the clips: quick in, softer out.
      const ease = (v, want, up, down) => v + (want - v) * (1 - Math.exp(-(want > v ? up : down) * dt));
      dashAmt = ease(dashAmt, dashing && !player.dashBack ? 1 : 0, 30, 9); backAmt = ease(backAmt, dashing && player.dashBack ? 1 : 0, 30, 9);
      sprintAmt = ease(sprintAmt, player.sprinting ? 1 : 0, 8, 6); landAmt *= Math.exp(-7 * dt);
      braceAmt = ease(braceAmt, actor.brace, 14, 3); lookAmt = ease(lookAmt, actor.look ? 1 : 0, 5, 4);
      ghostAt -= dt; if (dashing && ghostAt <= 0 && active && !player.calmFx) { leaveGhost(); ghostAt = .06; }   // none in quiet mode or reduced motion
      for (const g of ghosts) if (g.life > 0) { g.life -= active ? dt : 0; const k = Math.max(0, g.life / GHOST_LIFE); g.mat.opacity = (player.dashBack ? .34 : .24) * k * k * Math.min(1, g.root.position.distanceTo(body.position) / 1.2) * inSight(g.root.position); if (g.life <= 0) g.root.visible = false; }   // faint enough that the solid KT always reads on top
      moveAmt += ((moving ? Math.min(1, speed / 3) : 0) - moveAmt) * (1 - Math.exp(-14 * dt)); phase = player.stride * (Math.PI / .75);   // one footfall every .75 m: her body follows the ground, not the clock
      lean += (Math.max(-1, Math.min(1, (player.accel || 0) / 18)) - lean) * (1 - Math.exp(-12 * dt));
      const stepNo = Math.floor(phase / Math.PI); if (moving && stepNo !== lastStep) onStep(speed); lastStep = stepNo;
      // Seated: her hips come down to the seat. In the air: she leaves the floor with you.
      body.position.set(player.pos.x, (player.lift || 0) - sitAmt * Math.max(0, SIT_HIP - (seat?.height ?? player.lastSeatHeight ?? .5)), player.pos.z); body.rotation.y = facing;
      if (mixer) {
        // Restore the arm before the mixer samples it; reach is a per-frame overlay.
        if (hand) { shoulder.quaternion.identity(); elbow.quaternion.identity(); }
        if (legs) for (const l of legs) { l.hip.quaternion.copy(l.hip0); l.knee.quaternion.copy(l.knee0); }   // same for the legs: a clip with no leg track must not let the sit pose pile up frame after frame
        const gait = speed > 2.4 && clips.run ? 'run' : 'walk';
        play(moving && !player.airborne ? gait : 'idle');
        if (moving && playing === clips[gait]) {
          const stride = gait === 'run' ? 1.42 * Math.pow(Math.max(1, speed / 3.1), .75) : .99 * Math.pow(Math.max(1, speed / 1.43), .5);   // longer strides, not just quicker feet
          playing.timeScale = speed * playing.getClip().duration / stride;
        } else if (playing) playing.timeScale = 1;
        mixer.update(active ? dt : 0);
        if (hand && reach > 0) hand(aim,reach);
        // Poses laid over the clip: thighs forward and shins down for sitting, a small tuck in the air.
        if (legs && (sitAmt > .001 || air > .001)) for (const l of legs) { l.hip.rotateX(-(1.5 * sitAmt + .5 * air)); l.knee.rotateX(1.5 * sitAmt + .9 * air); }
        // Hand-keyed moves (22 Dec), laid over the clips. Dash: low and forward, lead leg reaching, arms swept back.
        // Hop back: weight back, knees soft, arms forward for balance. Landing: a quick knee bend.
        const d = dashAmt, bk = backAmt + .7 * braceAmt, ld = landAmt * (1 - sitAmt) + .5 * braceAmt;   // a flinch borrows the hop back's weight and the landing's knees
        if (legs && (d > .001 || bk > .001 || ld > .001)) {
          legs[0].hip.rotateX(-.42 * d - .3 * bk - .35 * ld); legs[0].knee.rotateX(.22 * d + .45 * bk + .7 * ld);
          legs[1].hip.rotateX(.3 * d - .15 * bk - .35 * ld); legs[1].knee.rotateX(.5 * d + .45 * bk + .7 * ld);
        }
        if (arms) for (const a of arms) if (d > .001 || bk > .001) { a.up.rotateX(.5 * d - .45 * bk - .3 * braceAmt); a.low.rotateX(-.35 * d - .3 * bk - .55 * braceAmt); }
        if (headBone && lookAmt > .001 && actor.look) {   // turn her head toward a point: at most about 65° side to side and 30° up or down
          body.updateMatrixWorld(true); headBone.getWorldPosition(headW);
          const lx = actor.look.x - headW.x, ly = actor.look.y - headW.y, lz = actor.look.z - headW.z;
          let yaw = Math.atan2(lx, lz) - facing; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
          const pitch = Math.max(-.5, Math.min(.5, Math.atan2(ly, Math.hypot(lx, lz)))), turn = Math.max(-1.15, Math.min(1.15, yaw)) * lookAmt;
          const world = headBone.getWorldQuaternion(lookQ), parent = headBone.parent.getWorldQuaternion(new T.Quaternion());
          const right = headW.set(Math.cos(facing), 0, -Math.sin(facing));   // her right, on the floor
          world.premultiply(new T.Quaternion().setFromAxisAngle(right, -pitch * lookAmt)).premultiply(new T.Quaternion().setFromAxisAngle(upY, turn));
          headBone.quaternion.copy(parent.invert().multiply(world));
        }
        if (chest && (d > .001 || bk > .001 || sprintAmt > .001)) chest.rotateX(.14 * d + .08 * sprintAmt - .1 * bk);
        inner.rotation.x = .15 * d + .07 * sprintAmt - .1 * bk + .06 * Math.max(-1, Math.min(1, lean)) * (1 - d);   // the whole body leans into a dash and a sprint, back on a hop or a stop
        inner.rotation.z = 0; inner.rotation.y = 0;
        inner.position.y = -.06 * d - .05 * bk - .07 * ld;
      }
      else if (quiet) { inner.position.y = 0; inner.rotation.set(0, 0, 0); }
      else { const run = Math.min(1.6, speed / 3), land = Math.abs(Math.sin(phase));
        inner.position.y = (land * .06 + Math.sin(phase * .25) * .006) * moveAmt * Math.min(1.4, run);       // bounce on each footfall
        inner.rotation.x = (.09 * run + .12 * lean) * moveAmt + (moving ? 0 : .12 * lean);                     // lean into the start, rock back on the stop
        inner.rotation.z = Math.sin(phase) * .07 * moveAmt; inner.rotation.y = Math.sin(phase) * .09 * moveAmt; // hip roll and shoulder twist, alternating with each step
        inner.scale.set(1 + (1 - land) * .012 * moveAmt, 1 - (1 - land) * .02 * moveAmt, 1 + (1 - land) * .012 * moveAmt); }   // a little squash as the foot lands
      // The camera follows a point that trails her a little on a dash, then catches up (a jump cut on travel).
      if (follow.distanceToSquared(player.pos) > 9) follow.copy(player.pos); else follow.lerp(player.pos, 1 - Math.exp(-(dashing ? 7 : 22) * dt));
      const fx = follow.x, fz = follow.z;
      // Camera: orbit her head with the same yaw and pitch the first-person view uses.
      const tall = innerHeight > innerWidth * 1.15, pitch = Math.max(-.55, Math.min(1.1, -player.pitch + (tall ? .3 : .12))), cp = Math.cos(pitch), bx = Math.sin(player.yaw), bz = Math.cos(player.yaw);
      const free = clear(fx, fz, bx, bz, CAM_DIST * cp); camDist += (Math.min(CAM_DIST, free / Math.max(.25, cp)) - camDist) * (1 - Math.exp(-(free < camDist * cp ? 30 : 5) * dt));
      // With a wall close behind her the camera would look into her hair, so it slides out past her right shoulder, as far as the room allows.
      const close = Math.max(0, Math.min(1, (2.1 - camDist) / 1)), wantSide = (mobile ? 0 : .35 * Math.min(1, camDist / CAM_DIST)) * (1 - close) + .5 * close;
      const roomy = close > 0 ? Math.max(0, clear(fx + bx * cp * camDist, fz + bz * cp * camDist, bz, -bx, wantSide, .1)) : wantSide;
      shoulderX += (Math.min(wantSide, roomy) - shoulderX) * (1 - Math.exp(-8 * dt)); const side = shoulderX;
      const head = HEAD + (player.lift || 0) * .6 - sitAmt * .42;                                                 // the camera follows her head down into a chair, and part of the way up on a jump
      const y = Math.max(.35, Math.min(2.75, head + Math.sin(pitch) * camDist));
      camera.position.set(fx + bx * cp * camDist + bz * side, y, fz + bz * cp * camDist - bx * side);
      camera.lookAt(fx + bz * side * .6 - bx * 1.2, head - Math.sin(pitch) * .6 - (tall ? .25 : 0), fz - bx * side * .6 - bz * 1.2);   // on a tall phone screen, look down a little so the frame is her and the floor, not the ceiling
    },
  };
}
