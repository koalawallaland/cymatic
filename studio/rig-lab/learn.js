// KT Live daily lessons: three bite-size cards a day in a snap carousel, then one Major Arcana card per finished day.
// No dependencies. Progress lives in localStorage ('kt-learn-v1'). A day's three ids are stored once first made, so a reload shows the same three.
// No streaks: the only counts are lessons learned and days visited.
import {LESSONS} from './lessons.js?v=lessons1';

const KEY = 'kt-learn-v1';
export const MAJOR_ORDER = ["The Fool", "The Magician", "The High Priestess", "The Empress", "The Emperor", "The Hierophant", "The Lovers", "The Chariot", "Strength", "The Hermit", "Wheel of Fortune", "Justice", "The Hanged Man", "Death", "Temperance", "The Devil", "The Tower", "The Star", "The Moon", "The Sun", "Judgement", "The World"];
const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
const DAY = 864e5;
const CSS = `
.lrn-root{display:grid;gap:12px;width:100%;max-width:560px;min-width:0;color:var(--ink,#f9eff9);font-size:15px;line-height:1.5;overflow-wrap:anywhere}
.lrn-root *{box-sizing:border-box}
.lrn-root>*{min-width:0}
.lrn-head{display:grid;gap:4px}
.lrn-root h3{margin:0;font:600 1.1rem/1.2 Georgia,"Times New Roman",serif;letter-spacing:.02em;color:var(--pink,#f3a9d8)}
.lrn-stats{margin:0;font-size:13px;color:var(--muted,#bdb0cb)}
.lrn-track{position:relative;display:flex;gap:12px;width:100%;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scrollbar-width:thin;border-radius:14px}
.lrn-track::after{content:"";flex:0 0 12%}
.lrn-card{flex:0 0 88%;min-width:0;scroll-snap-align:start;display:flex;flex-direction:column;align-items:stretch;gap:10px;background:var(--panel,#211b2c);border:1px solid var(--line,#473951);border-radius:14px;padding:16px;text-align:left}
.lrn-chip{align-self:flex-start;font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#211b2c;background:var(--lime,#daed9f);border-radius:99px;padding:.2em .9em}
.lrn-title{margin:0;font:600 1.15rem/1.25 Georgia,"Times New Roman",serif;color:var(--ink,#f9eff9)}
.lrn-hook{margin:0;font-style:italic;color:var(--muted,#bdb0cb)}
.lrn-idea,.lrn-fact,.lrn-why,.lrn-try,.lrn-q,.lrn-earned{margin:0}
.lrn-fact{font-size:14px;color:var(--muted,#bdb0cb)}
.lrn-star{color:var(--pink,#f3a9d8)}
.lrn-q{margin-top:4px;font-weight:600}
.lrn-choices{display:grid;gap:8px}
.lrn-choice{font:inherit;font-size:15px;text-align:left;min-height:44px;padding:10px 14px;color:var(--ink,#f9eff9);background:transparent;border:1px solid var(--line,#473951);border-radius:12px;cursor:pointer;overflow-wrap:anywhere}
.lrn-choice:hover{border-color:var(--pink,#f3a9d8)}
.lrn-ok{background:var(--lime,#daed9f)!important;border-color:var(--lime,#daed9f)!important;color:#211b2c!important}
.lrn-no{background:rgba(243,169,216,.3)!important;border-color:var(--pink,#f3a9d8)!important}
.lrn-fb{display:grid;gap:6px}
.lrn-fb:empty{display:none}
.lrn-verdict{margin:0;font:600 1.05rem/1.3 Georgia,"Times New Roman",serif;color:var(--lime,#daed9f)}
.lrn-try{font-size:14px;color:var(--muted,#bdb0cb);border-top:1px dashed var(--line,#473951);padding-top:8px}
.lrn-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.lrn-dots{display:flex;gap:0;justify-content:center;flex-wrap:wrap}
.lrn-dot{width:24px;height:24px;padding:0;border:0;background:none;cursor:pointer;display:grid;place-items:center}
.lrn-dot::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--line,#473951)}
.lrn-dot[aria-current="true"]::before{background:var(--lime,#daed9f)}
.lrn-btn{font:inherit;font-size:14px;color:var(--ink,#f9eff9);background:transparent;border:1px solid var(--pink,#f3a9d8);border-radius:999px;padding:.45em 1.1em;min-height:40px;cursor:pointer}
.lrn-btn:disabled{opacity:.4;cursor:default}
.lrn-end{align-items:center;justify-content:center;text-align:center}
.lrn-cap{margin:0;font-size:14px;font-style:italic;color:var(--muted,#bdb0cb)}
.lrn-deck{display:grid;gap:8px;background:var(--panel,#211b2c);border:1px solid var(--line,#473951);border-radius:14px;padding:12px 14px}
.lrn-deckcap{margin:0;font-size:13px;color:var(--muted,#bdb0cb)}
.lrn-slots{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
.lrn-slot{height:36px;display:grid;place-items:center;border:1px dashed var(--line,#473951);border-radius:6px;font:600 13px Georgia,"Times New Roman",serif;color:var(--lime,#daed9f)}
.lrn-slot.lrn-on{border:1px solid #d8b862;background:linear-gradient(170deg,#2b2339,#1a1526);box-shadow:inset 0 0 0 2px #1a1526,inset 0 0 0 3px rgba(243,169,216,.5)}
.lrn-root button:focus-visible,.lrn-track:focus-visible,.lrn-root h4:focus-visible{outline:2px solid var(--lime,#daed9f);outline-offset:3px}
@media (prefers-reduced-motion:reduce){.lrn-root *{transition:none!important;animation:none!important}}
`;

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const reduce = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function injectStyle(doc) {
  if (doc.getElementById("lrn-style")) return;
  const s = doc.createElement("style");
  s.id = "lrn-style";
  s.textContent = CSS;
  doc.head.appendChild(s);
}

