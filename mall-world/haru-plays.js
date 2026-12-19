// Haru plays Mall World (KT, 17 Dec 2026). Haru is a voice model: she hears and talks, and can't see a screen or press a
// key. So this page is her eyes and hands. It runs a real scene in a frame, tells her what is happening through the
// bridge's typed-message route (the Mac reads it to her), plays her answer, and at slow choices presses what she said.
// An autopilot does the fast parts. Everything she says is kept as play-test notes.
import { createHaruTalk, haruEndpoint, haruOnline } from '../studio/rig-lab/haru-talk.js?v=talk4';
import { createVoiceDrive } from '../studio/rig-lab/voice-drive.js?v=voice3';

// ---- understanding her answers ----
const WORDS = {
  caps: [/\b(mint|green|teal)\b/g, /\b(lilac|purple|violet|lavender)\b/g, /\b(amber|orange|gold|golden|yellow)\b/g],
  shapes: [/\b(circles?|round|rings?|zeros?)\b/g, /\b(plus|cross|crosses)\b/g, /\b(waves?|wavy|water)\b/g, /\b(squares?|box)\b/g, /\b(stars?)\b/g, /\b(triangles?)\b/g],
};
// Every known word in the order she said it: "mint, then purple" -> [0, 1]
export function heard(kind, text) {
  const t = String(text).toLowerCase(), hits = [];
  WORDS[kind].forEach((re, i) => { for (const m of t.matchAll(re)) hits.push([m.index, i]); });
  return hits.sort((a, b) => a[0] - b[0]).map(h => h[1]);
}
// She may chat first and then answer, so the last full run of the right length counts.
export const answer = (kind, n) => text => { const h = heard(kind, text); return h.length >= n ? h.slice(-n) : null; };
export const calls = text => /\b(flash|lights?|beams?|now|shoot|fire|hit it|get it)\b/i.test(text) || null;
export const clip = (t, n = 280) => { t = String(t).replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1); const end = c.lastIndexOf('. ') + 1; return c.slice(0, end > n / 2 ? end : c.lastIndexOf(' ')).trim(); };

// ---- what to say next: never talk over her, never more than the bridge accepts, drop news that went stale ----
export function createTeller({ send, speaking, now = () => performance.now(), gap = 6200, stale = 7000, patience = 9000 }) {
  let q = [], last = -1e9;
  return {
    add(text, { must = false } = {}) { const item = { text: clip(text), must, at: now(), sent: 0 }; if (!must && q.filter(i => !i.must).length >= 2) q.splice(q.findIndex(i => !i.must), 1); q.push(item); return item; },
    tick() {
      const t = now(); q = q.filter(i => i.must || t - i.at < stale); if (!q.length || t - last < gap) return null;
      const i = q.findIndex(x => x.must), item = q[i < 0 ? 0 : i]; if (speaking() && !(item.must && t - item.at > patience)) return null;
      if (!send(item.text)) return null; item.sent = t; last = t; q.splice(q.indexOf(item), 1); return item;
    },
    clear() { q = []; }, get size() { return q.length; },
  };
}

// ---- keep the player's own save out of it ----
export const BACKUP = 'mw-haru-backup', TOUCHED = ['mw-spores', 'mw-spore-plans', 'mallworld-progress', 'angel-machine-progress', 'angel-machine-woken', 'angel-tips', 'angel-tut-done'];
export function setAside(store) { if (store.getItem(BACKUP)) return false; store.setItem(BACKUP, JSON.stringify(Object.fromEntries(TOUCHED.map(k => [k, store.getItem(k)])))); for (const k of TOUCHED) store.removeItem(k); return true; }
export function putBack(store) { let o; try { o = JSON.parse(store.getItem(BACKUP) ?? 'null'); } catch { o = null; } if (!o) { store.removeItem(BACKUP); return false; } for (const k of TOUCHED) { if (typeof o[k] === 'string') store.setItem(k, o[k]); else store.removeItem(k); } store.removeItem(BACKUP); return true; }

