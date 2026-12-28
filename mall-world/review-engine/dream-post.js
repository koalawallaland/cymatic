// dream-post.js — glow and grain for After Closing, using pmndrs/postprocessing
// (https://github.com/pmndrs/postprocessing, loaded from jsDelivr through the import map).
// Bloom makes the stencil paint, neon and W4TCHER lights bleed; chromatic aberration and noise
// grow with the insanity slider (the madness is the sane response to being watched).
// It loads lazily and falls back to the plain renderer if anything fails, if the device is slow,
// or with ?fx=0 in the URL. Quiet mode and reduced motion keep the glow but drop the wobble.
import { HalfFloatType } from 'three';
import { GRADES } from '../look.js?v=look10';
import { makeGrade } from '../drive-finish.js?v=night4';

// The film grade (KT, 27 Dec 2026), one set of numbers for every way the picture gets drawn. It eases to the room you walk
// into. It goes last in each path, where the picture is already 0 to 1: this composer keeps no tone mapping of its own, so
// what the bloom pass hands over is what the screen would clip to.
const vec = a => ({ x: a[0], y: a[1], z: a[2] });
export function gradeFollower(first = 'mall') {
  const read = n => { const g = GRADES[n] ?? GRADES.mall; return { lift: vec(g.lift), warm: vec(g.warm), contrast: g.contrast, saturation: g.saturation, amount: g.amount }; };
  const now = read(first), all = Object.fromEntries(Object.keys(GRADES).map(n => [n, read(n)])), sinks = []; let goal = all[first] ?? all.mall, moving = false;
  const put = u => { const g = n => u.get(n).value; g('gLift').set(now.lift.x, now.lift.y, now.lift.z); g('gWarm').set(now.warm.x, now.warm.y, now.warm.z); u.get('gCon').value = now.contrast; u.get('gSat').value = now.saturation; u.get('gAmt').value = now.amount; };
  const ease = (o, g, k) => { let far = 0; for (const n in o) if (typeof o[n] === 'number') { o[n] += (g[n] - o[n]) * k; far += Math.abs(g[n] - o[n]); } else far += ease(o[n], g[n], k); return far; };
  return { now, get name() { return Object.keys(all).find(n => all[n] === goal); },
    set(n) { const g = all[n] ?? all.mall; if (g !== goal) { goal = g; moving = true; } },
    add(uniforms) { sinks.push(uniforms); put(uniforms); },
    step(dt) { if (!moving) return; moving = ease(now, goal, 1 - Math.exp(-dt * 2.2)) > .002; for (const u of sinks) put(u); } };
}

export function createPost({ renderer, scene, camera, mobile = false }) {
  const params = new URLSearchParams(location.search);
  const state = { ready: false, on: params.get('fx') !== '0', composer: null, ca: null, noise: null, bloom: null, slow: 0, frames: 0 };
  const madness = () => {
    const v = +(document.getElementById('insanity')?.value ?? 0);
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v / 100)) : 0;   // the Insanity meter runs 0–100
  };
  const film = gradeFollower(), grade = P => { const e = makeGrade(P, GRADES.mall); film.add(e.uniforms); return e; };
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
      const full = new P.EffectPass(camera, bloom, vignette, noise, grade(P)), edge = new P.VignetteEffect({ offset: 0.32, darkness: 0.42 }), grain = new P.NoiseEffect({ premultiply: true }), plain = new P.EffectPass(camera, edge, grain, grade(P));
      state.mad = m => { vignette.darkness = edge.darkness = 0.42 + m * 0.3; grain.blendMode.opacity.value = m * 0.22; };   // no colour split on a phone, so the edges close in instead
      composer.addPass(full); composer.addPass(plain);
      full.renderToScreen = true; plain.enabled = false; state.lite = () => { full.enabled = false; plain.enabled = plain.renderToScreen = true; };   // without the glow, but through the same door: leaving the composer would rebuild every material at once
    }
    else { composer.addPass(new P.EffectPass(camera, bloom, vignette)); composer.addPass(new P.EffectPass(camera, ca, noise, grade(P))); }
    // The refuge and Lantern Tide were built for the tone-mapped screen, so they get a composer of their own, made the first
    // time you walk in: bright values are kept (half float), tone-mapped the way the screen did it, and only then graded.
    state.toned = () => {
      if (state.second !== undefined) return state.second; state.second = null;
      const gl = renderer.extensions; if (!gl.has('EXT_color_buffer_float') && !gl.has('EXT_color_buffer_half_float')) return null;
      const c = new P.EffectComposer(renderer, { multisampling: 0, frameBufferType: HalfFloatType }); c.addPass(new P.RenderPass(scene, camera));
      const glow = new P.BloomEffect({ intensity: mobile ? .22 : .16, luminanceThreshold: mobile ? 1.25 : 1.5, luminanceSmoothing: .2, mipmapBlur: true, resolutionScale: mobile ? .4 : .5 });
      c.addPass(new P.EffectPass(camera, glow, new P.ToneMappingEffect({ mode: P.ToneMappingMode.ACES_FILMIC }), grade(P))); c.setSize(innerWidth, innerHeight); return state.second = c;
    };
    state.composer = composer; state.ca = ca; state.noise = noise; state.bloom = bloom; state.ready = true;
    const resize = () => { composer.setSize(innerWidth, innerHeight); state.second?.setSize(innerWidth, innerHeight); };
    addEventListener('resize', resize); resize();
    document.documentElement.dataset.fx = 'on';
  }).catch((e) => { console.warn('postprocessing unavailable, plain render', e); state.on = false; });

  return {
    get ready() { return state.ready && state.on; },
    get enabled() { return state.on; },
    get lite() { return !!state.isLite; }, goLite() { if (state.isLite || !state.lite) return false; state.isLite = true; state.lite(); return true; },
    set enabled(v) { state.on = !!v; document.documentElement.dataset.fx = state.on && state.ready ? 'on' : 'off'; },
    setGrade: n => film.set(n), film,
    // The two tone-mapped rooms. False when it can't, and the caller draws them straight to the screen as before.
    renderToned(dt = 1 / 60) { const c = state.ready && state.on && !state.isLite && state.toned?.(); if (!c) return false; film.step(dt); c.render(dt); return true; },
    render(dt = 1 / 60) {
      film.step(dt);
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
