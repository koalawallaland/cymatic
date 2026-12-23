// KT as a game tester (KT, 19 Dec 2026: "research how we can get her to be a proper game tester").
// Haru gives KT a voice and opinions, but a tester also needs instruments: she can't see the screen, so the page watches
// the game for her. This module is those instruments, kept free of the page so node tests can run them:
//   - a probe inside the game's frame: script errors, failed files, a lost WebGL context, console errors, frame times,
//     and a small screenshot when something goes wrong;
//   - a watchdog that notices when nothing has changed for too long (a soft lock);
//   - a checklist per scene (pass, fail or not reached), the way a QA test pass is written;
//   - her own scores (fun and clarity, 1 to 5) and anything she called confusing;
//   - a bug report with severity, steps to reproduce, expected and actual, and the device it ran on.
// Research behind it (docs/kt-game-tester.md): state checks catch more than pixels do; stall detection finds soft locks;
// a vision model is a candidate filter at about 50% precision, not a judge, so nothing here depends on one.

export const SEVERITY = ['blocker', 'major', 'minor', 'polish'];

// Frame times in ms → what a tester would write down.
export function frameStats(ms) {
  const a = ms.filter(x => x > 0 && x < 5000).sort((x, y) => x - y), n = a.length;
  if (!n) return { frames: 0, fps: 0, p50: 0, p95: 0, worst: 0, slow: 0, hitches: 0 };
  const q = p => a[Math.min(n - 1, Math.floor(p * n))], sum = a.reduce((s, x) => s + x, 0);
  return { frames: n, fps: Math.round(1000 * n / sum), p50: Math.round(q(.5)), p95: Math.round(q(.95)), worst: Math.round(a[n - 1]),
    slow: Math.round(100 * a.filter(x => x > 33.4).length / n), hitches: a.filter(x => x > 250).length };
}

// Nothing has changed for `limit` seconds while the game should be moving → a soft lock. Pausing (while KT is asked
// something, or a card is up on purpose) never counts as stuck.
export function createWatchdog({ limit = 25, now = () => performance.now() } = {}) {
  let sig, at = now(), paused = false, fired = false;
  return {
    see(s) { const t = now(); if (paused || s !== sig) { sig = s; at = t; fired = false; return 0; } const idle = (t - at) / 1000; if (idle > (typeof limit === 'function' ? limit() : limit) && !fired) { fired = true; return idle; } return 0; },
    pause(v) { paused = v; at = now(); },
  };
}

