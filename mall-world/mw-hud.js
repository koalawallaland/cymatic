// The shared HUD: a small eye in the corner that every page can mount. It shows the Seen meter (mw-state.js) as five
// bars, names the level when it rises, and opens a panel with where KT is across the whole game.
// Usage: const hud = mountHud({ onOpen, onClose, avoid: ['.top'] }); hud.bump('noclip'); hud.give('receipt'). J or a tap opens the panel.
import * as S from './mw-state.js?v=web14-mk1';
const n = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`;

const CSS = `
#mwEye{position:fixed;right:12px;top:calc(68px + env(safe-area-inset-top));z-index:40;display:flex;align-items:center;gap:8px;padding:6px 10px 6px 8px;border-radius:999px;
 background:#0b0f17d9;border:1px solid #ffffff22;color:#f3f1ea;font:700 12px/1 "Inter Tight",system-ui,sans-serif;letter-spacing:.06em;cursor:pointer;min-height:44px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
#mwEye svg{width:20px;height:20px;flex:none}#mwEye .bars{display:flex;gap:2px}#mwEye .bars i{width:5px;height:12px;border-radius:2px;background:#ffffff66}
#mwEye[data-t="0"]{--c:#7dffb0}#mwEye[data-t="1"]{--c:#ffd36b}#mwEye[data-t="2"]{--c:#ff9f43}#mwEye[data-t="3"]{--c:#ff5a5a}#mwEye[data-t="4"]{--c:#ff4fd8}#mwEye[data-t="5"]{--c:#d9c8ff;animation:mwPulse 1.6s infinite}
#mwEye .bars i.on{background:var(--c)}#mwEye svg{color:var(--c)}@keyframes mwPulse{50%{box-shadow:0 0 0 4px #d9c8ff55}}@media(prefers-reduced-motion:reduce){#mwEye{animation:none!important}}
#mwToast{position:fixed;left:50%;top:calc(176px + env(safe-area-inset-top));transform:translateX(-50%);z-index:41;padding:8px 14px;border-radius:10px;background:#0b0f17ee;border:1px solid var(--c,#fff3);color:#f3f1ea;
 font:700 14px/1.3 "Inter Tight",system-ui,sans-serif;text-align:center;pointer-events:none;opacity:0;transition:opacity .3s;width:max-content;max-width:min(92vw,460px)}#mwToast.on{opacity:1}#mwToast small{display:block;font-weight:500;opacity:.8}
#mwPanel{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:#03050acc;padding:16px;overflow:auto}#mwPanel[hidden]{display:none}
#mwPanel>div{width:min(560px,100%);background:#0c111b;border:1px solid #2d3a52;border-radius:18px;padding:20px;display:grid;gap:12px;color:#f3f1ea;font:16px/1.45 "Inter Tight",system-ui,sans-serif}
#mwPanel h2{margin:0;font:400 22px/1.15 Michroma,system-ui,sans-serif}#mwPanel dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0}#mwPanel dt{color:#a9b1bd}#mwPanel dd{margin:0;font-weight:700}
#mwPanel .log{font-size:13px;color:#a9b1bd;max-height:120px;overflow:auto;margin:0;padding-left:18px}#mwPanel .row{display:flex;flex-wrap:wrap;gap:10px}
#mwPanel button,#mwPanel a.b{font:700 16px/1.1 "Inter Tight",system-ui,sans-serif;color:#f3f1ea;background:#172030;border:1px solid #4a5a75;border-radius:12px;min-height:48px;padding:10px 16px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
#mwPanel .go{background:#d6ad1a;border-color:#d6ad1a;color:#111}`;
// The second line under each level's name, by Astra (19 Dec). Shown only when Seen rises into a level; a fall is silent.
const LINES = { 1: 'Something shifted.', 2: "You've been here before.", 3: 'Your absence would be noticed.', 4: 'Even when you leave.', 5: 'It always has.' };
// Traditional Chinese for pages that run in zh mode (Hillsdale). Tier names, toasts and the panel; log reasons stay
// as written. Claude's translation of Astra's English, for her to check.
const ZH = {
  tiers: { Unobserved: '未被觀測', 'Trace detected': '偵測到痕跡', 'Pattern recognized': '辨識出規律', 'Presence registered': '存在已登錄', 'You are remembered': '你被記住了', 'It knows you': '它認識你' },
  lines: { 1: '有什麼變了。', 2: '你以前來過這裡。', 3: '你若不在，會被察覺。', 4: '就算你離開了也一樣。', 5: '它一直都認識你。' },
  reaper: { 'With you': '站在你這邊', Met: '見過了', 'Not yet': '還沒有' },
  how: '你穿牆、在夜奔中被撞、在後室被抓住、在零號登機門觸動警報或被掃描、在真實地點超速或撿起收據時，被看見值會上升。你弄瞎監視器、感知印象、閱讀公共藝術或指南、找到出口、完成夜奔或逃出零號登機門時，它會下降。你離開時它會慢慢冷卻。',
};
// What actually moves Seen today; the panel lists only these.
const HOW = 'Seen rises when you noclip, get hit in the Night Run, get caught in the Backrooms, trip the alarm or get scanned at Gate 0, speed in a real place or pick up a receipt. It falls when you blind a camera, perceive an impression, read public art or the directory, find an EXIT, clear the Night Run or get out of Gate 0. It cools while you\'re away.';
const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

