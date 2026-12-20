// Chapter I release gate, item 1 (KT's playtest, 6 Dec 2026): "Reloading mid-chapter starts you in the atrium while the
// objective points elsewhere." The story phase, step and every inventory already persist in their own modules; the one
// thing nothing kept was where KT was standing. This module keeps that, and puts her back there on reload.
//
// Rules:
// - Only after the Event (phase 'limbo'). The morning is not saved, so a reload during it restarts the morning at home,
//   which is already consistent.
// - Only from ordinary ground. While driving, flying the scout, riding or falling into the depths, inside the refuge,
//   the aquarium or the premium lounge, or framed in the character studio, the last ordinary spot is kept instead,
//   because those places have their own entry and exit and can't be dropped into.
// - A limbo save with no spot yet (everyone who played before this) comes back at home, where the chapter happens,
//   rather than the atrium.
// - The public teaser never saves (it is a no-save sandbox).
export const WHERE_KEY = 'mw-where';

export function readWhere(storage) {
  try {
    const o = JSON.parse(storage?.getItem(WHERE_KEY) ?? 'null');
    if (!o || o.v !== 1 || ![o.x, o.z, o.yaw].every(Number.isFinite)) return null;
    return o;
  } catch { return null; }
}

export function mountResume({ player, morning, travel, busy = () => false, storage = globalThis.localStorage, teaser = false, eye }) {
  if (teaser) return { restored: null, save() { return false; }, update() {} };
  let restored = null;
  if (morning.phase !== 'limbo') { try { storage?.removeItem(WHERE_KEY); } catch {} }   // a fresh morning forgets the old spot
  else {
    const w = readWhere(storage);
    if (w) { player.pos.set(w.x, eye ?? player.pos.y, w.z); player.yaw = w.yaw; player.pitch = 0; player.vel.set(0, 0, 0); restored = 'saved'; }
    else { travel('condo'); restored = 'home'; }
  }
  const save = () => {
    if (morning.phase !== 'limbo' || busy()) return false;
    try { storage?.setItem(WHERE_KEY, JSON.stringify({ v: 1, x: +player.pos.x.toFixed(2), z: +player.pos.z.toFixed(2), yaw: +player.yaw.toFixed(3) })); return true; } catch { return false; }
  };
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  let t = 0;
  return {
    get restored() { return restored; }, save,
    update(dt) { t += dt; if (t >= 2) { t = 0; save(); } },
  };
}
