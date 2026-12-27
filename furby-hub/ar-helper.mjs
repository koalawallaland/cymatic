// What Coco Beans' Playdate learned on a real iPad, shared by every AR Boba: the camera picture can go black or
// freeze (after a permission question, a call, or when sound starts), and the motion sensor can stay silent.
// Both used to leave Boba looking broken. Now each one tries again by itself, then shows one big button.

// Watches a live camera picture. reopen() starts the camera again and resolves to true or false.
export function createCameraWatch({video, button, reopen, onAsleep = () => {}, onAwake = () => {}, focus = null}) {
  let timer = 0, stall = 0, last = 0, tried = false, frames = 0, seen = -1, lastTime = -1, dark = 0, lumaAt = 0, okDark = false, busy = false, run = 0;
  const c = document.createElement('canvas'); c.width = c.height = 8;
  const g = c.getContext('2d', {willReadFrequently: true}), counts = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
  function black() { try { g.drawImage(video, 0, 0, 8, 8); const d = g.getImageData(0, 0, 8, 8).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] + d[i+1] + d[i+2]; return t / 192 < 4; } catch { return false; } }
  function count(me) { if (!counts) return; video.requestVideoFrameCallback(() => { if (me !== run) return; frames++; count(me); }); }
  function look() {
    const now = performance.now(), dt = Math.min(1, (now - last) / 1000); last = now;
    if (busy || !button.hidden || document.hidden) return;
    const track = video.srcObject?.getVideoTracks?.()[0], fresh = counts ? frames !== seen : video.currentTime !== lastTime;
    if (now - lumaAt > 900) { lumaAt = now; const b = video.readyState >= 2 && black(); dark = b ? dark + 1 : 0; if (!b && video.readyState >= 2) okDark = false; }
    seen = frames; lastTime = video.currentTime;
    if (track?.readyState === 'live' && !track.muted && video.readyState >= 2 && fresh && (dark < 3 || okDark)) { stall = 0; return; }
    const before = stall; stall += dt;
    if (stall > 1.2 && before <= 1.2) video.play().catch(() => {});
    if (stall > 3 && !tried) { tried = true; again(); }
    else if (stall > 4.5) { button.hidden = false; onAsleep(); }
  }
  async function again() { const me = run; busy = true; let ok = false; try { ok = await reopen(); } catch {} if (me !== run) return false; busy = false; stall = ok ? 1.3 : 9; dark = 0; return ok; }
  function start() { stop(); const me = ++run; last = performance.now(); lumaAt = last; count(me); timer = setInterval(look, 400); }
  function stop() { run++; clearInterval(timer); timer = 0; stall = dark = 0; tried = okDark = busy = false; button.hidden = true; }
  button.addEventListener('click', async () => { button.hidden = true; focus?.focus({preventScroll: true}); stall = 0; const me = run, ok = await again(); if (me !== run) return; okDark = !!ok; if (ok) onAwake(); });   // a room that really is dark is fine after one tap
  return {start, stop};
}

// Offers a second chance at the motion sensor. readings() counts what has arrived; ask() must be able to run in a tap.
export function createMotionHelp({button, readings, ask, onDenied = () => {}, onReady = () => {}, focus = null}) {
  let timer = 0, on = false;
  const canAsk = typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function';
  function stop() { on = false; clearInterval(timer); button.hidden = true; }
  function start() { stop(); if (!canAsk) return; on = true; const from = readings(), t0 = performance.now(); timer = setInterval(() => { if (readings() !== from) stop(); else if (performance.now() - t0 > 2200) { button.hidden = false; } }, 300); }
  button.addEventListener('click', async () => { button.hidden = true; focus?.focus({preventScroll: true}); clearInterval(timer); const from = readings(); try { await ask(); } catch {} setTimeout(() => { if (!on) return; if (readings() !== from) { stop(); onReady(); } else { stop(); onDenied(); } }, 1200); });
  return {start, stop};
}
