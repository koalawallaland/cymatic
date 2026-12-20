// Boba wanders in camera play (KT, 3 Dec 2026: "have him walk around instead of just standing there").
// Between games he picks a spot, turns, trots over at walking pace, then stops for a moment:
// looks at you, sits, or wags. Further up the screen is further away, so he gets a little smaller there.
// Anything Coco does (petting, paw, fetch, moving him) pauses the wander for a few seconds.
export function createWander(world, dog, getRig, isBusy) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0, timer = 0, on = false, walking = false, quietUntil = 0;
  const pct = (v, total) => 100 * v / total;
  const depth = top => .78 + .22 * Math.max(0, Math.min(1, (top - 50) / 33));   // 50% = far, 83% = near
  const where = () => ({ x: parseFloat(dog.style.left) || 50, y: parseFloat(dog.style.top) || 73 });
  function size(top) { dog.style.transformOrigin = '50% 86.5%'; dog.style.scale = String(depth(top)); }
  function settle() {
    const rig = getRig(); if (!rig?.heading) return;
    rig.heading(0);
    const r = Math.random();
    rig.play(r < .35 ? 'sit' : r < .6 ? 'wag' : 'idle');
  }
  function stopWalk() {
    cancelAnimationFrame(frame); frame = 0;
    if (walking) { walking = false; const rig = getRig(); rig?.heading?.(0); rig?.play?.('idle'); }
  }
  function schedule(ms) { clearTimeout(timer); if (on) timer = setTimeout(step, ms); }
  function step() {
    if (!on) return;
    const rig = getRig();
    if (!rig || rig.kind !== '3d' || !rig.heading || motion.matches || isBusy() || performance.now() < quietUntil) { schedule(1500); return; }
    const box = world.getBoundingClientRect(); if (!box.width) { schedule(1500); return; }
    const from = where();
    let to;
    for (let i = 0; i < 8; i++) {                                    // somewhere at least a short walk away
      to = { x: 22 + Math.random() * 56, y: 55 + Math.random() * 27 };
      if (Math.hypot((to.x - from.x) * box.width, (to.y - from.y) * box.height) / 100 > box.width * .14) break;
    }
    const dx = (to.x - from.x) * box.width / 100, dy = (to.y - from.y) * box.height / 100;
    const dist = Math.hypot(dx, dy), secs = Math.max(1.2, dist / (box.width * .16));   // an easy walk, not a sprint
    rig.heading(Math.atan2(dx, dy)); rig.play('trot'); walking = true;
    const t0 = performance.now();
    function tick(now) {
      if (!on || !walking) return;
      if (isBusy()) { stopWalk(); schedule(2500); return; }
      const k = Math.min(1, (now - t0) / 1000 / secs), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      const x = from.x + (to.x - from.x) * e, y = from.y + (to.y - from.y) * e;
      dog.style.left = x + '%'; dog.style.top = y + '%'; size(y);
      if (k >= 1) { walking = false; frame = 0; settle(); schedule(2500 + Math.random() * 3500); return; }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }
  return {
    start() { if (on) return; on = true; size(where().y); schedule(1800); },
    stop() { on = false; clearTimeout(timer); stopWalk(); },
    pause(ms = 4000) { quietUntil = performance.now() + ms; stopWalk(); schedule(ms); },   // Coco did something: stay put for a bit
    get walking() { return walking; },
    resize() { size(where().y); }
  };
}
