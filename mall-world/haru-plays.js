// Haru plays Mall World (KT, 17 Dec 2026). Haru is a voice model: she hears and talks, and can't see a screen or press a
// key. So this page is her eyes and hands. It runs a real scene in a frame, tells her what is happening through the
// bridge's typed-message route (the Mac reads it to her), plays her answer, and at slow choices presses what she said.
// An autopilot does the fast parts. Everything she says is kept as play-test notes.
import { createHaruTalk, haruEndpoint, haruOnline } from '../studio/rig-lab/haru-talk.js?v=talk5';
import { createVoiceDrive } from '../studio/rig-lab/voice-drive.js?v=voice3';
import { createWatchdog, findBugs, installProbe, reportMd, scores, verdict } from './kt-qa.js?v=qa5';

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
export const calls = text => /\b(flash(?:ing|ed)?|lights?|beams?|now|shoot|fire|hit it|get it)\b/i.test(text) || null;
// Her test plan: before a scene she hears what it should do and picks what to try, the way a tester explores.
export const STRAIGHT = { id: 'play', label: 'play it straight', re: /\b(straight|normal(ly)?|just play|regular|as (it|you) (is|planned)|the usual)\b/i };
export const pickPlan = (plans, text) => [...plans, STRAIGHT].find(p => p.re.test(text))?.id ?? null;
export const clip = (t, n = 280) => { t = String(t).replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n - 1); const end = c.lastIndexOf('. ') + 1; return c.slice(0, end > n / 2 ? end : c.lastIndexOf(' ')).trim(); };

// ---- what to say next: never talk over her, never more than the bridge accepts, drop news that went stale ----
// The bridge speaks at most 12 typed messages a minute, so the teller keeps to 11. An urgent cue ("camera on the left!")
// goes first, needs only a short gap, waits for her to finish a sentence for at most a moment, and goes stale fast.
export function createTeller({ send, speaking, now = () => performance.now(), gap = 6200, stale = 7000, patience = 9000, urgentGap = 3200, perMinute = 11 }) {
  let q = [], last = -1e9; const times = [];
  return {
    add(text, { must = false, urgent = false, ttl = 0 } = {}) { const item = { text: clip(text), must: must || urgent, urgent, ttl, at: now(), sent: 0 }; if (!item.must && q.filter(i => !i.must).length >= 2) q.splice(q.findIndex(i => !i.must), 1); if (urgent) q = q.filter(i => !i.urgent); q.push(item); return item; },
    tick() {
      const t = now(); q = q.filter(i => i.ttl ? t - i.at < i.ttl : i.must || t - i.at < stale); while (times.length && t - times[0] > 60000) times.shift();
      if (!q.length || times.length >= perMinute) return null;
      const u = q.findIndex(x => x.urgent), i = u >= 0 ? u : q.findIndex(x => x.must), item = q[i < 0 ? 0 : i];
      if (t - last < (item.urgent ? urgentGap : gap)) return null;
      if (speaking() && !(item.must && t - item.at > (item.urgent ? 1200 : patience))) return null;
      if (!send(item.text)) return null; item.sent = t; last = t; times.push(t); q.splice(q.indexOf(item), 1); return item;
    },
    clear() { q = []; }, get size() { return q.length; },
  };
}

// ---- keep the player's own save out of it ----
export const BACKUP = 'mw-haru-backup', TOUCHED = ['mw-spores', 'mw-spore-plans', 'mallworld-progress', 'angel-machine-progress', 'angel-machine-woken', 'angel-tips', 'angel-tut-done', 'mw-backrooms'];
export function setAside(store) { if (store.getItem(BACKUP)) return false; store.setItem(BACKUP, JSON.stringify(Object.fromEntries(TOUCHED.map(k => [k, store.getItem(k)])))); for (const k of TOUCHED) store.removeItem(k); return true; }
export function putBack(store) { let o; try { o = JSON.parse(store.getItem(BACKUP) ?? 'null'); } catch { o = null; } if (!o) { store.removeItem(BACKUP); return false; } for (const k of TOUCHED) { if (!(k in o)) continue; if (typeof o[k] === 'string') store.setItem(k, o[k]); else store.removeItem(k); } store.removeItem(BACKUP); return true; }

