// A same-tab handoff between the existing Chapter I scenes. Individual saves remain owned by each game.
export const CHAPTER_KEY = 'mw-chapter-demo-v1';
const root = new URL('./', import.meta.url);
// KT, 25 Dec: the daycare is inside the mall. KT drives there with Sonny, leaves her safe, then goes in:
// under the mall, past the guards to the Poolrooms, where the scout finds Kudos (dream-signal.js), and only then the mushrooms.
// KT, 26 and 29 Dec: her mushrooms first, then Kudos's (other-end.html). Only then can the Angel Machine be reached.
const order = ['drive', 'daycare', 'lower', 'trail', 'other', 'shrine', 'return', 'complete'];
const routes = {
  drive: 'reaper-chase.html', daycare: 'daycare.html', lower: 'index.html', trail: 'unreal/mushroom-trail/', other: 'other-end.html',
  shrine: 'angel-machine.html', return: 'index.html'
};
const labels = { drive: 'The Reaper drive', daycare: 'Sonny’s Daycare', lower: 'Under the mall', trail: 'Mushroom Trail', other: 'The Other End', shrine: 'Angel Machine', return: 'Mall atrium' };
const mode = new URLSearchParams(globalThis.location?.search).get('chapter') === '1';

export function chapterState(storage = globalThis.localStorage) {
  try {
    const state = JSON.parse(storage.getItem(CHAPTER_KEY));
    return state?.v === 1 && order.includes(state.beat) ? state.beat : null;
  } catch { return null; }
}

export function advanceChapter(from, to, storage = globalThis.localStorage) {
  const expected = from === null ? order[0] : order[order.indexOf(from) + 1];
  if (!expected || to !== expected || chapterState(storage) !== from) return false;
  try { storage.setItem(CHAPTER_KEY, JSON.stringify({ v: 1, beat: to })); return true; }
  catch { return false; }
}

export function chapterURL(beat) {
  if (!Object.hasOwn(routes, beat)) return null;
  const url = new URL(routes[beat], root);
  url.searchParams.set('chapter', '1');
  return url.href;
}

export function inChapter(beat) {
  return mode && chapterState() === beat;
}

// Also resolves to the next checkpoint after a reload on the previous page.
export function chapterHandoff(from, to, fallback) {
  if (!mode) return fallback;
  if (advanceChapter(from, to) || chapterState() === to) return chapterURL(to);
  return fallback;
}

// The Lantern Lane relay flight (dream-lantern-lane.js keeps this save): where the scout turns toward the mall.
const relayDone = () => { try { return JSON.parse(localStorage.getItem('mw-lantern-lane-v1'))?.restored === true; } catch { return false; } };

// If the call to Kudos can't load, the chapter still goes on.
export function skipLower() {
  if (chapterState() !== 'lower') return;
  const a = document.createElement('a'); a.href = '#'; a.textContent = 'Continue Chapter I · Mushroom Trail'; a.style.cssText = 'display:inline-flex;align-items:center;min-height:44px;color:#e7d5ff';
  a.onclick = e => { e.preventDefault(); if (advanceChapter('lower', 'trail')) location.assign(chapterURL('trail')); };
  document.querySelector('#intro .sheet')?.append(a); document.querySelector('.chapter-lower')?.remove();
}