export function mountHud({ store = (() => { try { return localStorage; } catch { return null; } })(), onOpen, onClose, here = '', hidden = false, top = '', avoid = [], minTop = 0, zh = false } = {}) {
  const tn = name => zh ? ZH.tiers[name] || name : name.toUpperCase();
  const st = { s: S.load(store) }, read = S.reader(store);
  if (!document.getElementById('mwHudCss')) { const c = document.createElement('style'); c.id = 'mwHudCss'; c.textContent = CSS; document.head.append(c); }
  const eye = document.createElement('button'); eye.id = 'mwEye'; eye.type = 'button';
  eye.innerHTML = `${EYE}<span class="bars">${'<i></i>'.repeat(5)}</span>`;
  const toast = document.createElement('div'); toast.id = 'mwToast'; toast.setAttribute('aria-live', 'polite');
  const panel = document.createElement('section'); panel.id = 'mwPanel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', zh ? '你的進度' : 'Your progress');
  eye.hidden = hidden; if (top) eye.style.top = top; document.body.append(eye, toast, panel);
  let tt = 0;
  const place = () => {
    if (eye.hidden) return; eye.style.top = top || ''; const e = eye.getBoundingClientRect(); let y = Math.max(e.top, typeof minTop === 'function' ? minTop() : minTop);
    for (let pass = 0; pass < 2; pass++) for (const sel of avoid) for (const el of document.querySelectorAll(sel)) {
      if (el.hidden || el.closest('[hidden]')) continue; const r = el.getBoundingClientRect();
      if (!r.width || r.bottom < y || r.top > y + e.height || r.right < e.left || r.left > e.right) continue; y = Math.max(y, r.bottom + 8);
    }
    if (y !== e.top) eye.style.top = `${Math.round(y)}px`;
    toast.style.top = `${Math.round(y + e.height + 10)}px`;   // the toast sits just under the eye, never on it
  };
  addEventListener('resize', place); if (avoid.length) setInterval(place, 1000);
  const draw = () => {
    const t = S.tierOf(Math.round(st.s.seen)); eye.dataset.t = t.index;
    eye.querySelectorAll('.bars i').forEach((b, i) => b.classList.toggle('on', i < t.index));   // one bar per level
    eye.title = `${zh ? '被看見' : 'Seen'}: ${tn(t.name)} · ${Math.round(st.s.seen)} / 100`; eye.setAttribute('aria-label', `${eye.title}. ${zh ? '打開你的進度 (J)' : 'Open your progress (J)'}`); place();
  };
  const say = (a, b, c) => { place(); toast.innerHTML = `${a}${b ? `<small>${b}</small>` : ''}`; toast.style.setProperty('--c', c || '#fff3'); toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 3200); };
  const open = () => {
    const p = S.progress(read, st.s), inv = Object.entries(p.inventory);
    const stop = p.chapter.ended ? (zh ? '已到結局' : 'Ending reached') : `${String(p.chapter.stop + 1).padStart(2, '0')} · ${p.chapter.name}`;
    const rows = zh ? [['被看見', `${tn(p.seen.tier)} · ${p.seen.value} / 100`], ['第一章', stop], ['收割者', ZH.reaper[p.reaper] || p.reaper],
      ['收貨區', `${p.receiving.impressions} / 7 個印象${p.receiving.done ? ' · 已讀' : ''}`], ['真實地點', `去過 ${p.places.visited} 處 · 讀過 ${p.places.art} 件藝術品`],
      ['後室', `${p.backrooms.receipts} 張收據 · 最深第 ${p.backrooms.deepest} 層 · 被抓 ${p.backrooms.caught} 次`], ['攜帶', inv.length ? inv.map(([k, v]) => `${k} × ${v}`).join('、') : '還沒有']]
      : [['Seen', `${p.seen.tier} · ${p.seen.value} / 100`], ['Chapter I', stop], ['The Reaper', p.reaper],
      ['Receiving Level', `${p.receiving.impressions} of 7 impressions${p.receiving.done ? ' · read' : ''}`], ['Real places', `${p.places.visited} visited · ${n(p.places.art, 'artwork')} read`],
      ['Backrooms', `${n(p.backrooms.receipts, 'receipt')} · deepest level ${p.backrooms.deepest} · caught ${p.backrooms.caught}×`], ['Carrying', inv.length ? inv.map(([k, v]) => `${k} × ${v}`).join(', ') : 'nothing yet']];
    panel.innerHTML = `<div><h2>${zh ? '你在哪裡' : 'Where you are'}</h2>
      <dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <p style="margin:0;color:#a9b1bd;font-size:14px">${zh ? ZH.how : HOW}</p>
      ${st.s.log.length ? `<ul class="log">${st.s.log.slice().reverse().map(l => `<li>${l.d > 0 ? '+' : ''}${l.d} · ${esc(l.why)}</li>`).join('')}</ul>` : ''}
      <div class="row"><button class="go" type="button" data-x>${zh ? '返回' : 'Back'}</button><a class="b" href="story-map.html">${zh ? '故事地圖' : 'Story map'}</a><a class="b" href="index.html">${zh ? '商場世界' : 'Mall World'}</a></div></div>`;
    panel.querySelector('[data-x]').onclick = close; panel.hidden = false; document.exitPointerLock?.(); onOpen?.();
  };
  const close = () => { panel.hidden = true; onClose?.(); };
  eye.onclick = open; panel.addEventListener('click', e => { if (e.target === panel) close(); });
  addEventListener('keydown', e => {
    if (e.code === 'KeyJ' && !eye.hidden && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest?.('input,textarea')) { e.stopImmediatePropagation(); panel.hidden ? open() : close(); }
    else if (!panel.hidden) { e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(); } }   // while open, keys stay with the panel
  });
  addEventListener('storage', e => { if (e.key === S.KEY) { st.s = S.load(store); draw(); } });
  // A page change can cut off a rise (you noclip, and half a second later you're elsewhere), so the next page says it.
  const RISE = 'seenRise', tell = t => say(tn(t.name), (zh ? ZH.lines : LINES)[t.index], getComputedStyle(eye).getPropertyValue('--c'));
  const carry = v => { try { if (v) sessionStorage.setItem(RISE, v); else sessionStorage.removeItem(RISE); } catch {} };
  const late = () => { if (eye.hidden) return; let v = null; try { v = sessionStorage.getItem(RISE); } catch {} if (!v) return; carry('');
    const t = S.tierOf(st.s.seen); if (t.index && t.index === +v) setTimeout(() => tell(t), 700); };
  draw(); late();
  const api = {
    get seen() { return st.s.seen; }, get state() { return st.s; }, progress: () => S.progress(read, st.s), isOpen: () => !panel.hidden, open, close,
    bump(n, why) { st.s = S.load(store); const r = S.bump(st.s, n, why || (here ? `${n} · ${here}` : n)); S.save(store, st.s); draw();
      if (r.rose) { tell(r.tier); carry(String(r.tier.index)); setTimeout(() => carry(''), 1800); }
      return r; },
    give(item, n = 1) { st.s = S.load(store); const v = S.give(st.s, item, n); S.save(store, st.s); return v; },
    flag(k, v = true) { st.s = S.load(store); S.flag(st.s, k, v); S.save(store, st.s); },
    say, show() { eye.hidden = false; place(); late(); }, hide() { eye.hidden = true; },
  };
  return api;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
