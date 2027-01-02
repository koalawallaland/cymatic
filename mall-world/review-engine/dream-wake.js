// dream-wake.js: the first minutes of the day, in KT's order (21 Dec 2026). You wake in the condo and it is mostly
// normal; the radio, the water purifier, the garden and your shoes come before Boba's walk (the chores themselves are
// tasks in dream-morning.js). This module owns what wraps them: the waking, the keys and the cut to the lobby, the
// street being slightly the wrong colour with a ringing in your ears, and the note on the floor when you get home.
// Wording marked [ph] is Claude's placeholder for Astra.
import * as T from 'three';

const CX = 870;
export const NOTE_KEY = 'mw-note-v1';
// KT, 21 Dec: the real quote only. Jung, Aion (1951), Collected Works vol. 9ii, para. 126 (trans. R. F. C. Hull).
export const NOTE = {
  line: 'The psychological rule says that when an inner situation is not made conscious, it happens outside, as fate.',
  cite: 'C. G. Jung, Aion (1951), Collected Works 9ii, ¶126',
};
export const NOTE_AT = [CX - 1.4, 2.9];
// KT, 23 Dec: this game is her interactive Red Book. In Limbo a second note has come in through the broken window. It was
// sent to us as one Jung quote, but it is two people: Jung wrote the first sentence, and Sheldon Kopp answered it in 1972.
export const NOTE2_KEY = 'mw-note2-v1', NOTE2_AT = [CX - 4.6, .6];
export const NOTE2 = [
  { line: 'Everything good is costly, and the development of the personality is one of the most costly of all things.', cite: 'C. G. Jung, commentary on The Secret of the Golden Flower (1929), trans. Cary F. Baynes' },
  { line: 'It will cost you your innocence, your illusions, your certainty.', cite: 'Sheldon B. Kopp, If You Meet the Buddha on the Road, Kill Him! (1972)' },
];
// KT, 1 Jan 2027: McKenna's lines, as a third note through the same window once the second is kept. Only the first is
// confirmed in a transcript; KT chose to keep the other two, credited as attributed (the first: organism.earth, Light of the Third Millennium).
export const NOTE3_KEY = 'mw-note3-v1';
export const NOTE3 = [
  { line: 'The current operating system [culture] is flawed. It actually has bugs in it that generate contradictions — contradictions such as: we’re cutting the Earth from beneath our own feet, we’re poisoning the atmosphere that we breathe. This is not intelligent behavior. This is a culture with a bug in its operating system that’s making it produce erratic, dysfunctional, malfunctional behavior. Time to call a tech! And who are the techs? The shamans are the techs.', cite: 'Terence McKenna, talk at the Whole Life Expo, Austin, Texas, 4 October 1997' },
  { line: 'The world which we perceive is a tiny fraction of the world which we can perceive, which is a tiny fraction of the perceivable world.', cite: 'Attributed to Terence McKenna (source not confirmed)' },
  { line: 'The entire universe is the womb of mind … and it is the task of human beings to lead the collectivity of humanity out of the labyrinth of matter, and into the realm of the imagination.', cite: 'Attributed to Terence McKenna (source not confirmed)' },
];
// KT, 21 Dec: what the mushrooms say when you look closely. KT's line, in their own voice; it is not credited to anyone,
// because no source for it as a McKenna (or Leary) quote could be found.
export const SHROOM_KEY = 'mw-shrooms-v1', SHROOM_LINE = 'There are others out there like you. Find them.';
const SHROOM_AT = [863.5 + .75, -2.7 + .45];
const AT = { maker: [863.5, -1.55], shelf: [863.5, -2.7], shoes: [CX - 5.5, 4.55] };   // the maker and shelf are condo-eco.js's

// How open the eyes are, t seconds after waking: open a little, blink, then open properly.
export function lidOpen(t) {
  const e = x => x * x * (3 - 2 * x), seg = (a, b, from, to) => from + (to - from) * e(Math.min(1, Math.max(0, (t - a) / (b - a))));
  if (t < .6) return 0;
  if (t < 1.4) return seg(.6, 1.4, 0, .35);
  if (t < 1.65) return seg(1.4, 1.65, .35, .05);
  return seg(1.65, 2.9, .05, 1);
}