export function mountChapterWorld({ morning, street, teaser, healed, resume, travel, blocked, below = null }) {
  if (teaser) return;
  const intro = document.getElementById('intro');
  let beat = chapterState();
  const card = document.createElement('div');
  card.className = 'chapter-departure';
  if (inChapter('lower') && morning.phase === 'limbo' && below) { document.body.classList.add('under-mall');   // from the daycare: she comes in at the foot of the escalator
    below(); intro.classList.add('chapter-return'); const h = intro.querySelector('h1'); if (h) h.textContent = 'Under the mall.';
    const note = document.createElement('p'); note.textContent = 'Sonny’s safe upstairs. Down here the lights are still on, and someone is walking the halls.';   // [ph]
    card.append(note); intro.querySelector('h1 + p')?.remove(); intro.querySelector('#enter')?.before(card); document.getElementById('enter').textContent = 'Go in';
  }
  if (inChapter('return') && morning.phase === 'limbo') {
    // Reuse the world travel and position save. Do not overwrite the story, inventory or network.
    travel('atrium');
    if (resume.save() && advanceChapter('return', 'complete')) {
      const u = new URL(location.href); u.searchParams.delete('chapter'); history.replaceState(null, '', u.href);
      const title = document.createElement('strong'); title.textContent = 'CHAPTER I · THE ATRIUM';
      // [ph] for Astra. Agrees with the chase (the Reaper was recruited) and points at the one ending, the payphone below.
      const note = document.createElement('p'); note.textContent = 'The Reaper flies with you now. The mushrooms remember the way, and Wing B is lit. Below the atrium, something is ringing.';
      card.append(title, note);
      document.getElementById('enter').textContent = 'Step into the atrium';
      // A short arrival card, not the whole title screen again: the options stay in ☰.
      intro.classList.add('chapter-return'); const h = intro.querySelector('h1'); if (h) h.textContent = 'Back in the atrium.';
      intro.querySelector('h1 + p')?.remove(); intro.querySelector('#enter')?.before(card);
      beat = 'complete';
    }
  }
  if (Object.hasOwn(routes, beat)) {
    const link = document.createElement('a'); if (beat === 'lower') link.className = 'chapter-lower'; link.href = chapterURL(beat);
    link.textContent = `Continue Chapter I · ${labels[beat]}`;
    card.append(link);
  }
  if (morning.phase === 'day' && !beat) document.getElementById('enter').textContent = 'Begin in Wilshire';
  if (card.childElementCount) {
    const css = document.createElement('style');
    css.textContent = 'body.under-mall .chapter-lower{display:none!important}body:has(#intro.chapter-return:not([hidden])) #pd-dock{display:none}.chapter-departure{padding:14px 0 0;margin:14px 0;border-top:1px solid #e1cff34d;color:#e4d3f3}.chapter-departure strong{font-size:.8rem;letter-spacing:.15em}.chapter-departure p{margin:.55em 0 0}#intro.chapter-return .sheet>label,#intro.chapter-return .sheet>small,#intro.chapter-return .sheet>p:has(a[href*="classic"]),#intro.chapter-return #introText,#intro.chapter-return #pause-quests{display:none}#intro.chapter-return .chapter-departure{border-top:0;margin-top:0}.chapter-departure a{display:inline-flex;align-items:center;min-height:44px;color:#e7d5ff;text-underline-offset:.24em}';
    document.head.append(css);
    if (!card.isConnected) intro.querySelector('.sheet')?.append(card);   // the atrium return already placed it above the button
  }
  // The short arrival card is only for arriving: once she is in, Pause shows every option again.
  if (intro.classList.contains('chapter-return')) document.getElementById('enter').addEventListener('click', () => setTimeout(() => intro.classList.remove('chapter-return'), 600), { once: true });
  morning.hooks.unshift(({ active, dist }) => {
    if (!active || beat !== null || morning.phase !== 'limbo' || morning.alertOpen || morning.family?.busy || blocked() ||
        !((morning.step === 'powered' && relayDone()) || healed())) return null;   // drones first: the scout finds the mall before you drive there
    // Only on the car's side of the pavement: the elevator, the trays and the door by the building keep their own prompts.
    const dc = dist(...street.carSpot);
    if (dc >= 2.8 || dc > dist(street.carSpot[0], street.carSpot[1] - 2.8)) return null;
    return { label: 'Drive to the mall', chapterGate: true, run() {   // Sonny waits here once the scout has found the mall (dream-family.js)
      if (!resume.save() || !advanceChapter(null, 'drive')) {
        morning.say('The road checkpoint could not save. Allow browser storage before leaving.', 6);
        return;
      }
      beat = 'drive';
      location.assign(chapterURL('drive'));
    } };
  });
}
