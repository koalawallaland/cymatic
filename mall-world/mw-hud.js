// The shared HUD: a small eye in the corner that every page can mount. It shows the Seen meter (mw-state.js), says
// when the W4TCHERS notice you more or lose you, and opens a panel with where KT is across the whole game.
// Usage: const hud = mountHud({ onOpen, onClose }); hud.bump('noclip'); hud.give('receipt');
import * as S from './mw-state.js?v=1';

const CSS = `
#mwEye{position:fixed;right:12px;top:calc(68px + env(safe-area-inset-top));z-index:40;display:flex;align-items:center;gap:8px;padding:6px 10px 6px 8px;border-radius:999px;
 background:#0b0f17d9;border:1px solid #ffffff22;color:#f3f1ea;font:700 12px/1 "Inter Tight",system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;min-height:36px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
#mwEye svg{width:20px;height:20px;flex:none}#mwEye .bars{display:flex;gap:2px}#mwEye .bars i{width:5px;height:12px;border-radius:2px;background:#ffffff24}
#mwEye[data-t="0"]{--c:#7dffb0}#mwEye[data-t="1"]{--c:#ffd36b}#mwEye[data-t="2"]{--c:#ff9f43}#mwEye[data-t="3"]{--c:#ff5a5a}#mwEye[data-t="4"]{--c:#ff4fd8;animation:mwPulse 1.1s infinite}
#mwEye .bars i.on{background:var(--c)}#mwEye svg{color:var(--c)}@keyframes mwPulse{50%{box-shadow:0 0 0 4px #ff4fd855}}
#mwToast{position:fixed;left:50%;top:calc(126px + env(safe-area-inset-top));transform:translateX(-50%);z-index:41;padding:8px 14px;border-radius:10px;background:#0b0f17ee;border:1px solid var(--c,#fff3);color:#f3f1ea;
 font:700 14px/1.3 "Inter Tight",system-ui,sans-serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .3s;max-width:min(92vw,460px)}#mwToast.on{opacity:1}#mwToast small{display:block;font-weight:500;opacity:.8}
#mwPanel{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#03050acc;padding:16px;overflow:auto}#mwPanel[hidden]{display:none}
#mwPanel>div{width:min(560px,100%);background:#0c111b;border:1px solid #2d3a52;border-radius:18px;padding:20px;display:grid;gap:12px;color:#f3f1ea;font:16px/1.45 "Inter Tight",system-ui,sans-serif}
#mwPanel h2{margin:0;font:400 22px/1.15 Michroma,system-ui,sans-serif}#mwPanel dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0}#mwPanel dt{color:#a9b1bd}#mwPanel dd{margin:0;font-weight:700}
#mwPanel .log{font-size:13px;color:#a9b1bd;max-height:120px;overflow:auto;margin:0;padding-left:18px}#mwPanel .row{display:flex;flex-wrap:wrap;gap:10px}
#mwPanel button,#mwPanel a.b{font:700 16px/1.1 "Inter Tight",system-ui,sans-serif;color:#f3f1ea;background:#172030;border:1px solid #4a5a75;border-radius:12px;min-height:48px;padding:10px 16px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
#mwPanel .go{background:#d6ad1a;border-color:#d6ad1a;color:#111}`;
const LINES = {
  1: ['NOTICED', 'A LOCK camera turned your way.'], 2: ['WATCHED', 'The W4TCHERS have your outline.'],
  3: ['TRACKED', 'They are predicting where you go next.'], 4: ['FOUND', 'Something tall is on its way.'],
};
const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

