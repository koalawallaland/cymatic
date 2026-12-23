// KT Live: a small pop-up that says KT makes things up (KT: "prone to hallucinations and may have eaten too many
// magic macarons"). Self-contained, like angel-promo.js. ?macarons shows it again, for checking.
const KEY = 'kt-live-macarons', DAYS = 30;
const seen = () => { try { return Date.now() - (Number(localStorage.getItem(KEY)) || 0) < DAYS * 864e5; } catch { return false; } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Our own pixel macaron, 20 x 13. o outline, l light, m main, d dark, c cream. The last one has a bite out of it.
const SHELL = ['....oooooooooooo....', '..oollllllllmmmmoo..', '.ollllllmmmmmmmmmmo.', 'ollmmmmmmmmmmmmmmmdo', 'ommmmmmmmmmmmmmmmddo', 'odmdmdmdmdmdmdmdmddo', '.occcccccccccccccco.', '.occcccccccccccccco.', 'odmdmdmdmdmdmdmdmddo', 'ommmmmmmmmmmmmmmdddo', '.odmmmmmmmmmmmmdddo.', '..oodddddddddddddoo.', '....oooooooooooo....'];
const BITE = ['....ooooooo.........', '..oolllllllo........', '.olllllmmmo.........', 'ollmmmmmmmmo........', 'ommmmmmmmmmo........', 'odmdmdmdmdo.........', '.occcccccco......m..', '.occccccccco........', 'odmdmdmdmdmo...m....', 'ommmmmmmmmo.........', '.odmmmmmmmdo.....m..', '..ooddddddo.........', '....oooooo..........'];
const COLORS = [['#ffe0f3', '#f3a9d8', '#c56fa9'], ['#e9ddff', '#b9a0f0', '#8467c4'], ['#f4fbd6', '#daed9f', '#9fb75f']];
function macaron(rows, [l, m, d], x, y) {
  const fill = { o: '#3b2550', l, m, d, c: '#fff6ea' }; let s = '';
  rows.forEach((row, j) => { for (let i = 0; i < row.length;) { const c = row[i]; let n = 1; while (row[i + n] === c) n++; if (c !== '.') s += `<rect x="${x + i}" y="${y + j}" width="${n}" height="1" fill="${fill[c]}"/>`; i += n; } });
  return s;
}
const art = `<svg viewBox="0 0 68 15" shape-rendering="crispEdges" aria-hidden="true">${macaron(SHELL, COLORS[0], 1, 1)}${macaron(SHELL, COLORS[1], 24, 1)}${macaron(BITE, COLORS[2], 47, 1)}</svg>`;

const css = `
.mm{position:fixed;z-index:61;right:max(16px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));width:min(340px,calc(100vw - 24px));border:2px solid #f3a9d8;border-radius:14px;overflow:hidden;background:#211b2c;color:var(--ink,#f9eff9);box-shadow:0 14px 40px #000a,5px 5px 0 #b9a0f055;transform:translateY(24px);opacity:0;transition:transform .35s cubic-bezier(.2,1.3,.4,1),opacity .25s}
.mm.in{transform:none;opacity:1}
.mm-bar{display:flex;align-items:center;justify-content:space-between;padding:0 0 0 12px;background:linear-gradient(90deg,#f3a9d8,#b9a0f0);color:#2a1838;font:700 12px/1 ui-monospace,monospace;letter-spacing:.06em}
.mm-bar button{width:44px;height:44px;padding:0;border:0;border-radius:0;background:none;color:inherit;font-size:19px;line-height:1}.mm-bar button:hover{background:#2a183822}
.mm-body{padding:16px 16px 14px;text-align:center}.mm-body svg{display:block;width:min(238px,88%);margin:0 auto 14px}
.mm-body h2{font-size:17px;margin:0 0 6px}.mm-body p{margin:0 0 14px;font-size:14px;line-height:1.45;color:var(--muted,#bdb0cb)}.mm-body>button{min-height:44px;width:100%;background:var(--lime,#daed9f);border-color:var(--lime,#daed9f);color:#222619}
@media(max-width:780px){.mm{right:12px;left:12px;width:auto;max-width:380px;margin:auto}}
@media(prefers-reduced-motion:reduce){.mm{transition:none}}`;

function show() {
  if (document.querySelector('.mm, .stage.playing')) return;
  const box = document.createElement('section'); box.className = 'mm'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'A note about KT');
  box.innerHTML = `<style>${css}</style><div class="mm-bar"><span>magic_macarons.exe</span><button type="button" aria-label="Close">×</button></div>
    <div class="mm-body">${art}<h2>KT is prone to hallucinations</h2><p>She may have eaten too many magic macarons 😅 Enjoy the ride, but don’t take her word for it.</p><button type="button">Got it</button></div>`;
  const onKey = e => { if (e.key === 'Escape') close(); };
  function close() {
    if (!box.isConnected || box.dataset.shut) return; box.dataset.shut = '1';
    try { localStorage.setItem(KEY, String(Date.now())); } catch {}
    document.removeEventListener('keydown', onKey); box.classList.remove('in');
    setTimeout(() => { box.remove(); document.dispatchEvent(new Event('kt-macarons-closed')); }, reduce ? 0 : 300);
  }
  box.querySelectorAll('button').forEach(b => b.addEventListener('click', close));
  document.querySelectorAll('[data-watch]').forEach(b => b.addEventListener('click', close, { once: true }));
  document.addEventListener('keydown', onKey); document.body.append(box);
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('in')));
}
if (new URLSearchParams(location.search).has('macarons') || !seen()) setTimeout(show, 1200);