// ---- the scenes ----
const CAP = ['mint', 'lilac', 'amber'], SHAPE = ['circle', 'plus', 'waves', 'square', 'star', 'triangle'];
// What a watcher on KT Live doesn't need: buttons only a player would press.
const WATCH = {
  trail: 'header,#touch,#hint,#zone,#quest,.spore-here,#arrival .x,#arrival .row,#arrival h2,#spore-play .again{display:none!important}#arrival{bottom:12px!important}#entry{display:none!important}',
  angel: '.back,nav,header,.spore-here{display:none!important}', night: '#pauseB,.back,.spore-here{display:none!important}', backrooms: '#pad,#touchlook,#use,#menuBtn,.spore-here{display:none!important}',
};
const listing = (a, w = 'and') => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ` ${w} ` + a.at(-1);
export const SCENES = {
  trail: { title: 'Mushroom Trail', url: 'unreal/mushroom-trail/index.html?test', intro: 'We are walking the Mushroom Trail, a dark hall of glowing mushrooms that talk to each other in little pops. Three tall ones each carry a spore. We collect all three, then say their words back.',
    plans: [{ id: 'wrong', label: 'play a wrong tune on purpose, to see if the mushrooms notice', re: /\b(wrong|mistake|mess|break|trick|fail|backwards?)\b/i }],
    checks: ['All three tall mushrooms give up their spore', 'The first tune can be played back', 'The longer tune can be played back', 'The mushroom network wakes and its map opens'],
    progress: w => { const a = w.document.getElementById('app'), s = w.__spores; return `${a?.dataset.cues}|${a?.dataset.cueCount}|${s?.round}|${s?.turn}|${!!w.document.getElementById('spore-play')}`; }, stuckAfter: 45,
    async play(g) {
      await g.until(() => !g.$('#start').disabled, 60); g.$('#start').click(); await g.sleep(.6); g.$('#auto').click();
      g.tell('We are in a dark empty mall. Ahead is a path through knee-high glowing mushrooms, with three tall ones as high as our chest. Paper lanterns hang above it.', 'wow');
      let n = 0; const app = g.$('#app'), line = ['I touched the tall mint one. It said three slow pops and drew a double wave in light, and its spore flew to us. The small mint ones answered it.', 'The lilac one talks in pairs, pop pop, pop pop. It drew a diamond inside a diamond. That is two spores.', 'The amber one chatters really fast. That is all three spores! Ahead is a lounge with a night view of Tokyo.'];
      while (!g.$('#spore-play')) { await g.sleep(.25); const c = +app.dataset.cues; if (c > n) { g.beat(`Heard the ${CAP[n]} cap`); g.tell(line[n], ['happy', 'wow', 'happy'][n]); n = c; } if (g.ran() > 120) { g.check(0, false, `${n} of 3 after two minutes`); return g.beat('The trail took more than two minutes, so the run stopped', true); } }
      g.check(0, true);
      const S = () => g.win.__spores; let misses = 0;
      for (let round = 0; round < 2; round++) for (;;) {
        await g.until(() => S().turn && S().round === round, 40); const tune = S().tune, names = listing(tune.map(i => CAP[i]));
        const say = await g.ask(`${misses ? 'That was not it. ' : ''}The mushrooms sang: ${names}. Say those colours back to me in order and I will press them.`, answer('caps', tune.length), 20);
        let press = say ?? tune; if (g.plan === 'wrong' && round === 0 && !misses) { press = [...tune].reverse(); if (press.every((v, k) => v === tune[k])) press = tune.map(i => (i + 1) % 3); g.beat(`Pressed ${listing(press.map(i => CAP[i]))} on purpose, as KT planned`); } else if (say) g.beat(`Played back ${listing(say.map(i => CAP[i]))}`); else g.helped('pressed the notes');
        for (const i of press) { g.$(`#spore-play .pads button:nth-child(${i + 1})`)?.click(); await g.sleep(.35); }
        await g.sleep(.6); if (g.plan === 'wrong' && round === 0 && !misses && !press.every((v, k) => v === tune[k])) g.beat(S().round > 0 || g.$('button.spore-open') ? 'Bug: the mushrooms took a wrong tune' : 'Her plan worked: the mushrooms would not take a wrong tune', S().round > 0); if (press.every((v, k) => v === tune[k])) { g.check(1 + round, true); g.tell(round ? 'Yes! Glowing roots are racing up the screen, and all the lights of Tokyo just turned mint, lilac and amber.' : 'Yes, they answered you! Now they want a longer one.', round ? 'laugh' : 'happy'); misses = 0; break; }
        g.beat('Wrong notes', true); g.face('pout'); if (++misses > 1) { await g.until(() => S().turn, 30); for (const i of S().tune) { g.$(`#spore-play .pads button:nth-child(${i + 1})`)?.click(); await g.sleep(.35); } await g.sleep(.8); g.check(1 + round, S().round > round || !!g.$('button.spore-open'), 'after the autopilot played it'); g.beat('The autopilot helped with this tune', true); misses = 0; break; }
      }
      await g.until(() => g.$('button.spore-open'), 12); g.beat('Woke the mushroom network'); await g.sleep(4); g.$('button.spore-open').click(); await g.sleep(1.5); g.check(3, !!g.$('#spore-map')?.open, g.$('#spore-map') ? '' : 'no map dialog');
      g.tell('A map opened. The mushrooms now connect thirty-three places, and we can jump to any one we unlock. Trail, Tokyo and home are glowing.', 'wow'); await g.sleep(9);
    } },
  angel: { title: 'The Angel Machine', url: 'angel-machine.html?test', intro: 'We found the Angel Machine: an angel locked in a metal box behind stained glass. Eight locks. You match shapes to free it.',
    plans: [{ id: 'wrong', label: 'ring the wrong shapes on purpose, to see what the glass does', re: /\b(wrong|mistake|mess|break|trick|fail)\b/i }],
    checks: ['The window opens and the first lock can be played', 'The right shapes break lock 1', 'The right shapes break lock 2'],
    progress: w => { try { const a = w.__angel(); return JSON.stringify([a.seq, a.locked, a.state, a.rings]); } catch { return ''; } },
    async play(g) {
      await g.until(() => g.win.__angel && !g.$('#load'), 60); g.$('#stage').scrollIntoView({ block: 'start' }); await g.sleep(1.5);
      g.tell('It is a stained glass window with a gold halo, and a closed eye with wings. Red rings of light are turning around it, holding it shut.', 'wow'); await g.sleep(5); g.$('#introGo')?.click(); g.beat('Started breaking the seal');
      const A = () => g.win.__angel(), open = () => A().locked.flatMap((l, i) => l ? [] : [i]); g.check(0, A().state === 'play' && open().length > 0, `state ${A().state}`);
      const set = async (i, v) => { for (let k = 0; k < 8 && A().seq[i] !== v; k++) { g.$(`.key[data-i="${i}"]`).click(); await g.sleep(.16); } };
      for (let lock = 1; lock <= 2; lock++) {
        const want = open().map(i => A().target[i]), n = want.length; let tries = 0, left = open();
        while (A().state === 'play') {
          const aim = left.map(i => A().target[i]); const say = await g.ask(`${tries ? 'Some glass went red. ' : `Lock ${lock}. `}Gold sand on ${left.length} panes makes ${listing(aim.map(v => SHAPE[v]))}. Say those shapes back in order and I will tune the glass.`, answer('shapes', aim.length), 20);
          const prank = g.plan === 'wrong' && lock === 1 && !tries; const pick = prank ? aim.map(v => (v + 1) % SHAPE.length) : say ?? aim; if (prank) g.beat('Rang the wrong shapes on purpose, as KT planned'); else if (say) g.beat(`Called ${listing(say.map(v => SHAPE[v]))}`); else g.helped('matched the shapes');
          for (let k = 0; k < left.length; k++) await set(left[k], Math.min(pick[k], g.win.document.querySelectorAll('.key').length)); await g.sleep(.8); g.$('#ring').click(); await g.sleep(n * .09 + 1.4);
          left = open().filter(i => A().seq[i] !== A().target[i]); if (prank) g.beat(!left.length ? 'Bug: the glass took the wrong shapes' : 'Her plan worked: the wrong shapes did not break the lock', !left.length);
          if (A().state === 'caught') { g.beat('The W4TCHERS heard us', true); g.tell('Oh no. The watchers heard us and an alarm went off. We can try again.', 'sad'); await g.sleep(4); g.$('#cardA').click(); await g.sleep(1); left = open().filter(i => A().seq[i] !== A().target[i]); for (const i of left) await set(i, A().target[i]); g.beat('The autopilot fixed the last panes', true); g.$('#ring').click(); await g.sleep(2); }
          else if (left.length) { g.beat(`${left.length} pane${left.length > 1 ? 's' : ''} rang wrong`, true); g.face('pout'); if (++tries > 1) { for (const i of left) await set(i, A().target[i]); g.beat('The autopilot fixed the last panes', true); g.$('#ring').click(); await g.sleep(2); } }
        }
        g.check(lock, true); g.beat(`Broke lock ${lock}`); g.tell(lock === 1 ? 'The whole window lit up! One red ring shattered, the halo is glowing, and it is playing a little song made from your shapes.' : 'Second lock broken! The glass is blazing and the fountain came back on. Six to go.', 'laugh');
        await g.sleep(9); if (lock === 1) { g.$('#cardA')?.click(); await g.sleep(1); }
      }
    } },
  night: { title: 'The Night Run', url: 'reaper-chase.html?test', intro: 'This is the Night Run. I drive, you are beside me. When you shout flash, I hit the high beams.',
    plans: [{ id: 'miss', label: 'let one camera through on purpose, to see what it does to us', re: /\b(miss|skip|let (one|it|a camera)|through|ignore|spotted|don'?t flash)\b/i }],
    checks: ['All six cameras can be blinded', 'The Reaper can be driven back in the chase', 'The Reaper can be hit four times in the tunnel', 'The Night Run can be won'],
    progress: w => { try { const s = w.__chase(); return [s.mode, s.act, s.cams, s.hits, s.cine, s.passes, s.hearts, Math.round(s.eta), Math.round(s.x), Math.round(s.rz), Math.round(s.gap * 10), Math.round(s.fuel * 10)].join('|'); } catch { return ''; } },
    async play(g) {
      await g.until(() => g.win.__chase, 60); await g.sleep(1.5); g.$('#go').click(); const C = g.win.__chase;
      g.rule('It is raining and the city is all purple neon. Six watcher cameras hang over the road. Every time I say camera, shout flash and I will blind it with the high beams.', 'happy');
      let was = C(), held = 0, aimed = 0, calledAt = 0, crash = 0, t0 = g.ran(), result = '', calls1 = 0, cue = null, dive = null, letting = 0, let1 = false; const told = new Set(), once = (k, ...a) => { if (!told.has(k)) { told.add(k); g.tell(...a); } };
      const off = g.onWords(t => { if (calls(t)) calledAt = g.ran(); });
      try { while (g.ran() - t0 < 235) {
        await g.sleep(.05); const s = C(), t = g.ran();
        if (s.mode === 'lost' || s.hearts < was.hearts) { if (s.mode === 'lost' && was.mode !== 'lost') { crash++; g.beat(`Lost in act ${s.act}`, true); g.tell('We crashed! The screen went dark. Trying that part again.', 'sad'); await g.sleep(3.5); g.$('#endRow .main, #endRow button')?.click(); } else if (s.mode === 'play') { g.beat(`Took a hit in act ${s.act}, ${s.hearts} of 3 hearts left`, true); g.tell('Ouch, we got hit! The whole car shook.', 'sad'); } }
        if (s.mode === 'won') { g.check(3, true); g.beat('Finished the Night Run'); break; }
        if (s.mode === 'play') {
          // Act 1: she can't see the cameras, so each one is called out the moment it shows up far down the road, about
          // five seconds before it's in reach. Her "flash" counts only once she has heard that cue (the bridge may hold it
          // back a few seconds); then the beams fire as soon as the camera locks on. Without her call the autopilot fires
          // just before the camera slips past. A camera that gets by, or a restarted act, gets a fresh cue.
          if (s.act === 1) { if (s.cams < was.cams || was.act !== 1) cue = null; if (cue?.item.sent && !cue.heard) cue.heard = t;
            const x = C.camX(); if (x !== null) { C.steer(x); const n = s.cams + 1; if (n <= 6 && (cue?.n !== n || (t - cue.at > 7 * g.slow() && s.target === null))) { const side = x - s.x < -1 ? 'on the left' : x - s.x > 1 ? 'on the right' : 'dead ahead', skip = g.plan === 'miss' && n === 2 && !let1; cue = { n, at: t, heard: 0, item: g.cue(skip ? `${result}Camera ${n} ${side}. We are letting this one through, like you planned. Hold on!` : `${result}Camera ${n} ${side}! Say flash!`, 'wow') }; result = ''; } }
            if (was.eta - s.eta > 1.5) g.beat(`A camera spotted us: the Reaper's clock dropped ${Math.round(was.eta - s.eta)} s`, g.plan !== 'miss' || s.cams !== 1);
            if (g.plan === 'miss' && s.cams === 1 && !let1) { if (s.target !== null) letting = 1; else if (letting) { let1 = true; letting = 0; g.beat('Let camera 2 slip past, as KT planned'); } aimed = 0; } else
            if (s.target !== null) { aimed ||= t; const by = !!(cue?.n === s.cams + 1 && cue.heard && calledAt >= cue.heard); if (by || t - aimed > 1.9 * g.slow()) { const before = s.cams, heard = !!cue?.heard; C.fire(); await g.sleep(.1); if (C().cams > before) { calls1 += by ? 1 : 0; g.beat(`Camera ${before + 1} blinded${by ? ', on her call' : ', by the autopilot'}`); result = by ? (before === 0 ? 'You got it! Sparks everywhere. ' : 'Got it! ') : heard ? 'Too slow for us, so I hit that one. ' : 'That one came up fast, so I hit it. '; if (before === 5) { g.tell(by ? 'That was the last one! You got it!' : 'That was the last one.', 'laugh'); result = ''; } } aimed = 0; } } else aimed = 0; }
          if (s.act === 2) { C.boost(s.gap < .6 && s.fuel > .08); if (s.reaper === 'strike' || s.reaper === 'swoop') { if (!dive) dive = { heard: 0, item: g.cue('It is diving at us! Say flash!', 'wow') }; if (dive.item.sent && !dive.heard) dive.heard = t; C.steer(s.rx); if (Math.abs(s.rx - s.x) < 1.4) { held ||= t; if ((dive.heard && calledAt >= dive.heard) || t - held > 1.6 * g.slow()) { C.fire(); held = 0; calledAt = 0; } } } else { held = 0; dive = null; if (was.reaper === 'strike' && s.reaper === 'retreat') { g.beat('Drove the Reaper back'); g.check(1, true); once('back', 'We blinded it and it flew off screaming! Keep going!', 'laugh'); } } once('run', 'It is right behind us, a drone like an angel, six wings made of blades and one red camera eye. I am flooring it!', 'wow'); }
          if (s.act === 3) { const z = C.zones(), bad = z.find(([x, w]) => Math.abs(s.x - x) < w / 2 + 1); if (bad) { const [x, w] = bad, d = w / 2 + 1.5, a = x - d, b = x + d; C.steer(a < -5.4 ? b : b > 5.4 ? a : Math.abs(s.x - a) < Math.abs(s.x - b) ? a : b); } else if (!z.length) { C.steer(s.rx); if (s.reaper === 'front' && Math.abs(s.rx - s.x) < 1.4) C.fire(); } once('tunnel', 'We are in a tunnel and it is flying in front of us now. Red marks on the road show where its wings cut.', 'wow'); if (s.hits > was.hits) { g.beat(`Hit the Reaper, ${s.hits} of 4`); if (s.hits >= 4) g.check(2, true); if (s.hits === 1) g.tell('It burst into white moths and came back, and some of its red lights turned gold! I think it remembers something.', 'wow'); } }
          if (s.act === 4) { C.steer(s.rx); C.hold(true); once('lot', 'There is the mall! The Reaper is a giant now, hovering over the parking lot. The watchers reprogrammed it, so I am holding the beams on it to turn it back.', 'wow'); }
        } else if (s.mode === 'cine' && s.act === 1 && s.cams >= 6) { if (!told.has('dark')) { g.beat(`All six cameras blinded, ${calls1} on her call`); g.check(0, true); } once('dark', 'All the cameras are dead. Wait. The street lights are going out one by one, and something is dropping out of the sky behind us.', 'wow'); }
        was = s;
      } } finally { off(); try { C.hold(false); C.boost(false); } catch {} }
      if (C().mode !== 'won') g.beat(`Time ran out in act ${C().act}`, true); else g.tell('Its lights turned from red to mint! It was a captured angel, and now it is on our side. The mall doors just opened for us.', 'laugh'); await g.sleep(7);
    } },
  // The newest place (19 Dec): she walks it for real with the keys, so walls, the Watcher and dead ends are hers to find.
  backrooms: { title: 'The Backrooms', url: 'backrooms.html?debug&from=shibuya', intro: 'We leaned into a wall in Shibuya until we fell through it. Now we are in the Backrooms: endless rooms. We look for receipts, and they point to an EXIT.',
    plans: [{ id: 'exit', label: 'run straight for an EXIT without any receipts', re: /\b(exit|way out|straight out|skip (the )?receipts|no receipts)\b/i }, { id: 'watcher', label: 'let the Watcher catch us once, to see what happens', re: /\b(watcher|caught|catch|stare|chase|monster|scary)\b/i }],
    checks: ['Stepping in builds rooms around you', 'Three receipts can be found and read', 'With three receipts the compass appears', 'An EXIT can be reached and opened', 'The EXIT card names a real place to go'],
    progress: w => { const b = w.__br; if (!b) return ''; const open = [...w.document.querySelectorAll('.card')].filter(c => !c.hidden).map(c => c.id).join(); return `${Math.round(b.me.x)}|${Math.round(b.me.z)}|${b.st().receipts.length}|${b.st().level}|${open}`; },
    async play(g) {
      await g.until(() => g.win.__br && g.$('#start'), 90); await g.sleep(1); g.$('#start').click(); await g.sleep(1.5);
      const R = () => g.win.__br, card = id => !g.$('#' + id)?.hidden, keys = () => R().keys;
      g.check(0, R().chunks() >= 9, `${R().chunks()} chunks of rooms`); g.beat('Fell through into Level 0');
      g.tell('It is a maze of yellow wallpaper and wet carpet, with fluorescent lights buzzing. It goes on forever. The card says: find an EXIT.', 'wow');
      let caught = 0, carried = 0, carriedR = 0, wasDark = false; const read = new Set(), seen = new Set();
      // What she'd notice on the way: the notes (read aloud), the things left behind, and the lights going out.
      const SEE = { chair: 'An office chair in the middle of the room, still turning slowly. Nobody is in it.', sign: 'A yellow wet floor sign, standing on dry carpet.', cart: 'A shopping cart, empty, pushed against nothing.', bags: 'Three shopping bags on the floor, like someone put them down to tie a shoe.', vending: 'A vending machine glowing blue. The glow keeps skipping.', phone: 'A phone on the carpet with a red light blinking. It just started ringing!' };
      const notice = async () => { const b = R();
        if (b.dark?.() && !wasDark) g.once('blink', 'The lights all went out for a second! When they came back on, it was closer. It moves in the dark.', 'wow'); wasDark = !!b.dark?.();
        const p = (b.props?.() || []).find(p => !seen.has(p.kind) && Math.hypot(p.x - b.me.x, p.z - b.me.z) < 5); if (p) { seen.add(p.kind); g.beat(`Passed a ${p.kind === 'bags' ? 'pile of shopping bags' : p.kind === 'sign' ? 'wet floor sign' : p.kind === 'vending' ? 'vending machine' : p.kind}`); g.tell(SEE[p.kind], 'wow'); }
        const n = b.near(); if (n?.kind === 'note' && !read.has(n.id)) { read.add(n.id); keys().clear(); press(); await g.sleep(.5); if (card('noteCard')) { g.beat(`Read note ${read.size}`); g.tell(`A note taped to a sign stand. It says: ${g.$('#nText').textContent}`, 'wow'); await g.sleep(3); g.$('#noteCard [data-close]')?.click(); await g.sleep(.4); } return true; }
        return false; };
      const nearestOf = kind => { const b = R(), st = b.st(), B = b.B, cx = Math.floor(b.me.x / B.SPAN), cz = Math.floor(b.me.z / B.SPAN); let best = null, bd = 1e9;
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (const it of B.itemsOf(st.seed, st.level, cx + i, cz + j)) if (it.kind === kind && !(kind === 'receipt' && st.receipts.includes(it.id))) { const d = Math.hypot(it.x - b.me.x, it.z - b.me.z); if (d < bd) { bd = d; best = it; } }
        return best; };
      const wake = async () => { caught++; keys().clear(); g.beat(g.plan === 'watcher' && caught === 1 ? 'Let the Watcher catch us, as KT planned; we woke up and went back in' : 'The Watcher caught us; we woke up and went back in'); g.tell(caught > 1 ? 'It got us again! I looked away for too long.' : 'Something tall was right behind us. Everything went black and the words came up: It found you. We are going back in.', 'sad'); await g.sleep(3); g.$('#again')?.click(); await g.sleep(1.5); };
      // Plan a route through the rooms the way a player reads a maze: cell to cell through the gaps in the walls, around
      // pillars and doors. Built from the same rules the game builds its rooms from, so it sees no more than a map would.
      function route(from, it) {
        const b = R(), B = b.B, st = b.st(), C = B.CELL, cell = v => Math.floor(v / C), sx = cell(from.x), sz = cell(from.z), tx = cell(it.x), tz = cell(it.z);
        const wall = new Set(), solid = new Set(), K = (x, z) => x + ',' + z, c0x = Math.floor(Math.min(sx, tx) / B.CHUNK) - 1, c1x = Math.floor(Math.max(sx, tx) / B.CHUNK) + 1, c0z = Math.floor(Math.min(sz, tz) / B.CHUNK) - 1, c1z = Math.floor(Math.max(sz, tz) / B.CHUNK) + 1;
        for (let cx = c0x; cx <= c1x; cx++) for (let cz = c0z; cz <= c1z; cz++) {
          for (const [x0, z0, x1, z1] of B.wallsOf(st.seed, st.level, cx, cz)) wall.add((z0 === z1 ? 'n' : 'w') + K(cell(x0 + .1), cell(z0 + .1)));
          for (const [x, z] of B.pillarsOf(st.seed, st.level, cx, cz)) solid.add(K(cell(x), cell(z)));
          for (const o of B.itemsOf(st.seed, st.level, cx, cz)) if (o.kind !== 'receipt') solid.add(K(cell(o.x), cell(o.z)));
          for (const o of B.propsOf?.(st.seed, st.level, cx, cz) || []) if (o.kind !== 'phone') solid.add(K(cell(o.x), cell(o.z)));
        }
        const open = (x, z, dx, dz) => dz === -1 ? !wall.has('n' + K(x, z)) : dz === 1 ? !wall.has('n' + K(x, z + 1)) : dx === -1 ? !wall.has('w' + K(x, z)) : !wall.has('w' + K(x + 1, z));
        const prev = new Map([[K(sx, sz), null]]), q = [[sx, sz]];
        for (let h = 0; h < q.length && !prev.has(K(tx, tz)); h++) { const [x, z] = q[h]; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, k = K(nx, nz);
          if (prev.has(k) || nx < c0x * B.CHUNK || nx >= (c1x + 1) * B.CHUNK || nz < c0z * B.CHUNK || nz >= (c1z + 1) * B.CHUNK || !open(x, z, dx, dz) || (solid.has(k) && k !== K(tx, tz))) continue; prev.set(k, [x, z]); q.push([nx, nz]); } }
        if (!prev.has(K(tx, tz))) return null;
        const path = []; for (let c = [tx, tz]; c; c = prev.get(K(...c))) path.unshift(c);
        const pts = path.slice(1, -1).map(([x, z]) => ({ x: x * C + C / 2, z: z * C + C / 2 })), last = path.at(-2);
        // a door or stairs stands in the middle of its cell: stop beside it, on the side we came from
        pts.push(it.kind === 'receipt' || !last ? { x: it.x, z: it.z } : { x: it.x + (last[0] - tx) * 1.6, z: it.z + (last[1] - tz) * 1.6 });
        return pts;
      }
      // Walk it with the keys, the way a player does. If she stops getting closer she plans again from where she is;
      // when the rooms win for too long the autopilot carries her, and the notes say so (a tester should see that).
      async function reach(kind, limit) {
        let it = nearestOf(kind); if (!it) { g.beat(`No ${kind} anywhere near`, true); return null; }
        const t0 = g.ran(); let pts = route(R().me, it), best = 1e9, bestAt = t0, replans = 0;
        if (!pts) g.beat(`No way through the rooms to the ${kind} from here`, true);
        try { for (;;) {
          await g.sleep(.1); if (card('caughtCard')) { await wake(); it = nearestOf(kind); if (!it) return null; pts = route(R().me, it); best = 1e9; bestAt = g.ran(); continue; }
          const b = R(), t = g.ran();
          if (b.near()?.id === it.id) return it;
          if (await notice()) { bestAt = g.ran(); continue; }
          const w = b.watcher; if (w.on && Math.hypot(w.x - b.me.x, w.z - b.me.z) < 10 && !(g.plan === 'watcher' && !caught)) { b.look(Math.atan2(-(w.x - b.me.x), -(w.z - b.me.z))); keys().clear(); keys().add('KeyS'); g.once('watcher', 'Something tall is close, I think through the wall. It comes faster when we look away, so I am backing off and staring right at it.', 'wow'); await g.sleep(.6); pts = route(R().me, it); bestAt = g.ran(); continue; }
          while (pts?.length > 1 && Math.hypot(pts[0].x - b.me.x, pts[0].z - b.me.z) < .7) pts.shift();
          const aim = pts?.[0] || it, dx = aim.x - b.me.x, dz = aim.z - b.me.z, d = Math.hypot(dx, dz) + (pts ? pts.length * B_CELL : 0);
          if (d < best - .3) { best = d; bestAt = t; }
          if (t - bestAt > 2.5) { pts = route(b.me, it); replans++; best = 1e9; bestAt = t; }
          b.look(Math.atan2(-dx, -dz)); keys().add('KeyW');
          if (t - t0 > limit * g.slow()) { keys().clear(); b.place(it.x + (kind === 'receipt' ? .4 : 0), it.z + (kind === 'receipt' ? 0 : 1.6)); await g.sleep(.3); carried++; g.helped(`carried us to the ${kind}: the rooms won after ${Math.round(limit * g.slow())} s`); return R().near()?.kind === kind ? R().near() : null; }
        } } finally { keys().clear(); if (replans > 2) g.beat(`Took ${replans} wrong turns on the way to the ${kind}`); }
      }
      const B_CELL = R().B.CELL;
      const press = () => { const u = g.$('#use'); if (u && !u.hidden && u.offsetParent) u.click(); else R().use(); };
      if (g.plan === 'exit') { g.tell('Your plan: skip the receipts and look for an EXIT anyway. Let us see if the rooms let us out.', 'wow'); const ex = await reach('exit', 60); if (ex) { press(); await g.sleep(.8); } g.beat(card('exitCard') ? 'An EXIT opened with no receipts at all' : ex ? 'Reached an EXIT with no receipts, and it stayed shut' : 'Found no EXIT without the receipts'); if (card('exitCard')) { g.check(3, true, 'with no receipts'); g.$('#exitCard [data-close]')?.click(); await g.sleep(.5); } }
      for (let k = 0; k < 3; k++) {
        const it = await reach('receipt', 30); if (!it) break; press(); await g.sleep(.5);
        if (!card('receipt')) { g.beat('A receipt was in reach but no card opened', true); continue; }
        const items = [...g.win.document.querySelectorAll('#rItems li span:first-child')].map(x => x.textContent.toLowerCase());
        g.beat(`Picked up receipt ${k + 1}`); g.tell(`A receipt on the carpet, from ${g.$('#rStore').textContent}, printed at ${g.$('#rTime').textContent}, with seconds past 59. It says ${listing(items)}. Total ${g.$('#rTotal').textContent}.`, ['wow', 'laugh', 'happy'][k]);
        await g.sleep(3.5); g.$('#receipt [data-close]')?.click(); await g.sleep(.4);
      }
      carriedR = carried; const have = R().B.receiptsHere(R().st(), R().st().level); g.check(1, have >= 3, `${have} on this level${carriedR ? `, autopilot carried us to ${carriedR}` : ''}`);
      await g.sleep(.5); g.check(2, have < 3 ? false : !g.$('#compass').hidden, have < 3 ? 'not enough receipts' : '');
      if (have >= 3) g.tell('Three receipts. A little arrow just lit up: the receipts point to the way out.', 'happy');
      const ex = await reach('exit', 45); if (ex) { press(); await g.sleep(.8); }
      g.check(3, card('exitCard'), !ex ? 'never got there' : carried > carriedR ? 'autopilot carried us there' : '');
      const where = g.$('#exitWhere')?.textContent?.trim(); g.check(4, card('exitCard') && !!where && /a=/.test(g.$('#exitGo')?.href || ''), where || '');
      if (card('exitCard')) { g.beat(`Found an EXIT to ${where}`); g.tell(`An EXIT! The door opens on daylight that is the wrong colour, and on the other side is ${where}.`, 'laugh'); await g.sleep(6); }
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
    return { get win() { return win(); }, get plan() { return r.plan; }, $: s => win().document.querySelector(s), ran: () => (performance.now() - r.t0) / 1000,
      sleep: s => new Promise((ok, no) => setTimeout(() => { try { alive(); ok(); } catch (e) { no(e); } }, s * 1000)),
      async until(f, s) { const end = performance.now() + s * 1000; for (;;) { alive(); let v; try { v = f(); } catch {} if (v) return v; if (performance.now() > end) throw Error('The game did not respond in time'); await new Promise(k => setTimeout(k, 100)); } },
      face: feel, helped: t => { r.helped++; log('game', r.voice ? `No clear answer, so the autopilot ${t}` : `The autopilot ${t}`, r.voice); }, beat: (t, flag) => log('game', t, flag), onWords(f) { r.ears.add(f); return () => r.ears.delete(f); },
      tell(t, f) { if (f) feel(f, 6); return r.teller.add(t); }, cue(t, f) { if (f) feel(f, 3); return r.teller.add(t, { urgent: true, ttl: 4500 }); }, rule(t, f) { if (f) feel(f, 6); return r.teller.add(t, { must: true }); },
      // A slow device runs game time slower than the clock (most scenes step at most 50 ms a frame); give it that much longer.
      slow() { const p = r.probe?.stats(); return p?.frames > 30 ? Math.min(3, Math.max(1, p.p50 / 50)) : 1; }, once(k, t, f) { if (r.told.has(k)) return; r.told.add(k); this.tell(t, f); },
      // A checklist line: the first result stands, except that a later pass can't undo a failure already written down.
      check(i, ok, info = '') { if (r.checks[i]) return; const c = r.checks[i] = { ok: !!ok, info, t: stamp(), steps: steps(r) }; log('game', `${ok ? 'Check passed' : 'Check FAILED'}: ${r.scene.checks[i]}${info ? ` (${info})` : ''}`, !ok); if (!ok && r.probe) r.shots.push(r.probe.shot().then(x => { c.shot = x; })); },
      async ask(t, parse, s) { if (!r.voice) { log('told', t); await this.sleep(1.2); return null; }
        r.dog?.pause(true); const item = r.teller.add(t, { must: true }); await this.until(() => item.sent, 30); r.askedAt = r.notes.length; let got = null; const off = this.onWords(x => { got = parse(x) ?? got; }); const end = performance.now() + s * 1000;
        try { while (performance.now() < end) { await this.sleep(.15); if (got && !voice.speaking()) return got; } return got; } finally { off(); r.dog?.pause(false); } } };
  }
  async function begin(id, withVoice) {
    const scene = SCENES[id]; if (run || !scene) return; run = { id, scene, voice: withVoice, t0: performance.now(), notes: [], ears: new Set(), said: '', line: null, lineAt: 0, over: false, teller: null, told: new Set(), checks: {}, events: [], helped: 0, shots: [] }; const r = run; let watch = 0;
    r.teller = createTeller({ send: t => r.voice ? talk.say(t) : ($('caption').textContent = `Game: ${t}`, host?.game?.(t), true), speaking: () => r.voice && voice.speaking(), gap: withVoice ? 6200 : 3200 });
    $('log').replaceChildren(); $('caption').textContent = ''; document.body.dataset.mode = 'playing'; if (!STAGE) document.querySelector('.stage').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('now').textContent = scene.title; setAside(localStorage); try { sessionStorage.removeItem('angel-intro'); localStorage.setItem('angel-tips', 'off'); } catch {}
    const g = kit(r); let why = 'finished';
    try {
      if (withVoice) { status('Calling KT…'); voice ??= createVoiceDrive(); let live = 0, failed = ''; talk = createHaruTalk({ voice, onText, onState(s, m) { if (!live && ['busy', 'error', 'ended', 'closed'].includes(s)) { failed ||= s === 'busy' ? 'KT is talking with someone else' : 'KT’s voice isn’t answering'; return; } if (s === 'live') { live = 1; r.knows = m?.mode === 'play'; } else if (['busy', 'error', 'ended', 'closed'].includes(s)) { r.why ??= s === 'busy' ? 'KT is talking with someone else. Try again in a few minutes.' : s === 'error' ? m?.message || 'KT’s voice had a problem.' : m?.reason === 'time limit' ? 'That was the full five minutes.' : m?.reason === 'visitor' ? 'A visitor came to talk with KT, so the test stepped aside.' : 'KT’s voice disconnected.'; r.over = true; } } });
        await talk.start(url, { library: true, play: id }); const t0 = performance.now(); await g.until(() => live || failed || performance.now() - t0 > 30000, 40); r.t0 = performance.now();
        // No voice is no reason to be stuck: play on without it.
        if (!live) { const old = talk; talk = null; r.voice = withVoice = false; old.stop(); r.quiet = `${failed || 'KT’s voice isn’t answering'}, so she’s playing quietly.`; }
        else { status('KT is saying hello.'); feel('happy', 6); await g.sleep(3); await g.until(() => !voice.speaking() || g.ran() > 14, 16); } }
      status(withVoice ? 'KT is playing.' : r.quiet || 'Playing without her voice.'); r.teller.add(r.knows ? `Okay KT, we are in! ${scene.intro}` : `KT, will you play-test my video game Mall World? I am your eyes and hands. Tell me what you feel as we go. ${scene.intro}`, { must: true });
      frame.src = scene.url; $('poster').hidden = true; if (STAGE) lighten(); attach(r); await g.until(() => win0()?.document.readyState === 'complete' && win0().location.href !== 'about:blank', 60); if (withVoice) await g.until(() => r.teller.size === 0, 30);
      if (STAGE) { const s = win0().document.createElement('style'); s.textContent = WATCH[id]; win0().document.head.append(s); }
      // Soft locks: if what the scene reports hasn't changed for a while (and nobody is waiting on KT), write it down.
      r.dog = createWatchdog({ limit: () => (scene.stuckAfter || 25) * g.slow() });   // a slow device gets longer before it counts as stuck watch = setInterval(() => { let sig = ''; try { sig = scene.progress?.(win0()) ?? ''; } catch {} const idle = r.dog.see(sig); if (idle) found(r, { kind: 'stuck', text: `Nothing changed for ${Math.round(idle)} s after “${r.notes.findLast(n => n.who === 'game')?.text || 'the start'}”` }); }, 1000);
      // She picks her own test plan: what the part should do, and what she wants to try or break.
      const plans = scene.plans || [], asked = new URLSearchParams(location.search).get('plan');
      if (plans.length) { let pick = [...plans, STRAIGHT].some(p => p.id === asked) ? asked : null;
        if (!pick && withVoice) { pick = await g.ask(`Tester plan. This part should: ${listing(scene.checks.slice(0, 3).map(c => c.toLowerCase()))}. What do you want to test? We can play it straight, or ${listing(plans.map(p => p.label), 'or')}. You pick.`, x => pickPlan(plans, x), 16); if (!pick) g.helped('chose to play it straight'); }
        r.plan = pick || 'play'; const p = plans.find(x => x.id === r.plan); r.planLabel = p?.label || STRAIGHT.label; g.beat(`KT's plan: ${r.planLabel}`); if (p && withVoice) g.tell(`Okay, your plan: ${p.label}. Here we go!`, 'laugh'); }
      r.probe?.reset(); await scene.play(g); clearInterval(watch);
      if (withVoice) { await g.ask('That is the end of this part. Tester time: from one to five, how fun was it? From one to five, how clear was what to do? And what was the most confusing moment?', () => null, 18); r.verdictText = r.notes.slice(r.askedAt ?? r.notes.length).filter(n => n.who === 'kt').map(n => n.text).join(' '); r.scores = scores(r.verdictText) || undefined; for (let k = 0; k < 60 && voice.speaking(); k++) await g.sleep(.25); }   // let her finish, but a long goodbye is not an error
    } catch (e) { if (e !== STOP) { why = String(e?.message || e).slice(0, 160); log('game', why, true); } else why = r.why || 'Stopped.'; }
    clearInterval(watch); r.finished = why === 'finished'; r.why = why; r.perf = r.probe?.stats(); r.gpu = r.probe?.gpu();
    await Promise.race([Promise.all(r.shots), new Promise(ok => setTimeout(ok, 700))]); r.probe?.stop();   // screenshots still on their way
    r.over = true; talk?.stop(); talk = null; frame.src = 'about:blank'; $('poster').hidden = false; putBack(localStorage); document.body.dataset.mode = 'done'; feel(why === 'finished' ? 'wink' : 'shy', 8); status(why === 'finished' ? `That’s a wrap on ${scene.title}.` : why); report(r); run = null; host?.done?.({ finished: why === 'finished', why, qa: r.qa }); check();
  }
  // On KT Live the scene is laid out big and shrunk to fit, so it needn't be drawn at a phone's full sharpness.
  // The size is set before the scene's own code (a deferred module) reads it.
  function lighten() { const end = performance.now() + 8000, want = Math.min(devicePixelRatio || 1, 1.25); (function look() { const w = win0(); try { if (w && w.location.href !== 'about:blank' && w.document.documentElement) { if (!w.__light) Object.defineProperty(w, 'devicePixelRatio', { value: want, configurable: true }), w.__light = 1; if (w.document.readyState === 'complete') return; } } catch {} if (performance.now() < end) setTimeout(look, 4); })(); }
  const win0 = () => { try { return frame.contentWindow; } catch { return null; } };
  // The probe goes in as soon as the scene's page exists, before its own scripts run, so load errors are caught too.
  function attach(r) { const end = performance.now() + 20000; (function look() { if (r.over) return; const w = win0(); try { if (w && w.location.href !== 'about:blank' && w.document.documentElement && !w.__ktqa) { w.__ktqa = 1; r.probe = installProbe(w, { onEvent: e => found(r, e) }); return; } } catch {} if (performance.now() < end) setTimeout(look, 4); })(); }
  const steps = r => [`Open mall-world/${r.scene.url}`, ...r.notes.filter(n => n.who === 'game' && !n.flag).slice(-5).map(n => n.text)];
  function found(r, e) { if (r.over) return; e.t = stamp(); e.steps = steps(r); r.events.push(e); log('game', `Bug noted: ${e.text}${e.where ? ` (${e.where})` : ''}`, true); feel('shy', 4); if (r.probe) r.shots.push(r.probe.shot().then(x => { e.shot = x; })); }
  function report(r) {
    const bugs = findBugs({ ...r, said: r.notes.filter(n => n.who === 'kt' && n.text) }), v = r.qa = verdict(r, bugs), said = r.notes.filter(n => n.who === 'kt' && n.text);
    const env = { date: new Date().toLocaleString(), device: (navigator.userAgentData?.platform || navigator.platform || '') + (matchMedia('(pointer:coarse)').matches ? ' (touch)' : ''), viewport: `${innerWidth}×${innerHeight}`, dpr: +(devicePixelRatio || 1).toFixed(2), build: 'haru21', plan: r.planLabel || null };
    $('result').hidden = false;
    $('summary').textContent = `${v.pass ? 'PASS' : 'FAIL'} · ${v.passed} of ${v.of} checks · ${v.blocker} blocker, ${v.major} major, ${v.minor} minor, ${v.polish} polish${r.perf?.frames && !/swiftshader|llvmpipe|software/i.test(r.gpu || '') ? ` · ${r.perf.fps} fps` : ''}${r.scores ? ` · KT gave it ${r.scores.fun}/5 for fun${r.scores.clear ? `, ${r.scores.clear}/5 for clarity` : ''}` : ''}${r.helped ? ` · the autopilot stepped in ${r.helped} time${r.helped === 1 ? '' : 's'}` : ''}.`;
    $('summary').dataset.pass = v.pass;
    $('checks').replaceChildren(...r.scene.checks.map((c, i) => { const k = r.checks[i], li = document.createElement('li'); li.className = k ? (k.ok ? 'ok' : 'no') : 'skip'; li.textContent = `${k ? (k.ok ? '✓' : '✗') : '–'} ${c}${k?.info ? ` (${k.info})` : k ? '' : ' (not reached)'}`; return li; }));
    $('snags').replaceChildren(...bugs.map(b => { const li = document.createElement('li'), s = document.createElement('b'); s.textContent = b.sev.toUpperCase(); s.className = b.sev; li.append(s, ` ${b.at ? b.at + ' · ' : ''}${b.title}`); if (b.shot) { const im = new Image(); im.src = b.shot; im.alt = 'Screenshot at the moment it happened'; li.append(im); } return li; }));
    const md = reportMd(r, bugs, env), json = JSON.stringify({ scene: r.id, env: { ...env, gpu: r.gpu }, verdict: v, scores: r.scores || null, perf: r.perf || null, checks: r.scene.checks.map((c, i) => ({ check: c, ...(r.checks[i] || { ok: null }) })), bugs, notes: r.notes }, null, 1);
    const link = (id, body, type, name) => { const a = $(id); if (a.href.startsWith('blob:')) URL.revokeObjectURL(a.href); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; };
    link('save', md, 'text/markdown', `kt-test-${r.id}.md`); link('saveJson', json, 'application/json', `kt-test-${r.id}.json`);
    last = { id: r.id, gpu: r.gpu, verdict: v, bugs: bugs.map(({ shot, ...b }) => ({ ...b, shot: !!shot })), checks: r.checks, perf: r.perf, scores: r.scores, helped: r.helped, md, notes: r.notes };
  }
  let last = null;
  const ready = () => { for (const b of document.querySelectorAll('[data-scene]')) b.disabled = !!run || (up && !$('silent').checked && !$('consent').checked) || (!up && !$('silent').checked); };
  async function check() { if (run || STAGE) return; url = await haruEndpoint(); up = await haruOnline(url); $('online').textContent = up ? 'KT’s voice is online' : 'KT’s voice is offline'; document.body.classList.toggle('online', up); if (!up && !document.body.dataset.mode) status('Her voice runs on KT’s Mac mini and it isn’t answering. You can still watch a scene play without her voice.'); ready(); }
  for (const b of document.querySelectorAll('[data-scene]')) b.onclick = () => { $('result').hidden = true; begin(b.dataset.scene, up && !$('silent').checked).finally(ready); ready(); };
  $('consent').onchange = $('silent').onchange = ready; $('stop').onclick = () => { if (run) { run.why = 'Stopped.'; run.over = true; } };
  addEventListener('pagehide', () => { if (run) { talk?.stop(); putBack(localStorage); } });
  // The voice is made by KT Live, inside the visitor's tap, so phones let it play and her mouth follows it.
  if (STAGE) window.haruStage = { play(id, o) { host = o; if (o.voice) { voice = o.voice; url = o.url; } return begin(id, !!o.voice); }, stop() { if (run) { run.why = 'Stopped.'; run.over = true; } } };
  check(); setInterval(check, 45000); if (new URLSearchParams(location.search).has('test')) window.__haru = { get run() { return run; }, get last() { return last; }, begin };
}
