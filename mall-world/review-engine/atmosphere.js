// Live atmosphere: real wind from the same Open-Meteo source the desk page uses.
// Wind thickens the mall's fog, makes the light breathe, and (after Enter) adds a quiet filtered-noise hum.
const PLACE = { name: 'Beverly Hills', lat: 34.0736, lon: -118.4004 };
const REFRESH_MS = 5 * 60 * 1000;
const compass = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8];

export function mountAtmosphere({ fog, hemi, baseHemi, reduced }) {
  const label = document.createElement('div');
  label.id = 'atmosphere';
  label.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(max(20px,env(safe-area-inset-bottom)) + 38px);font:10px monospace;letter-spacing:.16em;color:#b8c69b;background:#23212b99;padding:4px 9px;white-space:nowrap;z-index:3;pointer-events:none';
  label.textContent = 'WIND · LISTENING…';
  document.body.append(label);

  const baseNear = fog.near, baseFar = fog.far;
  let target = { speed: 0, gust: 0, dir: 0, live: false };
  let smooth = 0, gustSmooth = 0, phase = 0;
  let ctx = null, gain = null, band = null;

  async function refresh() {
    try {
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      Object.entries({
        latitude: PLACE.lat, longitude: PLACE.lon,
        current: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m',
        wind_speed_unit: 'mph', timezone: 'America/Los_Angeles', forecast_days: 1,
      }).forEach(([k, v]) => url.searchParams.set(k, v));
      const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12000) });
      if (!res.ok) throw new Error('weather ' + res.status);
      const c = (await res.json()).current;
      target = { speed: +c.wind_speed_10m || 0, gust: +c.wind_gusts_10m || 0, dir: +c.wind_direction_10m || 0, live: true };
      label.textContent = `WIND · ${Math.round(target.speed)} MPH ${compass(target.dir)} · ${PLACE.name.toUpperCase()} · LIVE`;
    } catch {
      target = { speed: 0, gust: 0, dir: 0, live: false };
      label.textContent = 'WIND · SIGNAL LOST';
    }
  }
  refresh();
  setInterval(refresh, REFRESH_MS);

  // Call from a user gesture (the Enter button) so browsers allow audio.
  function unlockAudio() {
    if (ctx || reduced()) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = last * .97 + (Math.random() * 2 - 1) * .03; d[i] = last * 6; }
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      band = ctx.createBiquadFilter(); band.type = 'lowpass'; band.frequency.value = 220; band.Q.value = .7;
      gain = ctx.createGain(); gain.gain.value = 0;
      src.connect(band).connect(gain).connect(ctx.destination); src.start();
    } catch { ctx = null; }
  }

  function update(dt, here, active) {
    const norm = Math.min(1, target.speed / 25), gustNorm = Math.min(1, target.gust / 35);
    smooth += (norm - smooth) * Math.min(1, dt * .5);
    gustSmooth += (gustNorm - gustSmooth) * Math.min(1, dt * .5);
    phase += dt * (.35 + gustSmooth * .9);
    const pulse = (Math.sin(phase) * .5 + .5) * (gustSmooth - smooth * .5 > 0 ? gustSmooth : .15);
    const strength = reduced() ? 0 : smooth;
    fog.near = baseNear - 6 * strength;
    fog.far = baseFar - 22 * strength - 8 * pulse * (reduced() ? 0 : 1);
    hemi.intensity = baseHemi * (1 - .07 * pulse * (reduced() ? 0 : 1));
    if (ctx && gain) {
      const room = here === 'atrium' ? 1 : .55;
      const vol = !active || reduced() ? 0 : (.004 + .05 * smooth + .02 * pulse) * room;
      gain.gain.setTargetAtTime(vol, ctx.currentTime, .4);
      band.frequency.setTargetAtTime(160 + 380 * smooth + 160 * pulse, ctx.currentTime, .5);
    }
  }

  return { update, unlockAudio, get live() { return target.live; } };
}
