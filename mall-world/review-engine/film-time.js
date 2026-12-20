// Frame-stepping clock for filming (idea from thedudecommits' "how i make games #1").
// Load with ?film in the URL. Game time then stands still until a script calls
// window.__vclock.step(ms): every animation callback runs once with time advanced by ms,
// so a slow screenshot loop still produces perfectly even, real-speed footage
// (walk cycles, drone bobbing, fades). Without ?film this file does nothing.
(() => {
  if (!new URLSearchParams(location.search).has('film')) return;
  const perf = performance.now.bind(performance), dateNow = Date.now;
  let t = perf(); const dateOffset = dateNow() - t;
  let queue = [], id = 0;
  performance.now = () => t;
  Date.now = () => Math.round(dateOffset + t);
  window.requestAnimationFrame = (cb) => { queue.push([++id, cb]); return id; };
  window.cancelAnimationFrame = (n) => { queue = queue.filter(([i]) => i !== n); };
  window.__vclock = {
    get now() { return t; },
    // Advance time by ms and run one frame. Returns the new time.
    step(ms = 1000 / 30) {
      t += ms;
      const run = queue; queue = [];
      for (const [, cb] of run) { try { cb(t); } catch (e) { console.error(e); } }
      return t;
    },
    // Advance by total ms in frames of `frame` ms (for skipping ahead between shots).
    advance(total, frame = 1000 / 30) { for (let s = 0; s < total; s += frame) this.step(frame); return t; },
  };
  document.documentElement.dataset.film = '1';
})();
