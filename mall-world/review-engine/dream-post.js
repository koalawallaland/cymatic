// dream-post.js — glow and grain for After Closing, using pmndrs/postprocessing
// (https://github.com/pmndrs/postprocessing, loaded from jsDelivr through the import map).
// Bloom makes the stencil paint, neon and W4TCHER lights bleed; chromatic aberration and noise
// grow with the insanity slider (the madness is the sane response to being watched).
// It loads lazily and falls back to the plain renderer if anything fails, if the device is slow,
// or with ?fx=0 in the URL. Quiet mode and reduced motion keep the glow but drop the wobble.
export function createPost({ renderer, scene, camera, mobile = false }) {
  const params = new URLSearchParams(location.search);
  const state = { ready: false, on: params.get('fx') !== '0', composer: null, ca: null, noise: null, bloom: null, slow: 0, frames: 0 };
  const madness = () => {
    const v = +(document.getElementById('insanity')?.value ?? 0);
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : 0;   // the Insanity meter runs 0–100
  };
  const calm = () => document.getElementById('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (state.on) import('postprocessing').then((P) => {
    const composer = new P.EffectComposer(renderer, { multisampling: 0 });
    composer.addPass(new P.RenderPass(scene, camera));
    const bloom = new P.BloomEffect({ intensity: mobile ? 0.9 : 1.15, luminanceThreshold: 0.72, luminanceSmoothing: 0.18, mipmapBlur: true, resolutionScale: mobile ? 0.4 : 0.5 });
    const ca = new P.ChromaticAberrationEffect({ radialModulation: true, modulationOffset: 0.25 });
    const vignette = new P.VignetteEffect({ offset: 0.32, darkness: 0.42 });
    const noise = new P.NoiseEffect({ premultiply: true }); noise.blendMode.opacity.value = 0;
    // A phone gets one full-screen pass instead of two: the colour split needs a pass of its own, and it is barely visible there.
    if (mobile) {
      const full = new P.EffectPass(camera, bloom, vignette, noise), edge = new P.VignetteEffect({ offset: 0.32, darkness: 0.42 }), grain = new P.NoiseEffect({ premultiply: true }), plain = new P.EffectPass(camera, edge, grain);
      state.mad = m => { vignette.darkness = edge.darkness = 0.42 + m * 0.3; grain.blendMode.opacity.value = m * 0.22; };   // no colour split on a phone, so the edges close in instead
      composer.addPass(full); composer.addPass(plain);
      full.renderToScreen = true; plain.enabled = false; state.lite = () => { full.enabled = false; plain.enabled = plain.renderToScreen = true; };   // without the glow, but through the same door: leaving the composer would rebuild every material at once
    }
    else { composer.addPass(new P.EffectPass(camera, bloom, vignette)); composer.addPass(new P.EffectPass(camera, ca, noise)); }
    state.composer = composer; state.ca = ca; state.noise = noise; state.bloom = bloom; state.ready = true;
    const resize = () => composer.setSize(innerWidth, innerHeight);
    addEventListener('resize', resize); resize();
    document.documentElement.dataset.fx = 'on';
  }).catch((e) => { console.warn('postprocessing unavailable, plain render', e); state.on = false; });

  return {
    get ready() { return state.ready && state.on; },
    get enabled() { return state.on; },
    get lite() { return !!state.isLite; }, goLite() { if (state.isLite || !state.lite) return false; state.isLite = true; state.lite(); return true; },
    set enabled(v) { state.on = !!v; document.documentElement.dataset.fx = state.on && state.ready ? 'on' : 'off'; },
    render(dt = 1 / 60) {
      const m = calm() ? 0 : madness();
      const off = 0.0006 + m * 0.006;
      state.ca.offset.set(off, off * 0.6);
      state.noise.blendMode.opacity.value = m * 0.22; state.mad?.(m);
      const t0 = performance.now();
      state.composer.render(dt);
      // Back off on devices that can't keep up: three slow seconds in a row switch the effects off.
      if (!document.documentElement.dataset.film) {
        state.frames++; if (performance.now() - t0 > 22) state.slow++;
        if (state.frames >= 180) { if (state.slow > 120) { if (state.lite) this.goLite(); else this.enabled = false; console.info('fx: less, the device is slow'); } state.frames = 0; state.slow = 0; }
      }
    },
  };
}