// ---------------------------------------------------------------- pure helpers (testable in node)
// Local calendar date as YYYY-MM-DD.
export function localDate(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// Whole days since the epoch for a YYYY-MM-DD string (used only to rotate the new-lesson order by day).
const dayNum = s => { const [y, m, d] = String(s).split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / DAY) || 0; };
const blank = () => ({v: 1, sets: {}, picks: {}, first: {}, last: {}, deck: [], complete: {}, extra: {}, visited: []});

export function loadProgress() {
  try {
    const p = JSON.parse(globalThis.localStorage.getItem(KEY));
    return p && typeof p === 'object' ? Object.assign(blank(), p) : blank();
  } catch { return blank(); }
}
export function saveProgress(p) {
  try { globalThis.localStorage.setItem(KEY, JSON.stringify(p)); return true; } catch { return false; }
}

// Completed lesson ids, least recently reviewed first (ties in LESSONS order).
function oldestFirst(p) {
  const first = p.first || {}, last = p.last || {};
  return LESSONS.map((l, i) => ({id: l.id, i, t: last[l.id] || first[l.id] || ''}))
    .filter(x => first[x.id])
    .sort((a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.i - b.i))
    .map(x => x.id);
}

// The three ids for a day. Stored once made, so the same day always shows the same three.
// New lessons first (LESSONS order, rotated by day). Once that runs short, the least recently reviewed fill in.
export function todaysSet(dateStr, progress) {
  const p = progress || {}, sets = p.sets || {};
  if (Array.isArray(sets[dateStr]) && sets[dateStr].length === 3) return sets[dateStr].slice();
  const first = p.first || {};
  const fresh = LESSONS.filter(l => !first[l.id]);
  const off = fresh.length ? ((dayNum(dateStr) % fresh.length) + fresh.length) % fresh.length : 0;
  const out = fresh.slice(off).concat(fresh.slice(0, off)).slice(0, 3).map(l => l.id);
  if (out.length < 3) out.push(...oldestFirst(p).filter(id => !out.includes(id)).slice(0, 3 - out.length));
  return out;
}

// One past lesson (completed on an earlier day, not in today's three) for the optional extra card, or null.
export function pastPick(dateStr, progress) {
  const p = progress || {}, first = p.first || {}, inToday = todaysSet(dateStr, p);
  return oldestFirst(p).find(id => first[id] < dateStr && !inToday.includes(id)) || null;
}

