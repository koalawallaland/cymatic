// Turns a voice (an audio element, a MediaStream or raw PCM chunks) into a 0..1 "talking"
// level for the avatar's jaw. Pure Web Audio, nothing leaves the page.
//   const voice = createVoiceDrive();
//   voice.attachStream(stream) | voice.attachElement(audioEl) | voice.pushPCM(float32, sampleRate)
//   voice.level()  -> 0..1, call once per frame
export function createVoiceDrive() {
  let ctx = null, analyser = null, buf = null, source = null, env = 0, floor = .004, playHead = 0, loudUntil = 0;
  const queued = new Set();
  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    try { ctx = new AC({ sampleRate: 48000, latencyHint: 'interactive' }); } catch { ctx = new AC(); }
    analyser = ctx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = .2;
    buf = new Float32Array(analyser.fftSize);
    return ctx;
  }
  function detach() { try { source?.disconnect(); } catch {} source = null; }
  return {
    get context() { return ensure(); },
    // A stream to listen to but not play (e.g. a microphone).
    attachStream(stream) { ensure(); detach(); source = ctx.createMediaStreamSource(stream); source.connect(analyser); ctx.resume(); },
    // An element that should still be heard.
    attachElement(el) { ensure(); detach(); source = ctx.createMediaElementSource(el); source.connect(analyser); analyser.connect(ctx.destination); ctx.resume(); },
    // Streamed speech from a voice engine: schedule each chunk to play back to back, and listen to it.
    pushPCM(samples, sampleRate) {
      ensure(); if (!analyser._out) { analyser.connect(ctx.destination); analyser._out = true; }
      let e = 0; for (let i = 0; i < samples.length; i++) e += samples[i] * samples[i];
      const loud = Math.sqrt(e / samples.length) > .01;
      if (!loud && playHead - ctx.currentTime > .3) return;   // a slow phone fell behind: skip quiet to catch up
      const b = ctx.createBuffer(1, samples.length, sampleRate); b.copyToChannel(samples, 0);
      const s = ctx.createBufferSource(); s.buffer = b; s.connect(analyser);queued.add(s);s.onended=()=>queued.delete(s);
      playHead = Math.max(playHead, ctx.currentTime + .03); s.start(playHead); playHead += b.duration;
      if (loud) loudUntil = playHead;
      ctx.resume();
    },
    // Haru streams sound the whole time, quiet included, so only chunks you can hear count. The .4 s bridges gaps between words.
    speaking() { return !!ctx && loudUntil + .4 > ctx.currentTime && loudUntil > 0; },
    stop() { for(const s of queued){try{s.stop();s.disconnect()}catch{}} queued.clear();detach(); playHead = 0; loudUntil = 0; env = 0; },
    level() {
      if (!analyser) return 0;
      analyser.getFloatTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      floor = Math.min(floor * 1.0008 + 1e-5, Math.max(.002, rms < floor ? rms : floor)); // slow noise floor
      const v = Math.max(0, Math.min(1, (rms - floor * 1.6) * 9));
      env += (v - env) * (v > env ? .55 : .18); // fast open, slower close
      return env;
    }
  };
}
