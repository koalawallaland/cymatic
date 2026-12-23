// dream-dash.js — what a dash looks and sounds like around KT (22 Dec, Zenless Zone Zero's feel, KT): speed lines at the
// edge of the screen, a short whoosh through the game's own volume, and a DASH button on phones (tap to dash, hold to
// sprint). The dash itself is in player.js; her poses and afterimages are in dream-avatar.js.
export function mountDash({ player, sound, mobile, isQuiet = () => false, isDriving = () => false }) {
  const calm = () => isQuiet() || matchMedia('(prefers-reduced-motion: reduce)').matches;   // quiet mode or reduced motion: no lines, whoosh, afterimages or punch
  const css = document.createElement('style');
  css.textContent = `#dash-lines{position:fixed;inset:-10%;pointer-events:none;z-index:2;opacity:0;
  background:repeating-conic-gradient(from 0deg,transparent 0 2.3deg,rgba(255,240,252,.75) 2.5deg 2.75deg,transparent 2.95deg 6.5deg);
  -webkit-mask:radial-gradient(circle,transparent 46%,#000 82%);mask:radial-gradient(circle,transparent 46%,#000 82%)}
  #dash{position:fixed;z-index:6;right:max(18px,env(safe-area-inset-right));bottom:calc(max(20px,env(safe-area-inset-bottom)) + 172px);width:64px;height:64px;border-radius:50%;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;
  border:1px solid #ff4fd8;background:#2a1830cc;color:#ffd7f3;font:700 12px system-ui;letter-spacing:.06em;touch-action:none}
  #dash:active,#dash.on{background:#ff4fd8;color:#1d1022}#dash[hidden]{display:none}`;
  document.head.append(css);
  const lines = document.createElement('div'); lines.id = 'dash-lines'; lines.setAttribute('aria-hidden', 'true'); document.body.append(lines);

  // Phones: DASH sits right above Jump, under the right thumb, clear of ♪, ▣ and the tag chips. A tap dashes; keeping a finger on it sprints.
  const btn = document.createElement('button'); btn.id = 'dash'; btn.type = 'button'; btn.textContent = 'DASH'; btn.hidden = true; btn.setAttribute('aria-label', 'Dash; hold to sprint');
  const up = () => { player.touchRun = false; btn.classList.remove('on'); };
  btn.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); btn.setPointerCapture?.(e.pointerId); player.touchRun = true; btn.classList.add('on'); player.dash(); };
  btn.onpointerup = up; btn.onpointercancel = up; btn.onlostpointercapture = up;
  btn.onclick = e => { if (e.detail === 0) player.dash(); };   // a keyboard or switch press, which has no pointer
  document.body.append(btn);

  // The whoosh: a breath of filtered noise sweeping down. Each dash in a chain pitches a little higher.
  let noiseBuf = null;
  const whoosh = (back, n) => {
    try {
      const ctx = sound?.ctx, bus = sound?.bus; if (!ctx || !bus) return;
      if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), hi = (back ? 1400 : 2600) * (1 + .12 * (n - 1));
      src.buffer = noiseBuf; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(hi, t); f.frequency.exponentialRampToValueAtTime(hi * .28, t + .26);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(back ? .05 : .075, t + .025); g.gain.exponentialRampToValueAtTime(.0001, t + .3);
      src.connect(f).connect(g).connect(bus); src.start(t); src.stop(t + .32);
    } catch {}
  };
  let pulse = 0, spin = 0;
  addEventListener('mallworld:dash', e => { if (calm()) return; pulse = e.detail?.back ? .45 : .8; whoosh(e.detail?.back, e.detail?.n || 1); });

  return {
    update(dt, active) {
      btn.hidden = !(mobile && active && !player.frozen && !player.seat && !isDriving());
      const still = calm(); player.calmFx = still;
      pulse *= Math.exp(-7 * dt);
      const want = still ? 0 : Math.max(pulse, player.sprinting ? .16 : 0);
      spin = (spin + dt * 37) % 6.5;   // the streaks shimmer instead of sitting still
      lines.style.opacity = want.toFixed(3); if (want > .01) lines.style.transform = `rotate(${spin.toFixed(2)}deg) scale(${(1 + .08 * pulse).toFixed(3)})`;
    },
  };
}