export function mountWake({ scene, player, morning, pause, enter, getActive = () => true, storage = globalThis.localStorage }) {
  const css = document.createElement('style');
  css.textContent = `
  .wake-lid{position:fixed;left:0;right:0;height:51%;z-index:7;pointer-events:none;background:#07060a;will-change:transform}
  .wake-lid.top{top:0;box-shadow:0 18px 40px 20px #07060a}.wake-lid.bot{bottom:0;box-shadow:0 -18px 40px 20px #07060a}
  .wake-lid[hidden]{display:none}
  #wake-tint{position:fixed;inset:0;z-index:2;pointer-events:none;opacity:0;mix-blend-mode:soft-light;
    background:radial-gradient(ellipse at 50% -10%,rgb(196,146,255),rgba(255,150,206,.85) 55%,rgba(255,186,222,.6))}
  #wake-glitch{position:fixed;z-index:3;width:150px;height:64px;pointer-events:none;opacity:0;mix-blend-mode:screen;
    background:repeating-linear-gradient(0deg,rgba(0,255,236,.5) 0 2px,transparent 2px 6px);box-shadow:5px 0 0 rgba(255,60,200,.45),-4px 0 0 rgba(120,255,240,.3)}
  #wake-fade{position:fixed;inset:0;z-index:7;pointer-events:none;background:#07060a;opacity:0;transition:opacity 1.3s ease-out}
  #wake-keys{position:fixed;right:max(22px,env(safe-area-inset-right));bottom:calc(max(22px,env(safe-area-inset-bottom)) + 150px);z-index:8;pointer-events:none;width:76px;height:96px;opacity:0;transition:opacity .4s;transform-origin:50% 6px}
  #wake-keys.go{opacity:1;animation:wake-swing 1.4s ease-out}
  @keyframes wake-swing{0%{transform:translateY(-30px) rotate(-28deg)}35%{transform:translateY(0) rotate(18deg)}60%{transform:rotate(-9deg)}80%{transform:rotate(4deg)}100%{transform:rotate(0)}}
  @media (prefers-reduced-motion:reduce){#wake-keys.go{animation:none}}
  #wake-note{position:fixed;inset:0;z-index:20;display:grid;place-items:center;background:#07060acc;padding:16px}
  #wake-note[hidden]{display:none}
  #wake-note article{max-width:420px;width:100%;max-height:calc(100dvh - 32px);overflow:auto;background:#f3ede0;color:#2b2622;border-radius:4px;padding:28px 26px 20px;box-shadow:0 20px 60px #000a;transform:rotate(-1.2deg);
    font:19px/1.55 Georgia,'Iowan Old Style',serif}
  #wake-note p{margin:0 0 18px}#wake-note small{display:block;font:12px/1.4 ui-monospace,Menlo,monospace;color:#6b5f55;margin-bottom:18px}
  #wake-note p.answer{font-style:italic;color:#6b2f4a;margin-left:22px}#wake-note small.answer{margin-left:22px}
  #wake-note article.scorched{transform:rotate(1.4deg);background:radial-gradient(120% 90% at 0 0,#8a6a4a 0,#d9c7a6 7%,#f3ede0 20%)}
  #wake-note footer{position:sticky;bottom:-20px;margin:0 -26px -20px;padding:22px 26px 20px;background:linear-gradient(#f3ede000,#f3ede0 20px)}
  #wake-note button{min-height:44px;min-width:120px;border:1px solid #2b2622;background:transparent;color:#2b2622;border-radius:22px;font:15px ui-sans-serif,system-ui;cursor:pointer}`;
  document.head.append(css);
  const el = (tag, id, cls) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; document.body.append(e); return e; };
  const top = el('div', null, 'wake-lid top'), bot = el('div', null, 'wake-lid bot'); top.hidden = bot.hidden = true;
  const tint = el('div', 'wake-tint'), glitch = el('div', 'wake-glitch'), fade = el('div', 'wake-fade');
  const keys = el('div', 'wake-keys'); keys.setAttribute('aria-hidden', 'true');
  keys.innerHTML = '<svg viewBox="0 0 76 96" width="76" height="96"><circle cx="38" cy="14" r="11" fill="none" stroke="#e9dcc8" stroke-width="4"/><g fill="#d9c27a" stroke="#7a6a3a" stroke-width="1.5"><path d="M30 24h8v44h-8zM30 52h-7v5h7zM30 62h-5v4h5z"/><circle cx="34" cy="30" r="8"/></g><g fill="#c9ccd6" stroke="#5b5e6a" stroke-width="1.5" transform="rotate(16 38 14)"><path d="M41 24h7v40h-7zM48 50h6v5h-6z"/><rect x="38" y="22" width="13" height="12" rx="3"/></g></svg>';
  const card = el('div', 'wake-note'); card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', 'A note on the floor');
  card.innerHTML = `<article><div></div><footer><button type="button">Keep it</button></footer></article>`;
  const write = (lines, scorched, oneVoice) => {   // the first voice, then anyone answering it (oneVoice: one writer, no answers)
    card.querySelector('article').classList.toggle('scorched', !!scorched); card.setAttribute('aria-label', scorched ? 'A note from the broken window' : 'A note on the floor');
    card.querySelector('div').replaceChildren(...lines.flatMap(({ line, cite }, i) => [['p', line], ['small', cite]].map(([t, x]) => { const e = document.createElement(t); e.textContent = x; if (i && !oneVoice) e.className = 'answer'; return e; })));
  };

  // ---- The chores' props: shoes by the door, a knob on the water maker, a grow light over the shelf ----
  const mat = (c, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: .7, ...x });
  const shoes = new T.Group(); shoes.name = 'Shoes by the door'; shoes.position.set(AT.shoes[0], 0, AT.shoes[1]); scene.add(shoes);
  for (const s of [-1, 1]) { const g = new T.Group(); g.position.set(s * .07, 0, 0); g.rotation.y = s * .12; shoes.add(g);
    const sole = new T.Mesh(new T.BoxGeometry(.1, .025, .27), mat('#efe9e2')); sole.position.y = .013; g.add(sole);
    const up = new T.Mesh(new T.BoxGeometry(.09, .06, .2), mat('#b8a6d8')); up.position.set(0, .055, .03); g.add(up); }
  const knob = new T.Mesh(new T.CylinderGeometry(.035, .035, .03, 16), mat('#d0d6e2', { metalness: .4 })); knob.rotation.z = Math.PI / 2;
  knob.position.set(AT.maker[0] + .215, .36, AT.maker[1] + .12); scene.add(knob);
  const tick = new T.Mesh(new T.BoxGeometry(.008, .028, .006), mat('#3a3f4a')); tick.position.set(.017, 0, .02); knob.add(tick);
  const led = new T.Mesh(new T.SphereGeometry(.012, 8, 6), mat('#204050', { emissive: '#5fd0ff', emissiveIntensity: 0 })); led.position.set(AT.maker[0] + .21, .44, AT.maker[1] - .08); scene.add(led);
  const grow = new T.PointLight('#ff7ad9', 0, 2.6, 1.5); grow.position.set(AT.shelf[0] + .1, 1.55, AT.shelf[1]); scene.add(grow);
  const toggle = new T.Mesh(new T.BoxGeometry(.02, .07, .045), mat('#f4f1ea')); toggle.position.set(AT.shelf[0] + .26, 1.0, AT.shelf[1] + .72); scene.add(toggle);
  // ---- KT, 21 Dec: glowing mushrooms in the garden when you get back, as if they came up while you walked Boba ----
  // The cap is the same profile as the mushroom network's (dream-spores.js), so they read as the same family.
  const capG = new T.LatheGeometry([[0, 1], [.34, .94], [.66, .74], [.9, .42], [1, .08], [.96, -.02], [.6, .06], [0, .1]].map(([x, y]) => new T.Vector2(x, y)), 16);
  const stemG = new T.CylinderGeometry(.5, .7, 1, 8);
  const shrooms = new T.Group(); shrooms.name = 'Mushrooms in the garden'; shrooms.visible = false; scene.add(shrooms);
  const glowM = [['#7af7ff', '#2fd6e8'], ['#d7a6ff', '#a45cff'], ['#9dffb8', '#36e07a']].map(([c, e]) => new T.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 2.6, roughness: .4, side: T.DoubleSide }));
  const stemM = mat('#efe6f6', { emissive: '#b9a6ff', emissiveIntensity: .35 });
  // [x, y, z, size] on the shelf's three tiers (condo-eco.js: y .42, .92, 1.42) and two on the floor beside it.
  [[.08, .44, -.5, .09], [-.06, .44, -.38, .065], [.1, .94, .2, .085], [-.08, .94, .34, .06], [.05, 1.44, -.1, .075], [.55, 0, .55, .16], [.72, 0, .36, .11], [.62, 0, .78, .09], [.8, 0, .62, .07]].forEach(([x, y, z, w], i) => {
    const m = new T.Group(); m.position.set(AT.shelf[0] + x, y, AT.shelf[1] + z); shrooms.add(m);
    const stem = new T.Mesh(stemG, stemM); stem.scale.set(w * .32, w * 1.3, w * .32); stem.position.y = w * .65; m.add(stem);
    const cap = new T.Mesh(capG, glowM[i % 3]); cap.scale.set(w * .75, w * .55, w * .75); cap.position.y = w * 1.2; m.add(cap);
  });
  const shroomLight = new T.PointLight('#8ff0ff', 0, 3.4, 1.4); shroomLight.position.set(AT.shelf[0] + .7, .55, AT.shelf[1] + .5); scene.add(shroomLight);
  let shroomSeen = false, heard = false; try { heard = storage?.getItem(SHROOM_KEY) === '1'; } catch {}
  const listen = () => {
    heard = true; try { storage?.setItem(SHROOM_KEY, '1'); } catch {}
    morning.say(SHROOM_LINE, 8);
    const t = morning.sound.now; [330, 495, 660].forEach((hz, i) => morning.sound.tone(hz, t + .1 + i * .45, 2.6 - i * .4, .03, 'sine'));
    dispatchEvent(new CustomEvent('mallworld:mushrooms'));
  };
  // ---- The note ----
  const note = new T.Group(); note.name = 'A note on the floor'; note.position.set(NOTE_AT[0], 0, NOTE_AT[1]); note.visible = false; scene.add(note);
  const paper = new T.Mesh(new T.PlaneGeometry(.21, .28), mat('#f3ede0', { side: T.DoubleSide })); paper.rotation.set(-Math.PI / 2, 0, .5); paper.position.y = .012; note.add(paper);
  const fold = new T.Mesh(new T.PlaneGeometry(.18, .012), mat('#d8cfbe')); fold.rotation.set(-Math.PI / 2, 0, .5); fold.position.y = .014; note.add(fold);
  const halo = new T.Mesh(new T.TorusGeometry(.14, .014, 8, 24), new T.MeshStandardMaterial({ color: '#dcff87', emissive: '#dcff87', emissiveIntensity: .8 })); halo.rotation.x = Math.PI / 2; halo.position.y = .45; note.add(halo);

  const note2 = new T.Group(); note2.name = 'A note from the broken window'; note2.position.set(NOTE2_AT[0], 0, NOTE2_AT[1]); note2.visible = false; scene.add(note2);
  { const a = paper.clone(), b = fold.clone(), c = halo.clone(); a.rotation.z = b.rotation.z = -.8; c.material = halo.material.clone(); c.material.color.set('#ffb3e2'); c.material.emissive.set('#ff8fdc'); note2.add(a, b, c); note2.userData.halo = c; }
  const note3 = new T.Group(); note3.name = 'A third note from the broken window'; note3.position.set(NOTE2_AT[0] + .35, 0, NOTE2_AT[1] - .3); note3.visible = false; scene.add(note3);
  { const a = paper.clone(), b = fold.clone(), c = halo.clone(); a.rotation.z = b.rotation.z = .3; c.material = halo.material.clone(); c.material.color.set('#9fd8ff'); c.material.emissive.set('#7cc4ff'); note3.add(a, b, c); note3.userData.halo = c; }
  let read2 = false, read3 = false, which = 1; try { read2 = storage?.getItem(NOTE2_KEY) === '1'; read3 = storage?.getItem(NOTE3_KEY) === '1'; } catch {}
  let read = false; try { read = storage?.getItem(NOTE_KEY) === '1'; } catch {}
  let wakeT = -1, woke = false, wasActive = false, tintA = 0, glitchT = 4, glitchOn = 0, wasOut = false, cardOpen = false, resume = false;
  addEventListener('mallworld:task', e => {
    const id = e.detail?.id;
    if (id === 'purifier') { knob.rotation.x = -Math.PI / 2; led.material.emissiveIntensity = 1.4; }
    if (id === 'garden') { grow.intensity = 1.8; toggle.rotation.x = .5; }
    if (id === 'shoes') shoes.visible = false;
  });
  addEventListener('mallworld:leave', () => {
    fade.style.transition = 'none'; fade.style.opacity = 1;
    requestAnimationFrame(() => requestAnimationFrame(() => { fade.style.transition = ''; fade.style.opacity = 0; }));
    keys.classList.remove('go'); void keys.offsetWidth; keys.classList.add('go'); setTimeout(() => keys.classList.remove('go'), 1700);
  });
  const closeNote = () => {
    if (!cardOpen) return; cardOpen = false; card.hidden = true;
    if (which === 3) {
      read3 = true; note3.visible = false; try { storage?.setItem(NOTE3_KEY, '1'); } catch {}
      if (resume) enter(); morning.say('A third hand. This one came in through the window too.', 6); return;   // [ph] for Astra
    }
    if (which === 2) {
      read2 = true; note2.visible = false; try { storage?.setItem(NOTE2_KEY, '1'); } catch {}
      if (resume) enter(); morning.say('Two different hands. This one came in through the window.', 6); return;   // [ph] for Astra
    }
    read = true; note.visible = false;
    try { storage?.setItem(NOTE_KEY, '1'); } catch {}
    if (resume) enter(); morning.say('No name on it. The door was locked the whole time.', 6);   // [ph] for Astra
  };
  const openNote = (n = 1) => {
    if (cardOpen) return; cardOpen = true; which = n; write(n === 3 ? NOTE3 : n === 2 ? NOTE2 : [NOTE], n >= 2, n === 3); resume = getActive(); pause(); document.getElementById('intro')?.setAttribute('hidden', '');
    card.hidden = false; card.querySelector('button').focus({ preventScroll: true }); card.querySelector('article').scrollTop = 0;
  };
  card.querySelector('button').addEventListener('click', closeNote);
  // While a note is open its keys stay here: the E that closes one must not also pick up the next, a held E must not
  // close it unread, and the arrows scroll it instead of walking.
  addEventListener('keydown', e => {
    if (!cardOpen) return; e.stopPropagation();
    if (['Escape', 'e', 'E', 'Enter'].includes(e.key)) { e.preventDefault(); if (!e.repeat) closeNote(); }
  }, true);
  const note2Waiting = () => !read2 && morning.phase === 'limbo';
  const note3Waiting = () => read2 && !read3 && morning.phase === 'limbo';
  const noteWaiting = () => !read && morning.phase === 'day' && morning.done.includes('door') && !morning.walkStage;
  morning.hooks.push(({ dist, home }) => shrooms.visible && !heard && home && morning.phase === 'day' && dist(SHROOM_AT[0], SHROOM_AT[1]) < 1.3 ? { label: 'Look closer at the mushrooms', run: listen } : null);
  morning.hooks.push(({ dist, home }) => noteWaiting() && home && dist(NOTE_AT[0], NOTE_AT[1]) < 1.3 ? { label: 'Pick up the note', run: () => openNote() } : null);
  morning.hooks.push(({ dist, home }) => note2Waiting() && home && dist(NOTE2_AT[0], NOTE2_AT[1]) < 1.2 ? { label: 'Pick up the note', run: () => openNote(2) } : null);
  morning.hooks.push(({ dist, home }) => note3Waiting() && home && dist(note3.position.x, note3.position.z) < 1.2 ? { label: 'Pick up the third note', run: () => openNote(3) } : null);

  return {
    get woke() { return woke; }, get waking() { return wakeT >= 0; }, get tint() { return tintA; }, get noteShown() { return note.visible; }, get mushrooms() { return shrooms.visible; }, get mushroomsHeard() { return heard; }, listen, get noteRead() { return read; }, get noteOpen() { return cardOpen; }, get note2Shown() { return note2.visible; }, get note2Read() { return read2; }, get note3Shown() { return note3.visible; }, get note3Read() { return read3; },
    openNote, closeNote,
    update(dt, active, quiet) {
      // Wake up the first time the game starts on a fresh morning.
      if (active && !wasActive && !woke && morning.phase === 'day' && !morning.done.length) { woke = true; wakeT = 0; top.hidden = bot.hidden = false; morning.say('Morning. The light is a little wrong at the edges, and then it isn’t.', 5); }   // [ph]
      wasActive = active;
      if (wakeT >= 0) {
        wakeT += dt; const o = quiet ? Math.min(1, wakeT / 1.2) : lidOpen(wakeT);
        if (quiet) { top.style.transform = bot.style.transform = ''; top.style.opacity = bot.style.opacity = String(1 - o); }
        else { top.style.opacity = bot.style.opacity = ''; top.style.transform = `translateY(${-o * 100}%)`; bot.style.transform = `translateY(${o * 100}%)`; }
        if (wakeT > 3.1) { wakeT = -1; top.hidden = bot.hidden = true; }
      }
      // Outside on the walk the world is a little off: lilac-pink, a glitch at the edge of vision, a ringing.
      const P = player.pos, home = Math.abs(P.x - CX) < 7.4 && Math.abs(P.z) < 5.4;
      const out = morning.phase === 'day' && morning.walkStage > 0 && P.x < 1000 && !home;
      tintA += ((out ? 1 : 0) - tintA) * Math.min(1, dt * 1.5); tint.style.opacity = tintA.toFixed(3);
      if (out && !wasOut) { const t = morning.sound.now; morning.sound.tone(6880, t + .3, 6, .0035, 'sine'); morning.sound.tone(6893, t + .3, 6, .0025, 'sine'); }
      wasOut = out;
      const before = morning.phase === 'day' && !morning.done.includes('door');
      if (glitchOn > 0) { glitchOn -= dt; if (glitchOn <= 0) glitch.style.opacity = 0; }
      if (!quiet && active && (out || before)) {
        glitchT -= dt;
        if (glitchT <= 0) {
          glitchT = out ? 1.8 + Math.random() * 2.4 : 9 + Math.random() * 6; glitchOn = .09 + Math.random() * .08;
          const right = Math.random() < .5, low = Math.random() < .5;
          Object.assign(glitch.style, { left: right ? '' : '0', right: right ? '0' : '', top: low ? '' : '0', bottom: low ? '0' : '', opacity: out ? .6 : .35, transform: `skewX(${(Math.random() - .5) * 30}deg) translateX(${(Math.random() - .5) * 30}px)` });
        }
      } else if (glitchOn <= 0) glitch.style.opacity = 0;
      // The mushrooms came up while you were out: there from the end of the walk on, in the day and after it.
      const back = morning.done.includes('door') || morning.phase !== 'day';
      shrooms.visible = back; shroomLight.intensity = back ? 2.4 + (quiet ? 0 : .5 * Math.sin(performance.now() / 900)) : 0;
      if (back && !shroomSeen && morning.phase === 'day' && home && Math.hypot(P.x - AT.shelf[0], P.z - AT.shelf[1]) < 3.4) { shroomSeen = true; morning.say('Mushrooms in the garden. They weren’t there this morning. They’re glowing.', 5); }   // [ph] for Astra
      note2.visible = note2Waiting(); if (note2.visible && !quiet) note2.userData.halo.position.y = .45 + Math.sin(performance.now() / 520) * .04;
      note3.visible = note3Waiting(); if (note3.visible && !quiet) note3.userData.halo.position.y = .45 + Math.sin(performance.now() / 610) * .04;
      // The note on the floor, once you are back from the walk.
      note.visible = noteWaiting(); if (note.visible && !quiet) halo.position.y = .45 + Math.sin(performance.now() / 400) * .04;
    },
  };
}