// ---- the scenes ----
const CAP = ['mint', 'lilac', 'amber'], SHAPE = ['circle', 'plus', 'waves', 'square', 'star', 'triangle'];
// What a watcher on KT Live doesn't need: buttons only a player would press.
const WATCH = {
  trail: 'header,#touch,#hint,#zone,#quest,.spore-here,#arrival .x,#arrival .row,#arrival h2,#spore-play .again{display:none!important}#arrival{bottom:12px!important}#entry{display:none!important}',
  angel: '.back,nav,header,.spore-here{display:none!important}', night: '#pauseB,.back,.spore-here{display:none!important}',
};
const listing = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
export const SCENES = {
  trail: { title: 'Mushroom Trail', url: 'unreal/mushroom-trail/index.html?test', intro: 'We are walking the Mushroom Trail, a dark hall of glowing mushrooms that talk to each other in little pops. Three tall ones each carry a spore. We collect all three, then say their words back.',
    async play(g) {
      await g.until(() => !g.$('#start').disabled, 60); g.$('#start').click(); await g.sleep(.6); g.$('#auto').click();
      g.tell('We are in a dark empty mall. Ahead is a path through knee-high glowing mushrooms, with three tall ones as high as our chest. Paper lanterns hang above it.', 'wow');
      let n = 0; const app = g.$('#app'), line = ['I touched the tall mint one. It said three slow pops and drew a double wave in light, and its spore flew to us. The small mint ones answered it.', 'The lilac one talks in pairs, pop pop, pop pop. It drew a diamond inside a diamond. That is two spores.', 'The amber one chatters really fast. That is all three spores! Ahead is a lounge with a night view of Tokyo.'];
      while (!g.$('#spore-play')) { await g.sleep(.25); const c = +app.dataset.cues; if (c > n) { g.beat(`Heard the ${CAP[n]} cap`); g.tell(line[n], ['happy', 'wow', 'happy'][n]); n = c; } if (g.ran() > 120) return g.beat('The trail took more than two minutes, so the run stopped', true); }
      const S = () => g.win.__spores; let misses = 0;
      for (let round = 0; round < 2; round++) for (;;) {
        await g.until(() => S().turn && S().round === round, 40); const tune = S().tune, names = listing(tune.map(i => CAP[i]));
        const say = await g.ask(`${misses ? 'That was not it. ' : ''}The mushrooms sang: ${names}. Say those colours back to me in order and I will press them.`, answer('caps', tune.length), 20);
        const press = say ?? tune; if (say) g.beat(`Played back ${listing(say.map(i => CAP[i]))}`); else g.helped('pressed the notes');
        for (const i of press) { g.$(`#spore-play .pads button:nth-child(${i + 1})`)?.click(); await g.sleep(.35); }
        await g.sleep(.6); if (press.every((v, k) => v === tune[k])) { g.tell(round ? 'Yes! Glowing roots are racing up the screen, and all the lights of Tokyo just turned mint, lilac and amber.' : 'Yes, they answered you! Now they want a longer one.', round ? 'laugh' : 'happy'); misses = 0; break; }
        g.beat('Wrong notes', true); g.face('pout'); if (++misses > 1) { await g.until(() => S().turn, 30); for (const i of S().tune) { g.$(`#spore-play .pads button:nth-child(${i + 1})`)?.click(); await g.sleep(.35); } g.beat('The autopilot helped with this tune', true); misses = 0; break; }
      }
      await g.until(() => g.$('.spore-open'), 12); g.beat('Woke the mushroom network'); await g.sleep(4); g.$('.spore-open').click();
      g.tell('A map opened. The mushrooms now connect thirty-three places, and we can jump to any one we unlock. Trail, Tokyo and home are glowing.', 'wow'); await g.sleep(9);
    } },
  angel: { title: 'The Angel Machine', url: 'angel-machine.html?test', intro: 'We found the Angel Machine: an angel locked in a metal box behind stained glass. Eight locks. You match shapes to free it.',
    async play(g) {
      await g.until(() => g.win.__angel && !g.$('#load'), 60); g.$('#stage').scrollIntoView({ block: 'start' }); await g.sleep(1.5);
      g.tell('It is a stained glass window with a gold halo, and a closed eye with wings. Red rings of light are turning around it, holding it shut.', 'wow'); await g.sleep(5); g.$('#introGo')?.click(); g.beat('Started breaking the seal');
      const A = () => g.win.__angel(), open = () => A().locked.flatMap((l, i) => l ? [] : [i]);
      const set = async (i, v) => { for (let k = 0; k < 8 && A().seq[i] !== v; k++) { g.$(`.key[data-i="${i}"]`).click(); await g.sleep(.16); } };
      for (let lock = 1; lock <= 2; lock++) {
        const want = open().map(i => A().target[i]), n = want.length; let tries = 0, left = open();
        while (A().state === 'play') {
          const aim = left.map(i => A().target[i]); const say = await g.ask(`${tries ? 'Some glass went red. ' : `Lock ${lock}. `}Gold sand on ${left.length} panes makes ${listing(aim.map(v => SHAPE[v]))}. Say those shapes back in order and I will tune the glass.`, answer('shapes', aim.length), 20);
          const pick = say ?? aim; if (say) g.beat(`Called ${listing(say.map(v => SHAPE[v]))}`); else g.helped('matched the shapes');
          for (let k = 0; k < left.length; k++) await set(left[k], Math.min(pick[k], g.win.document.querySelectorAll('.key').length)); await g.sleep(.8); g.$('#ring').click(); await g.sleep(n * .09 + 1.4);
          left = open().filter(i => A().seq[i] !== A().target[i]);
          if (A().state === 'caught') { g.beat('The W4TCHERS heard us', true); g.tell('Oh no. The watchers heard us and an alarm went off. We can try again.', 'sad'); await g.sleep(4); g.$('#cardA').click(); await g.sleep(1); left = open().filter(i => A().seq[i] !== A().target[i]); for (const i of left) await set(i, A().target[i]); g.beat('The autopilot fixed the last panes', true); g.$('#ring').click(); await g.sleep(2); }
          else if (left.length) { g.beat(`${left.length} pane${left.length > 1 ? 's' : ''} rang wrong`, true); g.face('pout'); if (++tries > 1) { for (const i of left) await set(i, A().target[i]); g.beat('The autopilot fixed the last panes', true); g.$('#ring').click(); await g.sleep(2); } }
        }
        g.beat(`Broke lock ${lock}`); g.tell(lock === 1 ? 'The whole window lit up! One red ring shattered, the halo is glowing, and it is playing a little song made from your shapes.' : 'Second lock broken! The glass is blazing and the fountain came back on. Six to go.', 'laugh');
        await g.sleep(9); if (lock === 1) { g.$('#cardA')?.click(); await g.sleep(1); }
      }
    } },
  night: { title: 'The Night Run', url: 'reaper-chase.html?test', intro: 'This is the Night Run. I drive, you are beside me. When you shout flash, I hit the high beams.',
    async play(g) {
      await g.until(() => g.win.__chase, 60); await g.sleep(1.5); g.$('#go').click(); const C = g.win.__chase;
      g.tell('It is raining and the city is all purple neon. Six watcher cameras hang over the road. Shout flash and I will blind them.', 'happy');
      let was = C(), held = 0, aimed = 0, calledAt = 0, crash = 0, t0 = g.ran(); const told = new Set(), once = (k, ...a) => { if (!told.has(k)) { told.add(k); g.tell(...a); } };
      const off = g.onWords(t => { if (calls(t)) calledAt = g.ran(); });
      try { while (g.ran() - t0 < 235) {
        await g.sleep(.05); const s = C(), t = g.ran();
        if (s.mode === 'lost' || s.hearts < was.hearts) { if (s.mode === 'lost' && was.mode !== 'lost') { crash++; g.beat(`Lost in act ${s.act}`, true); g.tell('We crashed! The screen went dark. Trying that part again.', 'sad'); await g.sleep(3.5); g.$('#endRow .main, #endRow button')?.click(); } else if (s.mode === 'play') { g.beat(`Took a hit in act ${s.act}, ${s.hearts} of 3 hearts left`, true); g.tell('Ouch, we got hit! The whole car shook.', 'sad'); } }
        if (s.mode === 'won') { g.beat('Finished the Night Run'); break; }
        if (s.mode === 'play') {
          if (s.act === 1) { const x = C.camX(); if (x !== null) C.steer(x); if (s.target !== null) { aimed ||= t; const by = calledAt > aimed - 1.5; if (by || t - aimed > 2.6) { const before = s.cams; C.fire(); await g.sleep(.1); if (C().cams > before) { g.beat(`Camera ${before + 1} blinded${by ? ', on her call' : ''}`); if (before === 0) g.tell(by ? 'You called it! The camera exploded in sparks.' : 'Got one! It exploded in sparks. Shout flash for the next.', 'laugh'); if (before === 3) g.tell('Four cameras down. But something is coming, there is a countdown.', 'wow'); } aimed = 0; calledAt = 0; } } else aimed = 0; }
          if (s.act === 2) { C.boost(s.gap < .6 && s.fuel > .08); if (s.reaper === 'strike' || s.reaper === 'swoop') { C.steer(s.rx); if (Math.abs(s.rx - s.x) < 1.4) { held ||= t; if (calledAt > held - 1.5 || t - held > .75) { C.fire(); held = 0; calledAt = 0; } } } else { held = 0; if (was.reaper === 'strike' && s.reaper === 'retreat') { g.beat('Drove the Reaper back'); once('back', 'We blinded it and it flew off screaming! Keep going!', 'laugh'); } } once('run', 'It is right behind us, a drone like an angel, six wings made of blades and one red camera eye. I am flooring it!', 'wow'); }
          if (s.act === 3) { const z = C.zones(), bad = z.find(([x, w]) => Math.abs(s.x - x) < w / 2 + 1); if (bad) { const [x, w] = bad, d = w / 2 + 1.5, a = x - d, b = x + d; C.steer(a < -5.4 ? b : b > 5.4 ? a : Math.abs(s.x - a) < Math.abs(s.x - b) ? a : b); } else if (!z.length) { C.steer(s.rx); if (s.reaper === 'front' && Math.abs(s.rx - s.x) < 1.4) C.fire(); } once('tunnel', 'We are in a tunnel and it is flying in front of us now. Red marks on the road show where its wings cut.', 'wow'); if (s.hits > was.hits) { g.beat(`Hit the Reaper, ${s.hits} of 4`); if (s.hits === 1) g.tell('It burst into white moths and came back, and some of its red lights turned gold! I think it remembers something.', 'wow'); } }
          if (s.act === 4) { C.steer(s.rx); C.hold(true); once('lot', 'There is the mall! The Reaper is a giant now, hovering over the parking lot. The watchers reprogrammed it, so I am holding the beams on it to turn it back.', 'wow'); }
        } else if (s.mode === 'cine' && s.act === 1 && s.cams >= 6) { if (!told.has('dark')) g.beat('All six cameras blinded'); once('dark', 'All the cameras are dead. Wait. The street lights are going out one by one, and something is dropping out of the sky behind us.', 'wow'); }
        was = s;
      } } finally { off(); try { C.hold(false); C.boost(false); } catch {} }
      if (C().mode !== 'won') g.beat(`Time ran out in act ${C().act}`, true); else g.tell('Its lights turned from red to mint! It was a captured angel, and now it is on our side. The mall doors just opened for us.', 'laugh'); await g.sleep(7);
    } },
};

