// After the Mushroom Trail's lounge: play the caps' notes back and the whole network wakes (KT, 17 Dec 2026).
// Reads the trail through its page (data-cues, #arrival, #mute), so the trail's own script stays as it is.
import { CAP, byId, mountMap, readWeb, ring, wakeWeb } from './spore-web.js?v=web14';
import { chapterHandoff, chapterURL, inChapter } from './chapter-demo.js?v=web14';
const app = document.getElementById('app'), $ = id => document.getElementById(id);
const CAPS = [{ name: 'Mint', color: '#8dffd0', hz: 110, play: 220 }, { name: 'Lilac', color: '#d3b2ff', hz: 330, play: 330 }, { name: 'Amber', color: '#ffc878', hz: 440, play: 440 }];
export const rounds = (rand = Math.random) => { const long = []; while (long.length < 5) { const n = Math.floor(rand() * 3); if (n !== long.at(-1)) long.push(n); } return [[0, 1, 2], long]; };   // first the order you met them, then five
if (app) {
  const css = document.createElement('style'); css.textContent = `
  #spore-nav{position:absolute;z-index:3;right:12px;top:calc(max(11px,env(safe-area-inset-top)) + 62px);min-height:44px;padding:8px 16px;border-radius:999px;border:1px solid #8dffd0;background:#12241fe6;color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer}
  #spore-play{margin:12px 0 4px;padding:12px 0 0;border-top:1px solid #ffffff2e}#spore-play p{margin:0 0 10px}#spore-play .say{font-weight:600}
  #spore-play .pads{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 10px}
  #spore-play .pads button{display:grid;justify-items:center;gap:4px;min-height:96px;padding:10px 4px;border-radius:16px;border:2px solid color-mix(in srgb,var(--c) 45%,transparent);background:color-mix(in srgb,var(--c) 10%,#130c22);color:#fff;font:600 15px/1.2 system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
  #spore-play .pads svg{width:42px;height:42px}#spore-play .pads button.lit{background:color-mix(in srgb,var(--c) 55%,#130c22);border-color:#fff}
  #spore-play .pads button[disabled]{cursor:default}#spore-play .pads button:focus-visible,#spore-play .again:focus-visible,.spore-open:focus-visible{outline:3px solid #fff;outline-offset:2px}
  #spore-play .again{min-height:44px;padding:8px 16px;border-radius:999px;border:1px solid #ffffff55;background:transparent;color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer}#spore-play .again[disabled]{opacity:.45}
  .spore-open{min-height:48px;padding:10px 20px;border:0;border-radius:999px;background:#8dffd0;color:#0d2a20;font:700 16px system-ui,sans-serif;cursor:pointer}
  #arrival .next[hidden]{display:none!important}
  #spore-grow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}#spore-grow path{fill:none;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;animation:spore-grow 2.2s cubic-bezier(.2,.7,.2,1) forwards}#spore-grow{transition:opacity 1.2s}
  @keyframes spore-grow{to{stroke-dashoffset:0}}@media(prefers-reduced-motion:reduce){#spore-grow{display:none}}`;
  document.head.append(css);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, quiet = () => $('mute')?.getAttribute('aria-pressed') === 'true';
  const sing = (i, at = 0) => { if (!quiet() && !app.sayCap?.(i)) ring(CAPS[i].play, { at, len: .95, vol: .16 }); };   // the trail's own voice, already unlocked by the visitor's tap
  const map = mountMap({ base: new URL('./', import.meta.url), here: () => 'trail' });
  let panel = null, tune = [], round = 0, step = 0, turn = false, run = 0, score = null;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  function lit(i, ms = 380) { const b = panel?.querySelectorAll('.pads button')[i]; if (!b) return; b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), ms); }
  const say = t => { panel.querySelector('.say').textContent = t; };
  const hands = on => { turn = on; for (const b of panel.querySelectorAll('button')) b.disabled = !on; };
  async function sayTune(first) {
    const me = ++run; hands(false); say(first ?? 'Listen.'); await wait(first ? 1100 : 450);
    for (const i of tune) { if (me !== run || !panel) return; sing(i); lit(i, 560); await wait(820); }
    if (me !== run || !panel) return; step = 0; hands(true); say(round ? 'Your turn. Five notes this time.' : 'Your turn. Play it back.');
  }
  function press(i) {
    if (!turn) return; sing(i); lit(i, 240);
    if (i !== tune[step]) { sayTune('Not that one. Listen again.'); return; }
    if (++step < tune.length) { say(`${step} of ${tune.length}`); return; }
    hands(false); if (round === 0) { round = 1; tune = score[1]; setTimeout(() => panel && sayTune('They answered. Now a longer one.'), 500); } else setTimeout(wake, 450);
  }
  function grow() {
    if (reduced) return; const W = innerWidth, H = innerHeight, s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'spore-grow'; s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.setAttribute('aria-hidden', 'true');
    const cols = CAPS.map(c => c.color); let n = 0;
    const branch = (x, y, a, len, w, depth) => { let d = `M${x.toFixed(0)} ${y.toFixed(0)}`; for (let k = 0; k < 4; k++) { const b = a + (Math.random() - .5) * .9; const mx = x + Math.cos(b) * len / 8, my = y + Math.sin(b) * len / 8; x += Math.cos(a) * len / 4 + Math.cos(b) * 8; y += Math.sin(a) * len / 4 + Math.sin(b) * 8; d += `Q${mx.toFixed(0)} ${my.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}`; }
      const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); p.setAttribute('stroke', cols[n++ % 3]); p.setAttribute('stroke-width', w); p.style.animationDelay = `${(3 - depth) * .5}s`; s.append(p); if (depth) for (const t of [-.5, .45]) branch(x, y, a + t + (Math.random() - .5) * .3, len * .72, w * .62, depth - 1); };
    for (let k = 0; k < 7; k++) branch(W / 2, H * 1.02, -Math.PI * (.08 + k * .14), Math.max(W, H) * .24, 5, 3);
    app.append(s); setTimeout(() => { s.style.opacity = 0; }, 3600); setTimeout(() => s.remove(), 5000);
  }
  function wake() {
    wakeWeb(); const heard = !quiet(); if (heard) [110, 165, 220, 330, 440, 660].forEach((f, i) => ring(f, { at: i * .13, len: 2.6, vol: .1 })); grow(); app.dataset.network = 'awake'; panel.remove(); panel = null; opened(true);
  }
  // Once awake, the arrival card carries the map.
  function chapterExit(card) {
    const a = card.querySelector('a.next');
    if (!a || !chapterTrail) return;
    const ready = +app.dataset.cues >= 3 && readWeb().awake;
    if (ready || past()) {
      const late = inChapter('shrine'), href = late ? chapterURL('shrine') : chapterHandoff('trail', 'other', '../../other-end.html'), words = late ? 'Follow the signal to the Angel Machine' : 'Someone is at the other end';   // [ph]
      if (a.getAttribute('href') !== href) a.href = href;
      if (a.textContent !== words) a.textContent = words;
      if (a.hidden) a.hidden = false;
    } else {
      if (!a.hidden) a.hidden = true;
    }
  }
  function past() { return inChapter('other') || inChapter('shrine'); }
  const chapterTrail = inChapter('trail') || past();
  if (past()) {
    const start = $('start');
    if (start) {
      const link = Object.assign(document.createElement('a'), {href: chapterURL(inChapter('other') ? 'other' : 'shrine'), className: 'spore-open', textContent: `Resume Chapter I · ${inChapter('other') ? 'The Other End' : 'Angel Machine'}`});
      start.before(link);
    }
  }
  function opened(fresh) {
    const card = $('arrival'); if (!card) return; chapterExit(card); if (card.querySelector('.spore-done')) return; const box = document.createElement('div'); box.className = 'spore-done'; box.style.margin = '12px 0';
    if (fresh) { card.querySelector('h2').textContent = 'You’re in the conversation.'; card.querySelector('.heard-line').textContent = 'The first piece of the telepathy map is yours: this trail, Tokyo and home. Touch mushrooms anywhere else to add that place.'; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'spore-open'; b.textContent = 'Open the live map'; b.onclick = () => map.open('trail'); box.append(b); card.querySelector('.row').before(box); if (fresh) b.focus({ preventScroll: true }); nav();
  }
  function offer() {
    const card = $('arrival'); if (!card || card.hidden) return; chapterExit(card); if (readWeb().awake) { opened(false); return; }
    if (+app.dataset.cues < 3 || panel) return;
    panel = document.createElement('div'); panel.id = 'spore-play'; panel.innerHTML = `<p>Each one said a word. Say them back in the same order.</p><div class="pads">${CAPS.map((c, i) => `<button type="button" data-i="${i}" style="--c:${c.color}">${CAP(c.color)}<span>${c.name}</span></button>`).join('')}</div><p class="say" role="status"></p><button type="button" class="again">Hear it again</button>`;
    card.querySelector('.row').before(panel); panel.querySelector('.pads').addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(+b.dataset.i); }); panel.querySelector('.again').onclick = () => sayTune();
    score = rounds(); round = 0; tune = score[0]; sayTune('Listen first.'); nav();
  }
  // Closing the card, or restarting, never loses the offer: the same button brings it back.
  let btn = null; function nav() {
    btn ??= (() => { const b = document.createElement('button'); b.type = 'button'; b.id = 'spore-nav'; app.append(b); b.onclick = () => { if (readWeb().awake) map.open('trail'); else { const c = $('arrival'); if (c) { c.hidden = false; offer(); } } }; return b; })();
    const t = readWeb().awake ? 'Live map' : 'Play it back'; if (btn.textContent !== t) btn.textContent = t;
  }
  const watch = new MutationObserver(() => { const card = $('arrival'); if (!card) return; if (+app.dataset.cues < 3 && panel) { run++; panel.remove(); panel = null; btn?.remove(); btn = null; } if (!card.hidden) offer(); });
  watch.observe(app, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'data-cues'] });
  addEventListener('keydown', e => { if (panel && !$('arrival').hidden && !map.isOpen && /^[123]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey) press(+e.key - 1); });
  if (readWeb().awake) nav();
  if (new URLSearchParams(location.search).has('test')) window.__spores = { map, get tune() { return [...tune]; }, get round() { return round; }, get turn() { return turn; }, press };
}
