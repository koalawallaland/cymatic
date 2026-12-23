// KT Live: a pop-up and a preview panel for Mall World's first boss, the Angel Machine.
// Self-contained: adds its own styles and markup, so it can be removed by deleting its <script> tag.
const GAME = '../../mall-world/angel-machine.html';
const MEDIA = '../../mall-world/media/';
const KEY = 'kt-live-angel-promo';           // when the pop-up was last closed (ms)
const QUIET_DAYS = 7;                         // closed pop-ups stay away this long
const FORCE = new URLSearchParams(location.search).has('promo');  // ?promo shows it now, for checking
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get() { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } },
  set() { try { localStorage.setItem(KEY, String(Date.now())); } catch {} },
};

const css = `
.ap-pop{position:fixed;z-index:60;left:max(16px,env(safe-area-inset-left));bottom:max(16px,env(safe-area-inset-bottom));width:min(380px,calc(100vw - 32px));display:grid;grid-template-columns:92px 1fr;gap:12px;padding:12px 12px 12px 12px;border-radius:18px;background:linear-gradient(160deg,#2c1f3dee,#18121fee);border:1px solid #f3a9d866;box-shadow:0 14px 40px #000a,0 0 0 1px #ffffff10 inset;color:var(--ink,#f9eff9);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transform:translateY(130%);opacity:0;transition:transform .5s cubic-bezier(.2,.9,.25,1.15),opacity .35s}
.ap-pop.in{transform:none;opacity:1}
.ap-pop[hidden]{display:none}
.ap-thumb{position:relative;width:92px;aspect-ratio:9/16;border-radius:12px;overflow:hidden;background:#0b0a10;border:1px solid #ffffff22;cursor:pointer;padding:0}
.ap-thumb video,.ap-thumb img{display:block;width:100%;height:100%;object-fit:cover}
.ap-thumb span{position:absolute;inset:auto 0 0 0;padding:4px 0;font:700 10px/1 ui-monospace,monospace;letter-spacing:.06em;text-align:center;background:linear-gradient(0deg,#000c,#0000);color:#fff}
.ap-body{min-width:0;display:grid;align-content:start;gap:6px;padding-right:22px}
.ap-eyebrow{font:700 10px/1.2 ui-monospace,monospace;letter-spacing:.1em;color:var(--pink,#f3a9d8);text-transform:uppercase}
.ap-body h3{margin:0;font-size:19px;line-height:1.15}
.ap-body p{margin:0;font-size:13px;line-height:1.4;color:var(--muted,#bdb0cb)}
.ap-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
.ap-actions a,.ap-actions button{min-height:40px;padding:8px 12px;border-radius:10px;font-size:13px}
.ap-actions a.ap-play{background:var(--lime,#daed9f);color:#222619;border:1px solid var(--lime,#daed9f);font-weight:750;text-decoration:none;display:inline-flex;align-items:center}
.ap-x{position:absolute;top:6px;right:6px;width:32px;height:32px;min-height:0;padding:0!important;border-radius:99px!important;display:grid;place-items:center;font-size:16px;line-height:1;background:#ffffff0f!important}
.ap-panel .ap-row{display:grid;grid-template-columns:84px 1fr;gap:12px;align-items:start}
.ap-panel .ap-thumb{width:84px}
.ap-panel h3{margin:0 0 4px}
.ap-dlg{border:1px solid #f3a9d866;border-radius:18px;padding:0;background:#0b0a10;color:var(--ink,#f9eff9);width:min(420px,92vw);max-height:92vh;overflow:hidden}
.ap-dlg::backdrop{background:#0a0710d9;backdrop-filter:blur(4px)}
.ap-dlg video{display:block;width:100%;max-height:calc(92vh - 64px);aspect-ratio:9/16;object-fit:contain;background:#000}
.ap-dlg .ap-bar{display:flex;gap:8px;align-items:center;justify-content:space-between;padding:10px 12px}
.ap-dlg .ap-bar strong{font-size:14px;min-width:0;line-height:1.25}
.ap-dlg .ap-bar span{display:flex;gap:8px;flex:none}
.ap-dlg .ap-bar a,.ap-dlg .ap-bar button{min-height:40px;padding:8px 12px;font-size:13px;white-space:nowrap}
@media(max-width:780px){.ap-pop{left:12px;right:12px;bottom:max(12px,env(safe-area-inset-bottom));width:auto;grid-template-columns:72px 1fr}.ap-pop .ap-thumb{width:72px}.ap-body h3{font-size:17px}.ap-body p{font-size:12px}}
@media(prefers-reduced-motion:reduce){.ap-pop{transition:none}}
`;

function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

