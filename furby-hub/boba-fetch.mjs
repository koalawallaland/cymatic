// Fetch played on the same 3D Boba: the ball arcs out, he trots to it, picks it
// up, and carries it back. No second artwork, so he never changes look mid-game.
export function createFetchRun(world, dog, getRig) {
  const ball = document.createElement('span');
  ball.className = 'boba-thrown-ball';
  ball.hidden = true;
  world.append(ball);
  let frame = 0, token = 0, home = null;
  const at = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };
  const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
  function restore() {
    if (home) { dog.style.left = home.left; dog.style.top = home.top; home = null; }
  }
  function stop() {
    token++;
    cancelAnimationFrame(frame);
    ball.hidden = true;
    restore();
    const rig = getRig();
    if (rig && rig.heading) { rig.heading(0); rig.play('idle'); }
  }
  function play(x, y, done) {
    stop();
    const rig = getRig();
    if (!rig || rig.kind !== '3d' || !rig.heading) return false;
    const me = token;
    const bounds = world.getBoundingClientRect();
    home = { left: dog.style.left || '50%', top: dog.style.top || '73%' };
    const hx = dog.offsetLeft, hy = dog.offsetTop;
    const reach = Math.hypot(x - hx, y - hy);
    const out = Math.max(.8, Math.min(1.7, reach / (bounds.width * .5) * 1.1 + .45));
    const THROW = .6, PICK = .5, DROP = 1.3;
    const facing = (ax, ay, bx, by) => Math.atan2(bx - ax, by - ay);
    const mouthY = hy - dog.offsetHeight * .3;
    let phase = 0, phaseStart = performance.now();
    rig.heading(facing(hx, hy, x, y));
    rig.play('trot');
    function tick(now) {
      if (me !== token) return;
      const t = (now - phaseStart) / 1000;
      if (phase === 0) {
        const k = Math.min(1, t / THROW);
        at(ball, hx + (x - hx) * k, mouthY + (y - mouthY) * k - Math.sin(Math.PI * k) * bounds.height * .22);
        ball.hidden = false;
        if (t > .12) {
          const m = Math.min(1, (t - .12) / out), e = ease(m);
          at(dog, hx + (x - hx) * e, hy + (y - hy) * e);
          if (t >= THROW + out * .55) { /* keep trotting until he reaches the ball */ }
          if (m >= 1 && t >= THROW) { phase = 1; phaseStart = now; rig.play('pickup'); }
        }
      } else if (phase === 1) {
        if (t >= PICK * .6) ball.hidden = true;
        if (t >= PICK) {
          phase = 2; phaseStart = now;
          rig.heading(facing(x, y, hx, hy));
          rig.play('trotcarry');
        }
      } else if (phase === 2) {
        const m = Math.min(1, t / (out * 1.15)), e = ease(m);
        at(dog, x + (hx - x) * e, y + (hy - y) * e);
        if (m >= 1) {
          phase = 3; phaseStart = now;
          rig.heading(0);
          rig.play('idle');
          at(ball, hx + dog.offsetWidth * .2, hy);
          ball.hidden = false;
        }
      } else {
        if (t >= DROP) { ball.hidden = true; restore(); done(); return; }
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return true;
  }
  return { play, stop };
}