// ---------------------------------------------------------------- the display
export function createLearn(container, {onCorrect, onComplete} = {}) {
  const doc = container.ownerDocument;
  injectStyle(doc);
  const today = localDate();
  const P = loadProgress();
  if (!P.visited.includes(today)) P.visited.push(today);
  if (!Array.isArray(P.sets[today])) P.sets[today] = todaysSet(today, P);
  const save = () => saveProgress(P);
  save();
  const byId = Object.fromEntries(LESSONS.map(l => [l.id, l]));
  const picks = () => (P.picks[today] = P.picks[today] || {});
  const extraId = () => P.extra[today] || null;
  const shown = () => { const ids = todaysSet(today, P); return extraId() ? [...ids, extraId()] : ids; };

  container.innerHTML = `<div class="lrn-root"><header class="lrn-head"><h3>Today's three</h3><p class="lrn-stats"></p></header>` +
    `<div class="lrn-track" role="region" aria-label="Today's lessons" tabindex="0"></div>` +
    `<div class="lrn-nav"><button type="button" class="lrn-btn lrn-prev">Previous</button><div class="lrn-dots"></div><button type="button" class="lrn-btn lrn-next">Next</button></div>` +
    `<section class="lrn-deck"><p class="lrn-deckcap"></p><div class="lrn-slots" aria-hidden="true"></div></section></div>`;
  const $ = s => container.querySelector(s);
  const track = $('.lrn-track'), dots = $('.lrn-dots'), prev = $('.lrn-prev'), next = $('.lrn-next');
  const stats = $('.lrn-stats'), deckCap = $('.lrn-deckcap'), slots = $('.lrn-slots');
  let cur = 0;
  const slides = () => [...track.querySelectorAll('.lrn-card')];

  function cardHTML(l, k, total) {
    return `<article class="lrn-card" data-id="${l.id}" aria-label="${k + 1} of ${total}: ${esc(l.title)}">` +
      `<span class="lrn-chip">${esc(l.topic)}</span><h4 class="lrn-title" tabindex="-1">${esc(l.title)}</h4>` +
      `<p class="lrn-hook">${esc(l.hook)}</p><p class="lrn-idea">${esc(l.idea)}</p>` +
      `<p class="lrn-fact"><span class="lrn-star" aria-hidden="true">✦</span> ${esc(l.fact)}</p>` +
      `<p class="lrn-q" id="lrn-q-${l.id}">${esc(l.q)}</p>` +
      `<div class="lrn-choices" role="group" aria-labelledby="lrn-q-${l.id}">${l.choices.map((c, i) => `<button type="button" class="lrn-choice" data-i="${i}">${esc(c)}</button>`).join('')}</div>` +
      `<div class="lrn-fb" aria-live="polite"></div></article>`;
  }
  const END = `<article class="lrn-card lrn-end" aria-label="End of today"><div class="lrn-endbody"></div><button type="button" class="lrn-btn lrn-review" hidden>Review an old one</button></article>`;

  // Show a card's answered state. pick is undefined while unanswered.
  function paint(card, l, pick) {
    const done = pick !== undefined;
    card.querySelectorAll('.lrn-choice').forEach((b, i) => {
      b.classList.toggle('lrn-ok', done && i === l.answer);
      b.classList.toggle('lrn-no', done && i === pick && pick !== l.answer);
    });
    card.querySelector('.lrn-fb').innerHTML = done
      ? `<p class="lrn-verdict">${pick === l.answer ? 'Yes!' : "Close! Here's the trick:"}</p><p class="lrn-why">${esc(l.why)}</p><p class="lrn-try"><strong>Try it:</strong> ${esc(l.tryit)}</p>`
      : '';
  }

  function refresh() {
    const ids = todaysSet(today, P), pk = picks(), done = ids.filter(id => pk[id] !== undefined).length;
    stats.textContent = `Lessons learned: ${LESSONS.filter(l => P.first[l.id]).length} / ${LESSONS.length} · Days visited: ${P.visited.length}`;
    deckCap.textContent = `KT's deck: ${P.deck.length} / ${MAJOR_ORDER.length}`;
    slots.innerHTML = MAJOR_ORDER.map((m, i) => (i < P.deck.length ? `<span class="lrn-slot lrn-on">${ROMAN[i]}</span>` : '<span class="lrn-slot"></span>')).join('');
    const body = track.querySelector('.lrn-endbody'), c = P.complete[today];
    if (body) body.innerHTML = done < 3
      ? `<h4 class="lrn-title">${done} of 3 done</h4>`
      : `<h4 class="lrn-title">That's today's three ✦</h4>` +
        (c === undefined ? '' : c ? `<p class="lrn-earned">You earned <strong>${esc(c)}</strong> (${ROMAN[MAJOR_ORDER.indexOf(c)]}).</p>` : '<p class="lrn-earned">Your whole deck is unlocked.</p>') +
        `<p class="lrn-cap">Come back tomorrow for three more.</p>`;
    const rb = track.querySelector('.lrn-review');
    if (rb) rb.hidden = !!extraId() || !pastPick(today, P);
  }

  function markNav() {
    const n = slides().length;
    prev.disabled = cur <= 0;
    next.disabled = cur >= n - 1;
    [...dots.children].forEach((d, k) => d.setAttribute('aria-current', k === cur ? 'true' : 'false'));
  }

  function go(i, instant) {
    const cs = slides();
    if (!cs.length) return;
    cur = Math.max(0, Math.min(cs.length - 1, i));
    track.scrollTo({left: cs[cur].offsetLeft, behavior: instant || reduce() ? 'auto' : 'smooth'});
    markNav();
  }

  function rebuild() {
    const ids = shown(), total = ids.length;
    track.innerHTML = ids.map((id, k) => cardHTML(byId[id], k, total)).join('') + END;
    track.querySelectorAll('.lrn-card[data-id]').forEach(c => paint(c, byId[c.dataset.id], picks()[c.dataset.id]));
    dots.innerHTML = slides().map((_, k) => `<button type="button" class="lrn-dot" aria-label="Card ${k + 1} of ${total + 1}"></button>`).join('');
    cur = Math.min(cur, slides().length - 1);
    refresh();
    markNav();
  }

  track.addEventListener('scroll', () => {
    const cs = slides();
    if (cs.length < 2) return;
    const step = cs[1].offsetLeft - cs[0].offsetLeft || 1;
    const i = Math.max(0, Math.min(cs.length - 1, Math.round(track.scrollLeft / step)));
    if (i !== cur) { cur = i; markNav(); }
  }, {passive: true});
  prev.addEventListener('click', () => go(cur - 1));
  next.addEventListener('click', () => go(cur + 1));
  dots.addEventListener('click', e => { const d = e.target.closest('.lrn-dot'); if (d) go([...dots.children].indexOf(d)); });

  track.addEventListener('click', e => {
    const rb = e.target.closest('.lrn-review');
    if (rb) {
      const id = extraId() ? null : pastPick(today, P);
      if (!id) return;
      P.extra[today] = id;
      save();
      rebuild();
      const k = todaysSet(today, P).length;
      go(k, true);
      track.children[k].querySelector('.lrn-title').focus({preventScroll: true});
      return;
    }
    const b = e.target.closest('.lrn-choice');
    if (!b) return;
    const card = b.closest('.lrn-card'), l = byId[card.dataset.id], pk = picks();
    if (pk[l.id] !== undefined) return;
    pk[l.id] = +b.dataset.i;
    P.first[l.id] = P.first[l.id] || today;
    P.last[l.id] = today;
    paint(card, l, pk[l.id]);
    // Unlock the day's card once all three of today's set are answered (first time that day only).
    let unlocked = null;
    if (todaysSet(today, P).every(id => pk[id] !== undefined) && P.complete[today] === undefined) {
      if (P.deck.length < MAJOR_ORDER.length) { unlocked = MAJOR_ORDER[P.deck.length]; P.deck.push(unlocked); }
      P.complete[today] = unlocked || '';
    }
    save();
    refresh();
    markNav();
    if (pk[l.id] === l.answer) onCorrect?.(l);
    if (unlocked) onComplete?.(unlocked);
  });

  rebuild();
  return {refresh: rebuild};
}
