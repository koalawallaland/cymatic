import { THREADS, HISTORY, QUESTIONS, inThread } from './history.js?v=2';
const $ = s => document.querySelector(s), root = document.documentElement, q = new URLSearchParams(location.search);
const two = (en, zh) => `<span class="en">${en}</span><span class="zh">${zh}</span>`;
const zh = () => root.dataset.lang === 'zh';

$('#line').innerHTML = HISTORY.map(h => {
  const who = h.out ? two('Not ARPA', '不屬於 ARPA') : h.v ? two('Vallée', '瓦萊') : '';
  const link = (s, u) => `<a href="${u}" target="_blank" rel="noopener noreferrer" lang="en">${s}</a>`;
  return `<li id="y-${h.id}" class="${h.out ? 'out' : h.v ? 'v' : ''}"><div class="y">${h.y}${who ? `<span class="who">${who}</span>` : ''}</div><div><h3>${two(h.en, h.zh)}</h3><p>${two(h.d, h.dz)}</p><p class="src">${two('Source: ', '出處：')}${link(h.s, h.u)}${[[h.s2, h.u2], [h.s3, h.u3]].map(([s, u]) => s ? two('; ', '；') + link(s, u) : '').join('')}</p></div></li>`;
}).join('');
// The floating eye watches the pointer, or your last tap.
const iris = $('.eye .iris'), eye = $('.eye');
addEventListener('pointermove', e => { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const b = eye.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160);
  iris.setAttribute('transform', `translate(${(x / d * 19 * k).toFixed(1)} ${(y / d * 7 * k - 3).toFixed(1)})`); }, { passive: true });