// "four out of five", "a 3", "5/5, and the clarity was like a two" → [4] / [3] / [5, 2]
// The scale itself ("from one to five") and a lone "one" ("that one was fun") are not scores.
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5 }, N = '([1-5]|one|two|three|four|five)';
const unscale = t => String(t).replace(/\b(?:from\s+)?(?:1|one)\s*(?:to|-|–)\s*(?:5|five)\b/gi, ' ');
export function ratings(text) {
  const out = [], re = new RegExp(`\\b${N}\\b(\\s*(?:\\/|out of)\\s*(?:5|five))?`, 'gi');
  for (const m of unscale(text).matchAll(re)) { const w = m[1].toLowerCase(); if ((w === 'one' || w === '1') && !m[2]) continue; out.push(NUM[w] ?? +w); }
  return out;
}
// Her two scores: a number named next to "fun" or "clear/clarity" wins; otherwise the first two, if she gave two.
export function scores(text) {
  const t = unscale(text), near = word => { const m = [t.match(new RegExp(`\\b${word}\\w*[^.!?\\w]{1,6}(?:\\w+[^.!?\\w]{1,4}){0,4}?${N}\\b`, 'i')), t.match(new RegExp(`\\b${N}\\b(?:[^.!?\\w]{1,4}\\w+){0,3}?[^.!?\\w]{1,4}${word}`, 'i'))].filter(Boolean).sort((x, y) => x[0].length - y[0].length)[0]; return m ? NUM[m[1].toLowerCase()] ?? +m[1] : undefined; };
  const all = ratings(t), fun = near('fun') ?? (all.length > 1 ? all[0] : undefined), clear = near('(?:clear|clarity)') ?? (near('fun') !== undefined ? all.find(x => x !== fun) : all[1]);
  return fun ? { fun, clear } : null;
}
// What she said that a designer should read: confusion, boredom, frustration.
export const CONFUSED = /\b(confus\w*|lost|boring|bored|didn'?t know|don'?t know what|not sure what|what do i|unclear|hard to tell|frustrat\w*|annoying|too fast|too slow|couldn'?t)\b/i;

// The probe lives inside the game's frame. It only listens; it never changes the game.
export function installProbe(win, { onEvent = () => {}, max = 3600 } = {}) {
  const frames = [], seen = new Set(), waiting = []; let last = null, stopped = false;
  const add = (kind, text, extra = {}) => { const key = kind + text; if (seen.has(key)) return; seen.add(key); onEvent({ kind, text: String(text).slice(0, 300), ...extra }); };
  const onErr = e => { if (e.target && e.target !== win && (e.target.src || e.target.href)) return add('file', `Could not load ${(e.target.src || e.target.href).split('/').pop().split('?')[0]}`);
    add('error', e.message || 'Script error', { where: e.filename ? `${e.filename.split('/').pop().split('?')[0]}:${e.lineno}` : '' }); };
  const onRej = e => add('error', `Unhandled promise: ${e.reason?.message || e.reason}`);
  const onLost = () => add('gpu', 'The WebGL context was lost: the 3D view stopped drawing');
  win.addEventListener('error', onErr, true); win.addEventListener('unhandledrejection', onRej); win.document.addEventListener('webglcontextlost', onLost, true);
  const cerr = win.console.error; win.console.error = (...a) => { add('console', a.map(x => x?.message || String(x)).join(' ')); return cerr.apply(win.console, a); };
  // A WebGL canvas is cleared before the next frame, so a picture has to be copied straight after the game draws:
  // every animation-frame callback the game asks for is wrapped, and waiting screenshots are taken right after it runs.
  const raf = win.requestAnimationFrame;
  win.requestAnimationFrame = cb => raf.call(win, t => { cb(t); if (waiting.length) { const img = grab(); for (const ok of waiting.splice(0)) ok(img); } });
  const tick = t => { if (stopped) return; if (last !== null) { frames.push(t - last); if (frames.length > max) frames.shift(); } last = t; raf.call(win, tick); };
  raf.call(win, tick);
  function grab() {
    try { const c = [...win.document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; if (!c || !c.width) return null;
      const w = Math.min(480, c.width), h = Math.round(c.height * w / c.width), o = win.document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, 0, 0, w, h);
      return o.toDataURL('image/jpeg', .72); } catch { return null; }
  }
  return {
    frames: () => frames.slice(), stats: () => frameStats(frames),
    // Which GPU drew it. A software renderer (SwiftShader, llvmpipe) makes any frame rate meaningless.
    gpu() { try { for (const c of win.document.querySelectorAll('canvas')) { const gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) continue; const x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } } catch {} return ''; }, reset() { frames.length = 0; last = null; },
    shot: () => new Promise(ok => { waiting.push(ok); setTimeout(() => { const i = waiting.indexOf(ok); if (i >= 0) { waiting.splice(i, 1); ok(grab()); } }, 400); }),
    stop() { stopped = true; win.requestAnimationFrame = raf; win.removeEventListener('error', onErr, true); win.removeEventListener('unhandledrejection', onRej); win.document.removeEventListener('webglcontextlost', onLost, true); win.console.error = cerr; },
  };
}

// Everything the run noticed → bugs, most severe first.
// run: { scene: {title, checks}, finished, why, events: [{t, kind, text, where, shot, steps}], checks: {i: {ok, info}}, perf, said: [{t, text}] }
export function findBugs(run) {
  const bugs = [], B = (sev, title, o = {}) => bugs.push({ sev, title, ...o });
  // Her voice gives each visitor five minutes. A slow test machine can use them up mid-scene: that's the clock, not the game.
  if (!run.finished && /five minutes/i.test(run.why || '')) B('polish', 'Her five minutes with the voice ran out before the end of the scene', { expected: 'The scene plays through to its end.', actual: run.why });
  else if (!run.finished) B('blocker', `The run did not finish: ${run.why}`, { expected: 'The scene plays through to its end.', actual: run.why });
  for (const e of run.events) {
    if (e.kind === 'error') B(run.finished ? 'major' : 'blocker', `Script error: ${e.text}`, { at: e.t, where: e.where, steps: e.steps, shot: e.shot, expected: 'No errors.', actual: e.text });
    else if (e.kind === 'gpu') B('blocker', e.text, { at: e.t, steps: e.steps, shot: e.shot, expected: 'The scene keeps drawing.', actual: e.text });
    else if (e.kind === 'stuck') B('major', e.text, { at: e.t, steps: e.steps, shot: e.shot, expected: 'Something changes at least every 25 seconds, or the game says what to do.', actual: e.text });
    else if (e.kind === 'file') B('minor', e.text, { at: e.t, expected: 'Every file loads.', actual: e.text });
    else if (e.kind === 'console') B('minor', `Console error: ${e.text}`, { at: e.t, expected: 'A quiet console.', actual: e.text });
  }
  (run.scene.checks || []).forEach((label, i) => { const c = run.checks[i]; if (c && !c.ok) B('major', `Failed: ${label}`, { at: c.t, expected: label, actual: c.info || 'It did not happen.', steps: c.steps, shot: c.shot }); });
  const p = run.perf, soft = /swiftshader|llvmpipe|software/i.test(run.gpu || '');
  if (p?.frames > 60 && soft) B('polish', 'Frame rate not judged: this browser draws in software, without a GPU', { expected: 'A real GPU for performance numbers.', actual: `${run.gpu}: ${p.fps} fps, median ${p.p50} ms, 95th percentile ${p.p95} ms` });
  else if (p?.frames > 60) {
    if (p.p95 > 50) B('major', `Runs slowly: 1 frame in 20 takes ${p.p95} ms or more (${p.fps} fps on average)`, { expected: 'Under 33 ms nearly always (30 fps or better).', actual: `median ${p.p50} ms, 95th percentile ${p.p95} ms, worst ${p.worst} ms` });
    else if (p.p95 > 34) B('minor', `Dips below 30 fps: 1 frame in 20 takes ${p.p95} ms or more`, { expected: 'Under 33 ms nearly always.', actual: `median ${p.p50} ms, 95th percentile ${p.p95} ms` });
    if (p.hitches > 2) B('minor', `${p.hitches} hitches (frames over a quarter second)`, { expected: 'No visible freezes.', actual: `worst ${p.worst} ms` });
  }
  for (const s of run.said || []) if (CONFUSED.test(s.text)) B('polish', `KT: “${s.text.length > 160 ? s.text.slice(0, 157) + '…' : s.text}”`, { at: s.t, expected: 'The player knows what is happening and what to do.', actual: 'KT said this while playing.' });
  return bugs.sort((a, b) => SEVERITY.indexOf(a.sev) - SEVERITY.indexOf(b.sev));
}