export function mountHud({ store = (() => { try { return localStorage; } catch { return null; } })(), onOpen, onClose, here = '', hidden = false, top = '' } = {}) {
  const st = { s: S.load(store) }, read = S.reader(store);
  if (!document.getElementById('mwHudCss')) { const c = document.createElement('style'); c.id = 'mwHudCss'; c.textContent = CSS; document.head.append(c); }
  const eye = document.createElement('button'); eye.id = 'mwEye'; eye.type = 'button'; eye.setAttribute('aria-label', 'Seen by the W4TCHERS: open your progress');
  eye.innerHTML = `${EYE}<span class="bars">${'<i></i>'.repeat(5)}</span><span class="tn"></span>`;
  const toast = document.createElement('div'); toast.id = 'mwToast'; toast.setAttribute('aria-live', 'polite');
  const panel = document.createElement('section'); panel.id = 'mwPanel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Your progress');
  eye.hidden = hidden; if (top) eye.style.top = top; document.body.append(eye, toast, panel);
  let tt = 0;
  const draw = () => {
    const t = S.tierOf(st.s.seen); eye.dataset.t = t.index; eye.querySelector('.tn').textContent = t.name.toUpperCase();
    const lit = Math.ceil(st.s.seen / 20); eye.querySelectorAll('.bars i').forEach((b, i) => b.classList.toggle('on', i < lit));
    eye.title = `Seen ${Math.round(st.s.seen)} / 100`;
  };
  const say = (a, b, c) => { toast.innerHTML = `${a}${b ? `<small>${b}</small>` : ''}`; toast.style.setProperty('--c', c || '#fff3'); toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3200); };
  const open = () => {
    const p = S.progress(read, st.s), inv = Object.entries(p.inventory);
    panel.innerHTML = `<div><h2>Where you are</h2>
      <dl><dt>Seen</dt><dd>${p.seen.tier} · ${p.seen.value} / 100</dd>
      <dt>Chapter I</dt><dd>${p.chapter.ended ? 'Ending reached' : `${String(p.chapter.stop + 1).padStart(2, '0')} · ${p.chapter.name}`}</dd>
      <dt>The Reaper</dt><dd>${p.reaper}</dd>
      <dt>Receiving Level</dt><dd>${p.receiving.impressions} of 7 impressions${p.receiving.done ? ' · read' : ''}</dd>
      <dt>Real places</dt><dd>${p.places.visited} visited · ${p.places.art} artworks read</dd>
      <dt>Backrooms</dt><dd>${p.backrooms.receipts} receipts · deepest level ${p.backrooms.deepest} · caught ${p.backrooms.caught}×</dd>
      <dt>Carrying</dt><dd>${inv.length ? inv.map(([k, v]) => `${k} × ${v}`).join(', ') : 'nothing yet'}</dd></dl>
      <p style="margin:0;color:#a9b1bd;font-size:14px">Seen rises with cameras, noclipping and getting caught, and falls when you listen, perceive and read what is really there. It cools while you're away.</p>
      ${st.s.log.length ? `<ul class="log">${st.s.log.slice().reverse().map(l => `<li>${l.d > 0 ? '+' : ''}${l.d} · ${esc(l.why)}</li>`).join('')}</ul>` : ''}
      <div class="row"><button class="go" type="button" data-x>Back</button><a class="b" href="story-map.html">Story map</a><a class="b" href="index.html">Mall World</a></div></div>`;
    panel.querySelector('[data-x]').onclick = close; panel.hidden = false; document.exitPointerLock?.(); onOpen?.();
  };
  const close = () => { panel.hidden = true; onClose?.(); };
  eye.onclick = open; panel.addEventListener('click', e => { if (e.target === panel) close(); });
  addEventListener('keydown', e => { if (e.code === 'Tab' && !eye.hidden) { e.preventDefault(); panel.hidden ? open() : close(); } else if (e.code === 'Escape' && !panel.hidden) close(); });
  addEventListener('storage', e => { if (e.key === S.KEY) { st.s = S.load(store); draw(); } });
  draw();
  const api = {
    get seen() { return st.s.seen; }, get state() { return st.s; }, progress: () => S.progress(read, st.s), isOpen: () => !panel.hidden, open, close,
    bump(n, why) { st.s = S.load(store); const r = S.bump(st.s, n, why || (here ? `${n} · ${here}` : n)); S.save(store, st.s); draw();
      if (r.rose && LINES[r.tier.index]) say(...LINES[r.tier.index], getComputedStyle(eye).getPropertyValue('--c'));
      else if (r.fell) say(r.tier.index ? `Back to ${r.tier.name.toUpperCase()}` : 'UNSEEN', 'They lost you for now.', '#7dffb0');
      return r; },
    give(item, n = 1) { st.s = S.load(store); const v = S.give(st.s, item, n); S.save(store, st.s); return v; },
    flag(k, v = true) { st.s = S.load(store); S.flag(st.s, k, v); S.save(store, st.s); },
    say, show() { eye.hidden = false; }, hide() { eye.hidden = true; },
  };
  return api;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
