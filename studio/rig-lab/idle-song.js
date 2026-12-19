// KT sings to herself at her desk when nobody is talking to her (KT, 18 Dec 2026).
// The clips in song/ are KT's own voice, from a phone memo she made on 10 Aug 2016.
// Calm parts only: KT found the breaths too big in the first picks (riff, summer), so those are out, and
// breaths and hard consonants are turned down in these. Her volume sits a little under her talking voice.
export const SONGS = ['room', 'unknown', 'room-again'];
export const FIRST_WAIT = 20, GAP = 40, GAP_GROWS = 30;

// When to sing. quiet: seconds since the visitor last did anything; since: seconds since her last song
// ended; sung: songs so far on this visit. She leaves longer gaps the longer the page sits open.
export function timeToSing({ quiet, since, sung, first = FIRST_WAIT }) {
  if (quiet < first) return false;
  return !sung || since >= GAP + GAP_GROWS * (sung - 1);
}

// free(): is she alone at her desk right now? onChange(singing) when she starts or stops.
export function createIdleSong({ free, onChange, first = FIRST_WAIT, volume = .24 }) {
  let ctx = null, analyser = null, out = null, buf = null, node = null, loading = false;
  let on = true, sung = 0, endedAt = 0, touchedAt = performance.now(), env = 0, turn = 0;
  const clips = new Map();
  try { on = localStorage.getItem('kt-hum') !== 'off'; } catch {}

  // Browsers keep a page silent until the visitor taps or types once, so her voice waits for that.
  function unlock() {
    if (!on) return;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); analyser = ctx.createAnalyser(); analyser.fftSize = 1024; buf = new Float32Array(1024);
      out = ctx.createGain(); analyser.connect(out).connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  async function clip(name) {
    if (!clips.has(name)) {
      const r = await fetch(new URL(`./song/${name}.mp3?v=song2`, import.meta.url)); if (!r.ok) throw Error('song ' + r.status);
      const data = await r.arrayBuffer();
      clips.set(name, await new Promise((ok, no) => ctx.decodeAudioData(data, ok, no)));
    }
    return clips.get(name);
  }
  async function sing() {
    if (loading || node) return; loading = true;
    const asked = touchedAt;
    try {
      const buffer = await clip(SONGS[turn % SONGS.length]);
      // The visitor may have come back while it loaded.
      if (!on || !free() || touchedAt !== asked) return;
      const s = node = ctx.createBufferSource(); s.buffer = buffer; s.connect(analyser);
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setValueAtTime(volume, ctx.currentTime);
      s.onended = () => { if (node === s) finish(); };
      s.start(); turn++; sung++; onChange?.(true);
    } catch (e) { on = false; console.warn('KT is not singing today', e); }
    finally { loading = false; }
  }
  function finish() { node = null; endedAt = performance.now(); onChange?.(false); }
  function hush() {
    if (!node) return; const s = node, t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + .35);
    try { s.stop(t + .4); } catch {}
    finish();
  }
  return {
    unlock, hush,
    touch() { touchedAt = performance.now(); },
    tick() {
      if (node) { if (!free()) hush(); return; }
      if (!on || loading || ctx?.state !== 'running' || !free()) return;
      const now = performance.now();
      if (timeToSing({ quiet: (now - touchedAt) / 1000, since: (now - endedAt) / 1000, sung, first })) sing();
    },
    get singing() { return !!node; },
    get on() { return on; },
    set on(v) { on = !!v; try { localStorage.setItem('kt-hum', on ? 'on' : 'off'); } catch {} if (on) unlock(); else hush(); },
    // How open her mouth is, 0..1. Held notes stay open; breaths between lines close it.
    level() {
      let v = 0;
      if (node) { analyser.getFloatTimeDomainData(buf); let sum = 0; for (const x of buf) sum += x * x; v = Math.max(0, Math.min(.7, (Math.sqrt(sum / buf.length) - .012) * 5)); }
      env += (v - env) * (v > env ? .4 : .15); return env;
    }
  };
}