// The verdict a lead would want first: did it pass, and what blocks it.
export function verdict(run, bugs) {
  const checks = run.scene.checks || [], passed = checks.filter((_, i) => run.checks[i]?.ok).length, n = s => bugs.filter(b => b.sev === s).length;
  const pass = run.finished && !n('blocker') && !n('major') && passed === checks.length;
  return { pass, passed, of: checks.length, blocker: n('blocker'), major: n('major'), minor: n('minor'), polish: n('polish') };
}

export function reportMd(run, bugs, env) {
  const v = verdict(run, bugs), checks = run.scene.checks || [], p = run.perf || {};
  const line = b => [`### ${b.sev.toUpperCase()} · ${b.title}`, b.at ? `- When: ${b.at}${b.where ? ` (${b.where})` : ''}` : '', b.steps?.length ? `- Steps to reproduce:\n${b.steps.map((s, i) => `  ${i + 1}. ${s}`).join('\n')}` : '', `- Expected: ${b.expected}`, `- Actual: ${b.actual}`, b.shot ? '- Screenshot: in the .json file' : ''].filter(Boolean).join('\n');
  return `# KT's test pass: ${run.scene.title}

${env.date} · ${v.pass ? '**PASS**' : '**FAIL**'} · checklist ${v.passed} of ${v.of} · ${v.blocker} blocker, ${v.major} major, ${v.minor} minor, ${v.polish} polish

Device: ${env.device} · ${env.viewport} at ${env.dpr}x · GPU ${run.gpu || 'unknown'} · build ${env.build} · ${run.voice ? 'with her voice (Haru)' : 'without her voice'}${env.plan ? ` · her plan: ${env.plan}` : ''}${run.helped ? `\n\nThe autopilot stepped in ${run.helped} time${run.helped === 1 ? '' : 's'}; checks marked “autopilot” passed only with its help.` : ''}
${run.voice ? '\nKT hears the game described and cannot see it. Her scores and quotes are a first reaction; the checks and numbers are measured.\n' : ''}
## Checklist

${checks.map((c, i) => { const r = run.checks[i]; return `- ${r ? (r.ok ? '✅' : '❌') : '⬜'} ${c}${r?.info ? ` (${r.info})` : r ? '' : ' (not reached)'}`; }).join('\n') || 'None.'}

## Performance

${p.frames ? `${p.frames} frames, ${p.fps} fps average, median ${p.p50} ms, 95th percentile ${p.p95} ms, worst ${p.worst} ms, ${p.slow}% under 30 fps, ${p.hitches} hitches over 250 ms.` : 'Not measured.'}

## KT's scores

${run.scores ? `Fun ${run.scores.fun ?? '?'} of 5 · Clear what to do ${run.scores.clear ?? '?'} of 5` : run.voice ? 'She gave no scores.' : 'Not asked (no voice).'}${run.verdictText ? `\n\n> ${run.verdictText}` : ''}

## Bugs

${bugs.map(line).join('\n\n') || 'None found.'}

## Everything, in order

${run.notes.map(n => `- ${n.t} **${n.who === 'kt' ? 'KT' : n.who === 'game' ? 'Game' : 'Told her'}** ${n.text}`).join('\n')}
`;
}