// ---- the page ----
if (typeof document !== 'undefined' && document.getElementById('haru-plays')) {
  const $ = id => document.getElementById(id), frame = $('game'), face = $('face'), FACES = ['soft', 'happy', 'wink', 'wow', 'shy', 'laugh', 'sad', 'pout'];
  // ?stage: KT Live shows only the game and puts KT's 3D model beside it. It calls window.haruStage and gets told everything.
  const STAGE = new URLSearchParams(location.search).has('stage'); let host = null; document.body.classList.toggle('stage-only', STAGE);
  putBack(localStorage);   // a closed tab mid-run never costs anyone their save
  let voice = null, talk = null, url = '', up = false, run = null, mood = 'soft', moodT = 0;
  const setFace = f => { const i = FACES.indexOf(f); face.style.backgroundPosition = `${(i % 4) / 3 * 100}% ${i > 3 ? 100 : 0}%`; face.dataset.face = f; };
  const feel = (f, s = 5) => { mood = f; moodT = performance.now() + s * 1000; host?.face?.(f, s); };
  const status = t => { $('status').textContent = t; $('wait').textContent = run ? t : ''; host?.status?.(t); };
  const log = (who, text, flag) => { const li = document.createElement('li'); li.className = who; if (flag) li.classList.add('flag'); const b = document.createElement('b'); b.textContent = who === 'kt' ? 'KT' : who === 'game' ? 'Game' : 'Told her'; const s = document.createElement('span'); s.textContent = text; const tm = document.createElement('time'); tm.textContent = stamp(); li.append(tm, b, s); $('log').append(li); $('log').scrollTop = 1e9; run?.notes.push({ t: stamp(), who, text, flag: !!flag }); return li; };
  const stamp = () => { const s = run ? Math.floor((performance.now() - run.t0) / 1000) : 0; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function loop(now) {
    requestAnimationFrame(loop); const lv = voice?.level() ?? 0, talking = !!voice?.speaking(); document.body.classList.toggle('talking', talking);
    if (now > moodT) mood = 'soft'; const open = talking && lv > .22; setFace(open ? (mood === 'laugh' ? 'laugh' : mood === 'wow' ? 'wow' : 'happy') : mood === 'laugh' && talking ? 'wink' : mood);
    if (run) { const i = run.teller.tick(); if (i) { log('told', i.text); run.said = ''; } if (run.line && now - run.lineAt > 1600) { run.line = null; } }
  }
  requestAnimationFrame(loop);

  function onText(t) {   // her words arrive in pieces
    if (!run) return; host?.text?.(t); if (!run.line) run.line = log('kt', ''); run.lineAt = performance.now(); const s = run.line.querySelector('span'); s.textContent = (s.textContent + t).replace(/\s+/g, ' ').replace(/^ /, ''); run.notes.findLast(n => n.who === 'kt').text = s.textContent; $('caption').textContent = s.textContent.slice(-150); $('log').scrollTop = 1e9; run.said += t; for (const f of [...run.ears]) f(run.said);
  }
  const STOP = Symbol('stop');
  function kit(r) {
    const alive = () => { if (r.over) throw STOP; }; const win = () => frame.contentWindow;
    return { get win() { return win(); }, $: s => win().document.querySelector(s), ran: () => (performance.now() - r.t0) / 1000,
      sleep: s => new Promise((ok, no) => setTimeout(() => { try { alive(); ok(); } catch (e) { no(e); } }, s * 1000)),
      async until(f, s) { const end = performance.now() + s * 1000; for (;;) { alive(); let v; try { v = f(); } catch {} if (v) return v; if (performance.now() > end) throw Error('The game did not respond in time'); await new Promise(k => setTimeout(k, 100)); } },
      face: feel, helped: t => log('game', r.voice ? `No clear answer, so the autopilot ${t}` : `The autopilot ${t}`, r.voice), beat: (t, flag) => log('game', t, flag), onWords(f) { r.ears.add(f); return () => r.ears.delete(f); },
      tell(t, f) { if (f) feel(f, 6); return r.teller.add(t); },
      async ask(t, parse, s) { if (!r.voice) { log('told', t); await this.sleep(1.2); return null; }
        const item = r.teller.add(t, { must: true }); await this.until(() => item.sent, 30); let got = null; const off = this.onWords(x => { got = parse(x) ?? got; }); const end = performance.now() + s * 1000;
        try { while (performance.now() < end) { await this.sleep(.15); if (got && !voice.speaking()) return got; } return got; } finally { off(); } } };
  }
  async function begin(id, withVoice) {
    const scene = SCENES[id]; if (run || !scene) return; run = { id, scene, voice: withVoice, t0: performance.now(), notes: [], ears: new Set(), said: '', line: null, lineAt: 0, over: false, teller: null }; const r = run;
    r.teller = createTeller({ send: t => r.voice ? talk.say(t) : ($('caption').textContent = `Game: ${t}`, host?.game?.(t), true), speaking: () => r.voice && voice.speaking(), gap: withVoice ? 6200 : 3200 });
    $('log').replaceChildren(); $('caption').textContent = ''; document.body.dataset.mode = 'playing'; if (!STAGE) document.querySelector('.stage').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('now').textContent = scene.title; setAside(localStorage); try { sessionStorage.removeItem('angel-intro'); localStorage.setItem('angel-tips', 'off'); } catch {}
    const g = kit(r); let why = 'finished';
    try {
      if (withVoice) { status('Calling KT…'); voice ??= createVoiceDrive(); let live = 0, failed = ''; talk = createHaruTalk({ voice, onText, onState(s, m) { if (!live && ['busy', 'error', 'ended', 'closed'].includes(s)) { failed ||= s === 'busy' ? 'KT is talking with someone else' : 'KT’s voice isn’t answering'; return; } if (s === 'live') { live = 1; r.knows = m?.mode === 'play'; } else if (['busy', 'error', 'ended', 'closed'].includes(s)) { r.why ??= s === 'busy' ? 'KT is talking with someone else. Try again in a few minutes.' : s === 'error' ? m?.message || 'KT’s voice had a problem.' : m?.reason === 'time limit' ? 'That was the full five minutes.' : 'KT’s voice disconnected.'; r.over = true; } } });
        await talk.start(url, { library: true, play: id }); const t0 = performance.now(); await g.until(() => live || failed || performance.now() - t0 > 30000, 40); r.t0 = performance.now();
        // No voice is no reason to be stuck: play on without it.
        if (!live) { const old = talk; talk = null; r.voice = withVoice = false; old.stop(); r.quiet = `${failed || 'KT’s voice isn’t answering'}, so she’s playing quietly.`; }
        else { status('KT is saying hello.'); feel('happy', 6); await g.sleep(3); await g.until(() => !voice.speaking() || g.ran() > 14, 16); } }
      status(withVoice ? 'KT is playing.' : r.quiet || 'Playing without her voice.'); r.teller.add(r.knows ? `Okay KT, we are in! ${scene.intro}` : `KT, will you play-test my video game Mall World? I am your eyes and hands. Tell me what you feel as we go. ${scene.intro}`, { must: true });
      frame.src = scene.url; $('poster').hidden = true; if (STAGE) lighten(); await g.until(() => win0()?.document.readyState === 'complete' && win0().location.href !== 'about:blank', 60); if (withVoice) await g.until(() => r.teller.size === 0, 30);
      if (STAGE) { const s = win0().document.createElement('style'); s.textContent = WATCH[id]; win0().document.head.append(s); }
      await scene.play(g);
      if (withVoice) { const before = r.notes.length; await g.ask('That is the end of this part. Honestly, what was the best moment, and what was confusing or boring?', () => null, 16); r.verdict = r.notes.slice(before).filter(n => n.who === 'kt').map(n => n.text).join(' '); for (let k = 0; k < 60 && voice.speaking(); k++) await g.sleep(.25); }   // let her finish, but a long goodbye is not an error
    } catch (e) { if (e !== STOP) { why = String(e?.message || e).slice(0, 160); log('game', why, true); } else why = r.why || 'Stopped.'; }
    r.over = true; talk?.stop(); talk = null; frame.src = 'about:blank'; $('poster').hidden = false; putBack(localStorage); document.body.dataset.mode = 'done'; feel(why === 'finished' ? 'wink' : 'shy', 8); status(why === 'finished' ? `That’s a wrap on ${scene.title}.` : why); report(r); run = null; host?.done?.({ finished: why === 'finished', why }); check();
  }
  // On KT Live the scene is laid out big and shrunk to fit, so it needn't be drawn at a phone's full sharpness.
  // The size is set before the scene's own code (a deferred module) reads it.
  function lighten() { const end = performance.now() + 8000, want = Math.min(devicePixelRatio || 1, 1.25); (function look() { const w = win0(); try { if (w && w.location.href !== 'about:blank' && w.document.documentElement) { if (!w.__light) Object.defineProperty(w, 'devicePixelRatio', { value: want, configurable: true }), w.__light = 1; if (w.document.readyState === 'complete') return; } } catch {} if (performance.now() < end) setTimeout(look, 4); })(); }
  const win0 = () => { try { return frame.contentWindow; } catch { return null; } };
  function report(r) {
    const said = r.notes.filter(n => n.who === 'kt' && n.text), flags = r.notes.filter(n => n.flag); $('result').hidden = false;
    $('summary').textContent = `${said.length} thing${said.length === 1 ? '' : 's'} KT said, ${flags.length} snag${flags.length === 1 ? '' : 's'} in ${r.notes.at(-1)?.t ?? '0:00'}.`; $('snags').replaceChildren(...flags.map(f => { const li = document.createElement('li'); li.textContent = `${f.t} · ${f.text}`; return li; }));
    const md = `# Haru plays: ${r.scene.title}\n\n${new Date().toLocaleString()}\n\nHaru is a voice model. She heard the game described and could not see it, so treat this as a first reaction, not a usability test.\n\n## Snags\n\n${flags.map(f => `- ${f.t} ${f.text}`).join('\n') || 'None.'}\n\n## Her verdict\n\n${r.verdict || 'Not reached.'}\n\n## Everything\n\n${r.notes.map(n => `- ${n.t} **${n.who === 'kt' ? 'KT' : n.who === 'game' ? 'Game' : 'Told her'}** ${n.text}`).join('\n')}\n`;
    const a = $('save'); if (a.href.startsWith('blob:')) URL.revokeObjectURL(a.href); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = `haru-plays-${r.id}.md`;
  }
  const ready = () => { for (const b of document.querySelectorAll('[data-scene]')) b.disabled = !!run || (up && !$('silent').checked && !$('consent').checked) || (!up && !$('silent').checked); };
  async function check() { if (run || STAGE) return; url = await haruEndpoint(); up = await haruOnline(url); $('online').textContent = up ? 'KT’s voice is online' : 'KT’s voice is offline'; document.body.classList.toggle('online', up); if (!up && !document.body.dataset.mode) status('Her voice runs on KT’s Mac mini and it isn’t answering. You can still watch a scene play without her voice.'); ready(); }
  for (const b of document.querySelectorAll('[data-scene]')) b.onclick = () => { $('result').hidden = true; begin(b.dataset.scene, up && !$('silent').checked).finally(ready); ready(); };
  $('consent').onchange = $('silent').onchange = ready; $('stop').onclick = () => { if (run) { run.why = 'Stopped.'; run.over = true; } };
  addEventListener('pagehide', () => { if (run) { talk?.stop(); putBack(localStorage); } });
  // The voice is made by KT Live, inside the visitor's tap, so phones let it play and her mouth follows it.
  if (STAGE) window.haruStage = { play(id, o) { host = o; if (o.voice) { voice = o.voice; url = o.url; } return begin(id, !!o.voice); }, stop() { if (run) { run.why = 'Stopped.'; run.over = true; } } };
  check(); setInterval(check, 45000); if (new URLSearchParams(location.search).has('test')) window.__haru = { get run() { return run; }, begin };
}
