// A same-tab handoff between the existing Chapter I scenes. Individual saves remain owned by each game.
export const CHAPTER_KEY = 'mw-chapter-demo-v1';
const root = new URL('./', import.meta.url);
const order = ['drive', 'trail', 'shrine', 'return', 'complete'];
const routes = {
  drive: 'reaper-chase.html', trail: 'unreal/mushroom-trail/',
  shrine: 'angel-machine.html', return: 'index.html'
};
const labels = { drive: 'The Reaper drive', trail: 'Mushroom Trail', shrine: 'Angel Machine', return: 'Mall atrium' };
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

export function mountChapterWorld({ morning, street, teaser, healed, resume, travel, blocked }) {
  if (teaser) return;
  const intro = document.getElementById('intro');
  let beat = chapterState();
  const card = document.createElement('div');
  card.className = 'chapter-departure';
  if (inChapter('return') && morning.phase === 'limbo') {
    // Reuse the world travel and position save. Do not overwrite the story, inventory or network.
    travel('atrium');
    if (resume.save() && advanceChapter('return', 'complete')) {
      const u = new URL(location.href); u.searchParams.delete('chapter'); history.replaceState(null, '', u.href);
      const title = document.createElement('strong'); title.textContent = 'CHAPTER I · THE ATRIUM';
      const note = document.createElement('p'); note.textContent = 'The Reaper is gone. The mushrooms remember the way. Wing B is lit again.';
      card.append(title, note);
      document.getElementById('enter').textContent = 'Step into the atrium';
      beat = 'complete';
    }
  }
  if (Object.hasOwn(routes, beat)) {
    const link = document.createElement('a'); link.href = chapterURL(beat);
    link.textContent = `Continue Chapter I · ${labels[beat]}`;
    card.append(link);
  }
  if (morning.phase === 'day' && !beat) document.getElementById('enter').textContent = 'Begin in Wilshire';
  if (card.childElementCount) {
    const css = document.createElement('style');
    css.textContent = '.chapter-departure{padding:14px 0 0;margin:14px 0;border-top:1px solid #e1cff34d;color:#e4d3f3}.chapter-departure strong{font-size:.8rem;letter-spacing:.15em}.chapter-departure p{margin:.55em 0 0}.chapter-departure a{display:inline-flex;align-items:center;min-height:44px;color:#e7d5ff;text-underline-offset:.24em}';
    document.head.append(css);
    intro.querySelector('.sheet')?.append(card);
  }
  let carHint = false;
  morning.hooks.unshift(({ active, dist }) => {
    if (!active || beat !== null || morning.phase !== 'limbo' || morning.alertOpen || blocked() ||
        !(morning.step === 'powered' || healed())) return null;
    const distance = dist(...street.carSpot);
    if (distance < 7 && !carHint) {
      carHint = true;
      morning.say('The lights are holding. Take the car to the mall.', 6);
    }
    if (distance >= 2.8) return null;
    return { label: 'Drive to the mall', chapterGate: true, run() {
      if (!resume.save() || !advanceChapter(null, 'drive')) {
        morning.say('The road checkpoint could not save. Allow browser storage before leaving.', 6);
        return;
      }
      beat = 'drive';
      location.assign(chapterURL('drive'));
    } };
  });
}