addEventListener('pointerdown', e => iris.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: e.clientX, clientY: e.clientY })), { passive: true });
let thread = THREADS.some(t => t[0] === q.get('thread')) ? q.get('thread') : 'all';
$('#filters').innerHTML = THREADS.map(([k, e, z]) => `<button type="button" data-k="${k}">${two(e, z)}</button>`).join('');
function filter(k) {
  thread = k; const on = new Set(inThread(k).map(h => h.id));
  for (const h of HISTORY) $('#y-' + h.id).hidden = !on.has(h.id);
  document.querySelectorAll('#filters button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
  $('#count').innerHTML = two(`${on.size} entries`, `${on.size} 則`);
}
$('#filters').addEventListener('click', e => { const b = e.target.closest('button'); if (b) filter(b.dataset.k); });
filter(thread);

// FORUM sketch. Text goes in with textContent and stays on the page.
const say = (list, name, text, cls) => {
  const li = document.createElement('li'), b = document.createElement('b');
  b.append(...['en', 'zh'].map((l, i) => { const s = document.createElement('span'); s.className = l; s.textContent = name[i] + (i ? '：' : ': '); return s; }));
  const body = document.createElement('span');
  if (Array.isArray(text)) body.append(...['en', 'zh'].map((l, i) => { const s = document.createElement('span'); s.className = l; s.textContent = text[i]; return s; })); else body.textContent = text;
  if (cls) li.className = cls; li.append(b, body); $(list).append(li);
  while ($(list).children.length > 6) $(list).firstChild.remove();
};
const FRIEND = ['Friend', '朋友'], hello = ['Anyone here?', '有人在嗎？'];
say('#room', FRIEND, hello); say('#friend', FRIEND, hello);
$('#say').addEventListener('submit', e => {
  e.preventDefault(); const text = $('#msg').value.trim(); if (!text) { $('#msg').focus(); return; }
  const mode = new FormData(e.target).get('mode');
  if (mode === 'whisper') say('#friend', ['You, whispering', '你（悄悄話）'], text, 'w');
  else for (const l of ['#room', '#friend']) say(l, mode === 'anon' ? ['Someone', '某人'] : ['You', '你'], text);
  $('#msg').value = ''; $('#msg').focus();
});

// Program card
const KEY = 'karpa-card'; let mine; try { mine = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (!Array.isArray(mine) || mine.length !== QUESTIONS.length || mine.some(s => s !== null && typeof s !== 'string')) mine = QUESTIONS.map(() => null); // null: still the example
$('#qs').innerHTML = QUESTIONS.map(([e, z], i) => `<label class="q">${two(`${i + 1}. ${e}`, `${i + 1}. ${z}`)}<textarea rows="1" maxlength="160" data-i="${i}"></textarea></label>`).join('');
const boxes = [...document.querySelectorAll('#qs textarea')];
const grow = b => { b.style.height = 'auto'; b.style.height = b.scrollHeight + 'px'; };
const fill = () => boxes.forEach((b, i) => { b.value = mine[i] ?? QUESTIONS[i][zh() ? 3 : 2]; grow(b); });
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch {} };
const tell = (e, z) => { $('#told').innerHTML = two(e, z); };
$('#qs').addEventListener('input', e => { grow(e.target); mine[+e.target.dataset.i] = e.target.value; keep(); $('#ink').hidden = true; tell('', ''); });
addEventListener('resize', () => boxes.forEach(grow));
$('#clear').addEventListener('click', () => {
  const before = [...mine]; mine = QUESTIONS.map(() => ''); fill(); keep(); $('#ink').hidden = true; tell('Blank card. Start with number one. ', '空白卡片。從第一題開始吧。 ');
  const undo = document.createElement('button'); undo.type = 'button'; undo.innerHTML = two('Undo', '復原'); $('#told').append(undo);
  undo.addEventListener('click', () => { mine = before; fill(); keep(); tell('Your answers are back.', '答案回來了。'); boxes[0].focus(); });
});
$('#stamp').addEventListener('click', () => {
  const gap = boxes.find(b => !b.value.trim());
  if (gap) { $('#ink').hidden = true; tell(`Number ${+gap.dataset.i + 1} still needs an answer.`, `第 ${+gap.dataset.i + 1} 題還沒回答。`); gap.focus(); return; }
  $('#ink').hidden = true; void $('#ink').offsetWidth; $('#ink').hidden = false; tell('Approved. Go build it.', '核准了，去做吧。');
});
$('#save').addEventListener('click', async () => {
  await document.fonts.ready;
  const W = 1080, c = document.createElement('canvas'), x = c.getContext('2d'), word = '"Syne","Noto Sans TC","PingFang TC",sans-serif', body = '"Atkinson Hyperlegible","Noto Sans TC","PingFang TC",sans-serif';
  const wrap = (t, w) => { const out = []; let l = ''; for (const p of t.match(/[\u2e80-\uffef]|[^\s\u2e80-\uffef]+\s*|\s+/g) || ['']) { if (l && x.measureText(l + p).width > w) { out.push(l); l = p; } else l += p; } out.push(l); return out; };
  const rows = []; let y = 250;
  boxes.forEach((b, i) => { x.font = `700 28px ${body}`; const a = wrap(`${i + 1}. ${QUESTIONS[i][zh() ? 1 : 0]}`, W - 160); x.font = `400 34px ${body}`; const t = wrap(b.value.trim() || '—', W - 160); rows.push([y, a, t]); y += a.length * 36 + t.length * 44 + 46; });
  c.width = W; c.height = y + 70; x.fillStyle = '#fff6ea'; x.fillRect(0, 0, W, c.height); x.fillStyle = '#ff7ab8'; x.fillRect(0, 0, W, 14);
  x.fillStyle = '#2a1c33'; x.font = `800 92px ${word}`; x.fillText('KARPA', 80, 136); x.font = `700 30px ${body}`; x.fillText(zh() ? '計畫卡' : 'Program card', 84, 184);
  for (const [t, a, b] of rows) { let p = t; x.fillStyle = '#e3cfc6'; x.fillRect(80, p - 40, W - 160, 2); x.fillStyle = '#2a1c33'; x.font = `700 28px ${body}`; for (const l of a) { x.fillText(l, 80, p); p += 36; } x.fillStyle = '#7a1450'; x.font = `400 34px ${body}`; p += 6; for (const l of b) { x.fillText(l, 80, p); p += 44; } }
  if (!$('#ink').hidden) { x.save(); x.translate(W - 220, 130); x.rotate(-.15); x.strokeStyle = x.fillStyle = '#b31872'; x.lineWidth = 8; x.strokeRect(-140, -62, 280, 124); x.textAlign = 'center'; x.font = `800 50px ${word}`; x.fillText('KARPA', 0, -4); x.font = `700 32px ${word}`; x.fillText(zh() ? '核准' : 'Approved', 0, 40); x.restore(); }
  c.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'karpa-program-card.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); tell('Picture saved.', '圖片已儲存。'); });
});

const names = { en: ['Language', 'Show', 'How to send it'], zh: ['語言', '顯示', '傳送方式'] };
function lang(l, save) {
  root.dataset.lang = l; root.lang = l === 'zh' ? 'zh-Hant-TW' : 'en';
  ['.langs', '#filters', '.modes'].forEach((s, i) => $(s).setAttribute('aria-label', names[l][i]));
  document.title = l === 'zh' ? 'KARPA：一個小機構，和它致敬的大機構 — koalawallaland' : 'KARPA: a small agency and the big one it’s named after — koalawallaland';
  document.querySelectorAll('[data-lang-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.langSet === l));
  if (save) { const p = new URL(location); p.searchParams.set('lang', l); history.replaceState(null, '', p); try { localStorage.setItem('karpa-lang', l); } catch {} }
  fill();
}
let saved; try { saved = localStorage.getItem('karpa-lang'); } catch {}
lang(['en', 'zh'].includes(q.get('lang')) ? q.get('lang') : saved || (/^zh/i.test(navigator.language) ? 'zh' : 'en'));
document.querySelectorAll('[data-lang-set]').forEach(b => b.addEventListener('click', () => lang(b.dataset.langSet, true)));
document.fonts?.ready.then(() => boxes.forEach(grow));
if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
