import * as T from 'three';

export function mountDriverDoor({car, player, morning, avatar}) {
  const hinge = car?.getObjectByName('driver-door');
  const handle = hinge?.getObjectByName('driver-handle');
  if (!handle) return { busy: false, update() {} };
  const stance = car.localToWorld(new T.Vector3(-1.455, 0, -.005));
  const target = new T.Vector3(), local = new T.Vector3();
  let opened = false, elapsed = 0, busy = false;
  const angle = -.88;
  morning.hooks.push(({active}) => {
    if (!active || busy || morning.alertOpen || morning.phase === 'event' || document.querySelector('dialog[open]')) return null;
    car.worldToLocal(local.copy(player.pos));
    if (local.x > -1 || Math.hypot(stance.x-player.pos.x, stance.z-player.pos.z) > 1.05) return null;
    return {label: opened ? 'Close driver’s door' : 'Open driver’s door', run() {
      busy = true; elapsed = 0; player.vel.set(0,0,0);
    }};
  });
  function finish(next) {
    opened = next; hinge.rotation.y = opened ? angle : 0; busy = false;
    avatar.setReach(null, 0);
  }
  return {
    get busy() { return busy; },
    update(dt, active) {
      if (!busy || !active) return;
      const dx = stance.x-player.pos.x, dz = stance.z-player.pos.z, dist = Math.hypot(dx,dz);
      if (dist > 1.1 || morning.alertOpen || morning.phase === 'event') { finish(opened); return; }
      if (dist > .004) {
        const step = Math.min(1, dt*1.5/dist);
        player.moveAxis('x', dx*step); player.moveAxis('z', dz*step);
        return;
      }
      elapsed += dt;
      const swing = T.MathUtils.smoothstep(elapsed,.46,1.1);
      hinge.rotation.y = angle * (opened ? 1-swing : swing);
      handle.getWorldPosition(target);
      const weight = T.MathUtils.smoothstep(elapsed,.05,.43)*(1-T.MathUtils.smoothstep(elapsed,1.1,1.4));
      avatar.setReach(target, weight);
      if (elapsed >= 1.4) finish(!opened);
    }
  };
}
