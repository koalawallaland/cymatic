// dream-avatar.js — play as KT. When the kt model slot is filled, her model walks where the player walks and the
// camera follows from behind her shoulder. V (or the View button) switches between this and the first-person view.
import * as T from 'three';
import { bindRightHand } from './dream-reach.js';
import { loadSlot } from '@mall/dream-glb';
import { dressKT, STORY_FACES } from './kt-look.js?v=night4';
import { mountRig, withoutChains } from './kt-springs.js?v=2';
import { clone as cloneRig } from 'three/addons/utils/SkeletonUtils.js';

// Her pace in metres a second, and how much weight she carries (23 Dec, KT: weighty and cinematic). Her walk, run and
// standing come from motion capture (CMU Graphics Lab, mocap.cs.cmu.edu; see tools/mocap), so the pace fits the stride.
const FOOT_PACE = { walk: 1.5, run: 4.3, accel: 6.5, decel: 10 };
const STRIDE = { walk: 1.38, run: 2.65, runAt: 4.3, walkAt: 1.5 };   // metres of ground her planted foot covers in one left-to-left stride, and the pace that suits it (measured on the clips, 24 Dec)
const FIDGET_AFTER = 9;   // seconds standing still before she shifts and looks about
const GHOSTS = 3, GHOST_LIFE = .34;   // afterimages a dash leaves behind
const LAP = [.36, .42];   // hands in her lap on a soft seat: upper arms forward, elbows bent
const HEIGHT = 1.66, CAM_DIST = 3.1, CAM_MIN = .7, HEAD = 1.5, SIT_HIP = .86;   // SIT_HIP: how high her hip joints are when she stands
export function mountAvatar({ scene, world, player, camera, mobile, isDriving = () => false, isFramed = () => false, onStep = () => {} }) {
  const body = new T.Group(); body.visible = false; scene.add(body);
  const inner = new T.Group(); body.add(inner);
  // The shadow she stands on: two soft pools, one under each foot's half of her, so she has weight on pale floors.
  const shade = document.createElement('canvas'); shade.width = shade.height = 64; { const g = shade.getContext('2d'), grad = g.createRadialGradient(32, 32, 2, 32, 32, 31); grad.addColorStop(0, 'rgba(20,8,30,.8)'); grad.addColorStop(.5, 'rgba(20,8,30,.42)'); grad.addColorStop(1, 'rgba(24,12,34,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 64); }
  const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(shade), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false })); shadow.rotation.x = -Math.PI / 2; shadow.renderOrder = 1; body.add(shadow);
  let ready = false, third = true, facing = 0, phase = 0, moveAmt = 0, lean = 0, lastStep = 0, mixer = null, clips = {}, camDist = CAM_DIST, shoulderX = 0, statue = null;
  const previous = new T.Vector3(), aim = new T.Vector3();
  let reachTurn = true;
  let sampled = false, reach = 0, hand = null, grip = null, shoulder = null, elbow = null, legs = null, pelvis = null, sitAmt = 0, soft = 0, air = 0;
  let rig = null;   // her springs, shoulders and hands (kt-springs.js)
  let face = null, feel = 'calm', gazeX = 0, gazeY = 0; const nowFeels = { browL: 0, browR: 0, jaw: 0, pucker: 0 };
  let headBone = null, braceAmt = 0, lookAmt = 0;
  const actor = { show: false, face: null, brace: 0, look: null, mood: null };   // a cutscene's hold on her: shown even in first person, which way she faces, a flinch, where she looks
  let neckBone = null; const headW = new T.Vector3(), upY = new T.Vector3(0, 1, 0);
  let chest = null, arms = null, gait = 0, gaitPhase = 0, still = 0, runAmt = 0, fidgetAmt = 0, stepPhase = 0, lastGait = 0, bank = 0, lastFacing = 0, posed = [], dashAmt = 0, backAmt = 0, sprintAmt = 0, landAmt = 0, ghostAt = 0, bones = [];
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
    rig = mountRig(m.scene, { phone: mobile, calm: () => !!player.calmFx }); if (rig) m.animations = m.animations.map(a => withoutChains(a.clone(), rig));   // copies: other places play the same file
    if (m.animations.length) { mixer = new T.AnimationMixer(m.scene); for (const a of m.animations) { const n = a.name.toLowerCase(); for (const key of ['idle', 'walk', 'run', 'fidget']) if (n.includes(key) && !clips[key]) clips[key] = mixer.clipAction(a); } clips.idle ??= mixer.clipAction(m.animations[0]); }
    chest = bone('Chest'); headBone = bone('Head'); neckBone = bone('Neck'); arms = [['ShoulderL', 'ElbowL', 1], ['ShoulderR', 'ElbowR', -1]].map(([a, b, side]) => ({ up: bone(a), low: bone(b), side })).filter(a => a.up && a.low);
    m.scene.traverse(o => { if (o.isBone) bones.push(o); });
    face = dressKT(m.scene, { patch: true });   // the KT from Talk to KT: same shading, same face
    posed = bones.map(b => ({ b, q: b.quaternion.clone(), p: b.position.clone() }));   // the last clean pose from the clips, before anything is laid over it
    for (const key of ['idle', 'walk', 'run', 'fidget']) if (clips[key]) { clips[key].play(); clips[key].setEffectiveWeight(key === 'idle' ? 1 : 0); if (key === 'walk' || key === 'run') clips[key].timeScale = 0; }
    for (let i = 0; i < GHOSTS; i++) {
      const root = new T.Group(), gin = new T.Group(), copy = cloneRig(m.scene), gb = [];
      const mat = new T.MeshBasicMaterial({ color: i % 2 ? 0x7ef9ff : 0xff4fd8, transparent: true, opacity: 0, depthWrite: true, fog: false });   // normal blending, writing depth: one flat silhouette, not every layer of hair and cloth adding up
      copy.traverse(o => { if (o.isBone) gb.push(o); if (o.isMesh && o.material?.name === 'M_KT_FaceParts') { o.visible = false; return; } if (o.isMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
      gin.add(copy); root.add(gin); root.visible = false; scene.add(root); ghosts.push({ root, inner: gin, bones: gb, mat, life: 0 });
    }
    facing = player.yaw + Math.PI; ready = true; button.hidden = false;
  });
  // Every clip runs at once and only its share changes, so standing melts into walking into running with no hand-over pop.
  // Walk and run share one stride, starting on the left heel, and it advances with the ground she covers: no sliding feet.
  const gaits = (dt, speed, moving) => {
    const ease = (v, want, k) => v + (want - v) * (1 - Math.exp(-k * dt));
    gait = ease(gait, moving && !player.airborne ? 1 : 0, moving ? 11 : 8); still = moving || player.seat || actor.show || actor.brace > 0 || reach > 0 ? 0 : still + dt;
    const run = clips.run ? T.MathUtils.smoothstep(speed, 2, 3.4) : 0; runAmt = ease(runAmt, run, 9);
    const w = STRIDE.walk * Math.pow(Math.max(.55, speed / STRIDE.walkAt), .2), r = STRIDE.run * Math.pow(Math.max(.8, speed / STRIDE.runAt), .3);   // longer strides as she speeds up, not only quicker feet
    gaitPhase = (gaitPhase + speed * dt / (w + (r - w) * runAmt)) % 1;
    const f = clips.fidget, fl = f?.getClip().duration, fAt = still - FIDGET_AFTER, fid = !f || fAt < 0 ? 0 : T.MathUtils.smoothstep(fAt, 0, 1.2) * (1 - T.MathUtils.smoothstep(fAt, fl - 1.4, fl - .1));
    if (f && fAt < 0) f.time = 0; if (f && fAt > fl) still = 0;
    fidgetAmt = ease(fidgetAmt, fid, fid ? 12 : 7);
    clips.walk?.setEffectiveWeight(gait * (1 - runAmt)); clips.run?.setEffectiveWeight(gait * runAmt); clips.idle?.setEffectiveWeight((1 - gait) * (1 - fidgetAmt)); f?.setEffectiveWeight((1 - gait) * fidgetAmt);
    for (const c of [clips.walk, clips.run]) if (c) c.time = gaitPhase * c.getClip().duration;
  };
  // How far back the camera can sit before it would be inside a wall or a piece of furniture.
  const clear = (hx, hz, dx, dz, want, from = CAM_MIN) => { let ok = from; for (let d = from; d <= want + .001; d += .2) { const x = hx + dx * d, z = hz + dz * d, r = .22; let hit = false;
      for (const b of world.colliders) { if (hx > b.minX && hx < b.maxX && hz > b.minZ && hz < b.maxZ) continue;   // sitting on it: the thing under you does not block the view
        if (x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r) { hit = true; break; } } if (hit) break; ok = d; } return ok; };

  return {
    get third() { return ready && third; }, get ready() { return ready; }, get face() { return face; }, get feel() { return feel; }, body, actor, get ghosts() { return ghosts; },   // ghosts: for tests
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
      if (seat) soft = seat.soft ? 1 : 0;   // a couch or a bed: she settles back into it
      if (seat && seat.yaw !== undefined) { const d = seat.yaw + Math.PI - facing; facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-10 * dt)); }   // sit facing the way the seat faces
      if (actor.face !== null) { const d = actor.face - facing; facing += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-6 * dt)); }   // a cutscene turns her
      else if (moving || (reach > 0 && reachTurn)) {
        // Angle the right shoulder slightly toward the handle. A dash turns her almost at once; a hop back keeps her facing ahead.
        const want = reach > 0 && reachTurn ? Math.atan2(aim.x-player.pos.x,aim.z-player.pos.z)+1.18 : dashing && player.dashBack ? facing : dashing ? Math.atan2(player.dashDir.x, player.dashDir.y) : Math.atan2(dx,dz);
        const delta = want-facing;
        facing += Math.atan2(Math.sin(delta),Math.cos(delta)) * (1-Math.exp(-(reach > 0 ? 18 : dashing ? 40 : speed > 3 ? 9 : 7.5)*dt));
      }
      // How much of each hand-keyed pose to lay over the clips: quick in, softer out.
      const ease = (v, want, up, down) => v + (want - v) * (1 - Math.exp(-(want > v ? up : down) * dt));
      dashAmt = ease(dashAmt, dashing && !player.dashBack ? 1 : 0, 30, 9); backAmt = ease(backAmt, dashing && player.dashBack ? 1 : 0, 30, 9);
      sprintAmt = ease(sprintAmt, player.sprinting ? 1 : 0, 8, 6); landAmt *= Math.exp(-7 * dt);
      braceAmt = ease(braceAmt, actor.brace, 14, 3); const lookAt = actor.look ?? (seat ? player.company : null); lookAmt = ease(lookAmt, lookAt ? 1 : 0, 5, 4);   // company: who is beside her
      ghostAt -= dt; if (dashing && ghostAt <= 0 && active && !player.calmFx) { leaveGhost(); ghostAt = .06; }   // none in quiet mode or reduced motion
      for (const g of ghosts) if (g.life > 0) { g.life -= active ? dt : 0; const k = Math.max(0, g.life / GHOST_LIFE); g.mat.opacity = (player.dashBack ? .34 : .24) * k * k * Math.min(1, g.root.position.distanceTo(body.position) / 1.2) * inSight(g.root.position); if (g.life <= 0) g.root.visible = false; }   // faint enough that the solid KT always reads on top
      moveAmt += ((moving ? Math.min(1, speed / 3) : 0) - moveAmt) * (1 - Math.exp(-14 * dt)); phase = mixer ? (stepPhase += Math.PI * 2 * ((gaitPhase - lastGait + 1) % 1)) : player.stride * (Math.PI / .75); lastGait = gaitPhase;   // a footfall for each half stride: the sound lands with her heel
      lean += (Math.max(-1, Math.min(1, (player.accel || 0) / 18)) - lean) * (1 - Math.exp(-12 * dt));
      const stepNo = Math.floor(phase / Math.PI); if (moving && stepNo !== lastStep) onStep(speed); lastStep = stepNo;
      // Seated: her hips come down to the seat. In the air: she leaves the floor with you.
      body.position.set(player.pos.x, (player.lift || 0) - sitAmt * Math.max(0, SIT_HIP - (seat?.height ?? player.lastSeatHeight ?? .5)), player.pos.z); body.rotation.y = facing;
      shadow.position.y = .015 - body.position.y; { const up = player.lift || 0, st = Math.abs(Math.cos(gaitPhase * Math.PI * 2)) * gait; shadow.scale.set(.74 + up * .3, .84 + .42 * st + up * .3, 1); shadow.material.opacity = 1 / (1 + up * 2.2); }   // longer as she strides, softer as she leaves the floor
      if (mixer) {
        // Put every bone back to the clips' own last pose first. The mixer only writes what changed, so without this a pose
        // laid over a still bone would be added to itself every frame (it is what twisted her left arm in the event).
        for (const o of posed) { o.b.quaternion.copy(o.q); o.b.position.copy(o.p); }
        gaits(active ? dt : 0, speed, moving);
        mixer.update(active ? dt : 0);
        for (const o of posed) { o.q.copy(o.b.quaternion); o.p.copy(o.b.position); }
        if (hand && reach > 0) hand(aim,reach);
        // Poses laid over the clip: thighs forward and shins down for sitting, a small tuck in the air.
        if (legs && (sitAmt > .001 || air > .001)) for (const l of legs) { const lounge = sitAmt * soft; l.hip.rotateX(-(1.5 * sitAmt - .34 * lounge + .5 * air)); l.knee.rotateX(1.5 * sitAmt - .42 * lounge + .9 * air); }
        if (arms && sitAmt * soft > .001) { const k = sitAmt * soft, breath = Math.sin(performance.now() / 1400) * .012; if (chest) chest.rotateX((-.05 + breath) * k); for (const a of arms) { a.up.rotateX(-LAP[0] * k); a.low.rotateX(-LAP[1] * k); } }   // back a little, hands in her lap
        // Hand-keyed moves (22 Dec), laid over the clips. Dash: low and forward, lead leg reaching, arms swept back.
        // Hop back: weight back, knees soft, arms forward for balance. Landing: a quick knee bend.
        const d = dashAmt, bk = backAmt + .7 * braceAmt, ld = landAmt * (1 - sitAmt) + .5 * braceAmt;   // a flinch borrows the hop back's weight and the landing's knees
        if (legs && (d > .001 || bk > .001 || ld > .001)) {
          legs[0].hip.rotateX(-.42 * d - .3 * bk - .35 * ld); legs[0].knee.rotateX(.22 * d + .45 * bk + .7 * ld);
          legs[1].hip.rotateX(.3 * d - .15 * bk - .35 * ld); legs[1].knee.rotateX(.5 * d + .45 * bk + .7 * ld);
        }
        if (arms) for (const a of arms) if (d > .001 || bk > .001) { a.up.rotateX(.5 * d - .45 * bk - .3 * braceAmt); a.low.rotateX(-.35 * d - .3 * bk - .55 * braceAmt); }
        if (headBone && lookAmt > .001 && lookAt) {   // turn her head toward a point: at most about 65° side to side and 30° up or down
          body.updateMatrixWorld(true); headBone.getWorldPosition(headW);
          const lx = lookAt.x - headW.x, ly = lookAt.y - headW.y, lz = lookAt.z - headW.z;
          let yaw = Math.atan2(lx, lz) - facing; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
          const pitch = Math.max(-.5, Math.min(.5, Math.atan2(ly, Math.hypot(lx, lz)))), turn = Math.max(-1.05, Math.min(1.05, yaw));
          // Aim an upright head, not the clip's own tilt plus a turn: a tilt in a close-up reads as posing (KT, 23 Dec).
          // The neck takes a third of the turn, so it bends instead of swivelling; her eyes finish it.
          const aimAt = k => new T.Quaternion().setFromEuler(new T.Euler(-pitch * k, facing + turn * k, 0, 'YXZ'));
          if (neckBone) { const p = neckBone.parent.getWorldQuaternion(new T.Quaternion()); neckBone.quaternion.slerp(p.invert().multiply(aimAt(.35)), lookAmt); neckBone.updateMatrixWorld(true); }
          const parent = headBone.parent.getWorldQuaternion(new T.Quaternion()); headBone.quaternion.slerp(parent.invert().multiply(aimAt(.8)), lookAmt);
          gazeX = Math.max(-1, Math.min(1, (yaw - turn * .8) * 1.4)); gazeY = pitch * .5;
        }
        if (face) {   // what her face is doing: the scene says, or the moment does
          feel = actor.mood ?? (actor.brace > .5 ? 'shock' : player.sprinting || dashing ? 'brave' : actor.brace > 0 ? 'wary' : 'calm'); const f = STORY_FACES[feel] ?? STORY_FACES.calm, k = 1 - Math.exp(-(feel === 'calm' ? 3 : 10) * dt);
          for (const n in nowFeels) nowFeels[n] += ((f[n] ?? 0) - nowFeels[n]) * k; if (lookAmt < .05) { gazeX *= 1 - k; gazeY *= 1 - k; } face.update({ ...nowFeels, gazeX, gazeY }, Math.max(dt, 1e-3));
        }
        if (chest && (d > .001 || bk > .001 || sprintAmt > .001)) chest.rotateX(.14 * d + .08 * sprintAmt - .1 * bk);
        inner.rotation.x = .15 * d + .1 * runAmt * gait * (1 - d) + .05 * sprintAmt - .1 * bk + .06 * Math.max(-1, Math.min(1, lean)) * (1 - d);   // the whole body leans into a dash and a sprint, back on a hop or a stop
        { const turn = dt > 0 ? Math.atan2(Math.sin(facing - lastFacing), Math.cos(facing - lastFacing)) / dt : 0; bank += (Math.max(-1, Math.min(1, turn * speed / 16)) - bank) * (1 - Math.exp(-6 * dt)); }
        inner.rotation.x -= .1 * sitAmt * soft; inner.rotation.z = -.13 * bank * (1 - d); inner.rotation.y = 0;   // she leans into a turn, more the faster she goes
        inner.position.y = -.06 * d - .05 * bk - .07 * ld; lastFacing = facing;
        if (pelvis && seat && soft * sitAmt > .001) {   // her hips stay on the seat: the idle's sway and the lean back would slide them into the cushions
          body.updateMatrixWorld(true); pelvis.getWorldPosition(headW); const k = sitAmt * soft;
          body.position.x += (seat.x - headW.x) * k; body.position.z += (seat.z - headW.z) * k; body.position.y += (seat.height - .05 - headW.y) * k;
        }
        if (rig) {   // last, on the finished pose. While she reaches, her shoulder stays put so her hand lands on the handle.
          rig.arms(1 - reach); rig.hands.set('R', reach > .02 ? 'hold' : 'fist', reach > .02 ? reach : .5 * runAmt * gait); rig.hands.set('L', 'fist', .5 * runAmt * gait); rig.update(active ? dt : 0);
        }
      }
      else if (quiet) { inner.position.y = 0; inner.rotation.set(0, 0, 0); }
      else { const run = Math.min(1.6, speed / 3), land = Math.abs(Math.sin(phase));
        inner.position.y = (land * .06 + Math.sin(phase * .25) * .006) * moveAmt * Math.min(1.4, run);       // bounce on each footfall
        inner.rotation.x = (.09 * run + .12 * lean) * moveAmt + (moving ? 0 : .12 * lean);                     // lean into the start, rock back on the stop
        inner.rotation.z = Math.sin(phase) * .07 * moveAmt; inner.rotation.y = Math.sin(phase) * .09 * moveAmt; // hip roll and shoulder twist, alternating with each step
        inner.scale.set(1 + (1 - land) * .012 * moveAmt, 1 - (1 - land) * .02 * moveAmt, 1 + (1 - land) * .012 * moveAmt); }   // a little squash as the foot lands
      // The camera follows a point that trails her a little on a dash, then catches up (a jump cut on travel).
      if (follow.distanceToSquared(player.pos) > 9) follow.copy(player.pos); else follow.lerp(player.pos, 1 - Math.exp(-(dashing ? 6 : 9) * dt));
      const fx = follow.x, fz = follow.z;
      // Camera: orbit her head with the same yaw and pitch the first-person view uses.
      const tall = innerHeight > innerWidth * 1.15, pitch = Math.max(-.55, Math.min(1.1, -player.pitch + (tall ? .3 : .12))), cp = Math.cos(pitch), bx = Math.sin(player.yaw), bz = Math.cos(player.yaw);
      const free = clear(fx, fz, bx, bz, CAM_DIST * cp); camDist += (Math.min(CAM_DIST, free / Math.max(.25, cp)) - camDist) * (1 - Math.exp(-(free < camDist * cp ? 30 : 5) * dt));
      // With a wall close behind her the camera would look into her hair, so it slides out past her right shoulder, as far as the room allows.
      const lift = tall ? Math.max(0, Math.min(1, (pitch + .55) / .85)) : 0;   // how much of the rise below to use: all of it looking level, none looking right up
      const close = Math.max(0, Math.min(1, (2.1 - camDist) / 1)), wantSide = (mobile ? 0 : .35 * Math.min(1, camDist / CAM_DIST)) * (1 - close) + (.5 - .38 * lift * lift) * close;
      // A tall phone screen is too narrow for that: she would fill it. There the camera rises over her head and looks down past her instead, and slides out as before when you look up.
      const over = close * lift;
      const roomy = close > 0 ? Math.max(0, clear(fx + bx * cp * camDist, fz + bz * cp * camDist, bz, -bx, tall ? .5 : wantSide, .1)) : wantSide;
      shoulderX += (Math.min(wantSide, roomy) - shoulderX) * (1 - Math.exp(-8 * dt)); const side = shoulderX;
      const head = HEAD + (player.lift || 0) * .6 - sitAmt * .42;                                                 // the camera follows her head down into a chair, and part of the way up on a jump
      const y = Math.max(.35, Math.min(2.75, head + Math.sin(pitch) * camDist + .85 * over));
      camera.position.set(fx + bx * cp * camDist + bz * side, y, fz + bz * cp * camDist - bx * side);
      const ahead = 1.2 + over; camera.lookAt(fx + bz * side * .6 - bx * ahead, head - Math.sin(pitch) * .6 - (tall ? .25 : 0) - .55 * over, fz - bx * side * .6 - bz * ahead);   // on a tall phone screen, look down a little so the frame is her and the floor, not the ceiling
      // A scene can ask for its own shot (breakfast on the sofa, seen from the front, not from behind the couch).
      if (player.view) { const v = player.view[tall ? 'tall' : 'wide'] ?? player.view; camera.position.set(...v.from); camera.lookAt(...v.at); }
    },
  };
}
