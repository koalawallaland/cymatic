// Boba stays put in the room while the camera moves (KT for Coco, 3 Dec 2026: "she wants the camera to not move
// with him"). Camera play is an overlay, not real AR, so this uses the iPad's motion sensor: when she turns or tilts
// the iPad, Boba (and his ball) slide the other way across the screen by the matching angle, the way a real dog in
// the room would. Turning, not walking: to walk around him she can use "Place 3D Boba on my floor".
const R = Math.PI / 180, LONG_SIDE_FOV = 63 * R;   // rear camera, roughly, across the long side of the picture
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function createAnchor(world, video, layers) {
  let on = false, listening = false, readings = 0, asked = 0, ref = null, cur = null, ox = 0, oy = 0;
  // Where the back camera points, from the W3C device orientation (alpha, beta, gamma): yaw from north, pitch up.
  function aim(e) {
    const a = e.alpha * R, b = e.beta * R, g = e.gamma * R, ca = Math.cos(a), sa = Math.sin(a), sb = Math.sin(b), cb = Math.cos(b), cg = Math.cos(g), sg = Math.sin(g);
    const fx = -(ca * sg + sa * sb * cg), fy = -(sa * sg - ca * sb * cg), fz = -cb * cg;
    return { yaw: Math.atan2(fx, fy), pitch: Math.asin(Math.max(-1, Math.min(1, fz))) };
  }
  function focal() {                                // CSS pixels per radian-ish, for the cropped (object-fit: cover) video
    const box = world.getBoundingClientRect(), vw = video.videoWidth || box.width, vh = video.videoHeight || box.height;
    const fovX = vw >= vh ? LONG_SIDE_FOV : 2 * Math.atan(Math.tan(LONG_SIDE_FOV / 2) * vw / vh);
    return (vw / 2) / Math.tan(fovX / 2) * Math.max(box.width / vw, box.height / vh);
  }
  const shift = (d, f) => Math.abs(d) < 1.3 ? f * Math.tan(d) : Math.sign(d) * 1e4;   // behind her: well off screen
  function apply() {
    let tx = 0, ty = 0;
    if (on && ref && cur) { const f = focal(); tx = -shift(wrap(cur.yaw - ref.yaw), f); ty = shift(cur.pitch - ref.pitch, f); }
    ox += (tx - ox) * .55; oy += (ty - oy) * .55;     // a little smoothing so sensor jitter does not shimmer
    if (!on) ox = oy = 0;
    for (const el of layers()) if (el) el.style.translate = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;
  }
  function onOrientation(e) {
    if (e.alpha == null || e.beta == null) return;
    readings++;
    cur = aim(e); if (!ref) ref = { ...cur };
    apply();
  }
  return {
    // Call straight from a tap: iPadOS only asks for motion permission inside a user gesture.
    // cameraOn (a promise) keeps Boba still until the camera is really on, whichever question is answered first.
    async enable(cameraOn = true) {
      const me = ++asked;
      try {
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function')
          if (await DeviceOrientationEvent.requestPermission() !== 'granted') return false;
      } catch { return false; }
      if (!listening) { addEventListener('deviceorientation', onOrientation); listening = true; }
      if (!await cameraOn || me !== asked) return false;   // turned off again while the question was up
      on = true; ref = null; return true;
    },
    disable() { asked++; on = false; ref = null; apply(); },
    recenter() { if (cur) ref = { ...cur }; ox = oy = 0; apply(); },   // Boba is being put somewhere new on screen
    get readings() { return readings; },
    get offset() { return { x: ox, y: oy }; }
  };
}