function thumb(label) {
  // Muted looping preview; a still for reduced motion or when autoplay is blocked (Low Power Mode).
  const b = el(`<button type="button" class="ap-thumb" aria-label="Watch the Angel Machine trailer"><span>${label}</span></button>`);
  if (reduce) {
    b.prepend(el(`<img src="${MEDIA}angel-preview.jpg" alt="">`));
  } else {
    const v = el(`<video src="${MEDIA}angel-preview.mp4" poster="${MEDIA}angel-preview.jpg" muted loop playsinline preload="metadata" aria-hidden="true"></video>`);
    b.prepend(v);
    v.play().catch(() => {});
  }
  b.addEventListener('click', openTrailer);
  return b;
}

let dlg = null;
function openTrailer() {
  if (!dlg) {
    dlg = el(`<dialog class="ap-dlg" aria-label="The Angel Machine trailer">
      <video src="${MEDIA}angel-machine-trailer.mp4" poster="${MEDIA}angel-machine-trailer.jpg" controls playsinline preload="none"></video>
      <div class="ap-bar"><strong>The Angel Machine · trailer</strong><span><a class="button" href="${GAME}">Play it ▸</a> <button type="button" data-close>Close</button></span></div>
    </dialog>`);
    document.body.append(dlg);
    const v = dlg.querySelector('video');
    dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('close', () => v.pause());
  }
  dlg.showModal();
  dlg.querySelector('video').play().catch(() => {});
}

function panel() {
  // Always-there preview in the side column, so the trailer is still findable after the pop-up is closed.
  const aside = document.querySelector('aside.controls');
  if (!aside || document.getElementById('angelPromo')) return;
  const s = el(`<section class="panel section ap-panel" id="angelPromo"><div class="eyebrow">NOW IN MALL WORLD</div>
    <div class="ap-row"><div class="ap-t"></div><div><h3>The Angel Machine</h3>
    <p class="note" style="margin-top:0">The first boss. Tune the stained glass, break Seal 444's eight locks and free the Wakeful.</p>
    <div class="buttons"><a class="button" href="${GAME}">Play it ▸</a><button type="button" data-trailer>Trailer ▶</button></div></div></div></section>`);
  s.querySelector('.ap-t').replaceWith(thumb('▶ 0:40'));
  s.querySelector('[data-trailer]').addEventListener('click', openTrailer);
  const after = document.getElementById('reactions');
  after ? after.after(s) : aside.append(s);
}

function popup() {
  // The macaron note goes first; wait until it's closed so the two don't stack.
  if (document.querySelector('.mm')) { document.addEventListener('kt-macarons-closed', () => setTimeout(popup, 4000), { once: true }); return; }
  if (document.querySelector('.stage.playing')) return;   // never over KT's live play
  if (!FORCE && Date.now() - store.get() < QUIET_DAYS * 864e5) return;
  const p = el(`<aside class="ap-pop" role="complementary" aria-label="New in Mall World: the Angel Machine">
    <div class="ap-t"></div>
    <div class="ap-body"><div class="ap-eyebrow">New · Mall World's first boss</div><h3>The Angel Machine</h3>
    <p>Break Seal 444. Free the Wakeful. Chapter II waits behind it.</p>
    <div class="ap-actions"><a class="ap-play" href="${GAME}">Play it ▸</a><button type="button" data-trailer>Trailer ▶</button></div></div>
    <button type="button" class="ap-x" aria-label="Close">×</button></aside>`);
  p.querySelector('.ap-t').replaceWith(thumb('▶ PREVIEW'));
  p.querySelector('[data-trailer]').addEventListener('click', openTrailer);
  const close = () => { store.set(); p.classList.remove('in'); setTimeout(() => p.remove(), reduce ? 0 : 450); };
  p.querySelector('.ap-x').addEventListener('click', close);
  p.querySelector('.ap-play').addEventListener('click', store.set);
  // Step aside when a visitor starts talking to KT.
  document.getElementById('stageStart')?.addEventListener('click', close, { once: true });
  document.querySelectorAll('[data-watch]').forEach(b => b.addEventListener('click', close, { once: true }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && p.isConnected && !dlg?.open) close(); });
  document.body.append(p);
  requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('in')));
  // KT waves at it.
  setTimeout(() => document.querySelector('[data-react="wave"]')?.click(), 500);
}

document.head.append(el(`<style id="angel-promo-style">${css}</style>`));
panel();
const show = () => setTimeout(popup, FORCE ? 300 : 4000);
document.visibilityState === 'visible' ? show() : document.addEventListener('visibilitychange', show, { once: true });

// Put the longer route next to the four existing Watch KT Play buttons.
const watchButtons = document.querySelector('#watch .buttons');
if (watchButtons) {
  const roam = document.createElement('a');
  roam.href = './roam.html';
  roam.textContent = '✦ Roam Mall World';
  roam.style.cssText = 'align-self:center;padding:10px 15px;border-radius:24px;background:#bafadf;color:#211634;font-weight:650';
  watchButtons.prepend(roam);
}
