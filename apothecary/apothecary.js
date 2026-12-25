import { GROUPS, PLANTS, STONES, HITS, inGroup, nearest } from './remedies.js?v=2';
import { jar, plant, gem } from './art.js?v=2';
const $ = s => document.querySelector(s), root = document.documentElement;
const two = (en, zh) => `<span class="en">${en}</span><span class="zh">${zh}</span>`;
const narrow = matchMedia('(max-width: 860px)');
const T = {
  en: { title: 'The Apothecary: Hildegard’s medicine cabinet — koalawallaland', labels: { '.langs': 'Language', '#filters': 'What is it for?', '#shelf': 'Jars', '#hour': 'Hour of the day', '#stones': 'Stones', '#dots': '212 claims. 30 match modern use; about 7 would by luck.' } },
  zh: { title: '藥草鋪：希爾德嘉的藥櫃 — koalawallaland', labels: { '.langs': '語言', '#filters': '用途', '#shelf': '藥罐', '#hour': '一天中的時辰', '#stones': '寶石', '#dots': '212 項用法，30 項與現代用途相符；純靠運氣約 7 項。' } }
};

/* the cabinet */
const card = $('#card'), shelf = $('#shelf'); let group = 'all', open = null, from = null;
$('#filters').innerHTML = GROUPS.map(([id, en, zh]) => `<button type="button" data-g="${id}" aria-pressed="${id === 'all'}">${two(en, zh)}</button>`).join('');
shelf.innerHTML = PLANTS.map(p => `<li data-id="${p.id}"><button type="button" class="jar" data-p="${p.id}" aria-pressed="false">${jar(p)}${p.poison ? `<em class="tag">${two('Poison', '有毒')}</em>` : p.warn ? `<em class="tag soft">${two('Risky', '有風險')}</em>` : ''}<b>${two(p.en, p.zh)}</b><i lang="gmh">${p.her}</i></button></li>`).join('');
function fill(p) {
  $('#card-body').innerHTML = `<div class="card-top"><svg viewBox="0 0 100 112" aria-hidden="true">${plant(p)}</svg><div><h3 id="card-name">${two(p.en, p.zh)}</h3><p class="meta">${two(`${p.her}, plant ${p.ch}. ${p.hot ? 'Warm' : 'Cold'} by nature.`, `${p.her}，植物篇第 ${p.ch} 章。性${p.hot ? '溫熱' : '寒涼'}。`)}</p></div></div>
  ${p.poison ? `<p class="flag">${two('Poisonous. Look, don’t touch.', '有毒。只能看，不能碰。')}</p>` : p.warn ? `<p class="flag soft">${two('Risky. Not one to try.', '有風險，請勿嘗試。')}</p>` : ''}
  <h4>${two('What she says', '她怎麼說')}</h4><p>${two(p.say, p.sayZh)}</p><p class="la" lang="la">“${p.la}”</p>
  ${p.now ? `<h4>${two('What we know now', '現在怎麼看')}</h4><p>${two(p.now, p.nowZh)}${p.u ? ` <a href="${p.u}" target="_blank" rel="noopener noreferrer">${two('Source', '來源')}</a>` : ` <span class="meta">${two('(General safety advice.)', '（一般安全提醒。）')}</span>`}</p>` : `<p class="none">${two('We haven’t checked this one against modern evidence.', '這一味尚未與現代證據比對。')}</p>`}`;
}
function show(p, btn) {
  fill(p); open = p.id; from = btn || from;
  shelf.querySelectorAll('.jar').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p.id));
  if (narrow.matches) { if (btn && !card.open) card.showModal(); } else card.setAttribute('open', ''); // not show(): that moves focus and scrolls the page
  card.scrollTop = 0;
}
shelf.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) show(PLANTS.find(p => p.id === b.dataset.p), b); });
$('#close').addEventListener('click', () => card.close());
card.addEventListener('click', e => { if (e.target === card && narrow.matches) card.close(); });
card.addEventListener('close', () => { if (narrow.matches && from) from.focus({ preventScroll: true }); });
narrow.addEventListener('change', () => { if (card.open) card.close(); if (!narrow.matches) { const l = inGroup(group); show(l.find(p => p.id === open) || l[0]); } });
$('#filters').addEventListener('click', e => {
  const b = e.target.closest('[data-g]'); if (!b) return; group = b.dataset.g;
  $('#filters').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const list = inGroup(group), ids = new Set(list.map(p => p.id));
  shelf.querySelectorAll('li').forEach(li => { li.hidden = !ids.has(li.dataset.id); });
  $('#count').innerHTML = two(`${list.length} jars`, `${list.length} 罐`);
  if (!narrow.matches && !ids.has(open)) show(list[0]);
});
$('#count').innerHTML = two(`${PLANTS.length} jars`, `${PLANTS.length} 罐`);

/* a day of stones */
const sky = $('#sky'), hour = $('#hour');
const day = STONES.filter(s => s.h !== undefined), odd = STONES.filter(s => s.sky);
$('#stones').innerHTML = day.map((s, i) => `<button type="button" class="gem ${i % 2 ? 'low' : ''}" style="--x:${s.h / 12};--c:${s.c}" data-s="${s.id}" aria-pressed="false" aria-label="${s.en}">${gem(s)}</button>`).join('');
$('#odd').innerHTML = odd.map(s => `<button type="button" data-s="${s.id}" aria-pressed="false">${gem(s)}${two(`${s.en}: ${s.when.toLowerCase()}`, `${s.zh}：${s.whenZh}`)}</button>`).join('');
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const KEYS = [[0, [64, 36, 92], [255, 158, 150]], [2.5, [70, 92, 190], [255, 205, 190]], [6, [60, 128, 226], [190, 236, 255]], [9, [82, 98, 200], [255, 222, 170]], [12, [48, 24, 84], [255, 112, 116]]];
function paint(h) {
  let i = 0; while (i < KEYS.length - 2 && h > KEYS[i + 1][0]) i++;
  const [a, b] = [KEYS[i], KEYS[i + 1]], t = (h - a[0]) / (b[0] - a[0]);
  sky.style.setProperty('--top', `rgb(${mix(a[1], b[1], t)})`); sky.style.setProperty('--low', `rgb(${mix(a[2], b[2], t)})`);
  sky.style.setProperty('--sx', h / 12); sky.style.setProperty('--sy', Math.sin(Math.PI * h / 12));
}
function stone(s, move) {
  if (move && s.h !== undefined) { hour.value = s.h; }
  sky.dataset.sky = s.sky || 'day'; paint(s.sky === 'halo' ? 4 : +hour.value);
  document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s.id));
  hour.setAttribute('aria-valuetext', root.dataset.lang === 'zh' ? `${s.whenZh}，${s.zh}` : `${s.when}, ${s.en}`);
  if ($('#stone').dataset.id === s.id) return;
  $('#stone').dataset.id = s.id;
  $('#stone').innerHTML = `<h3>${two(s.en, s.zh)}</h3><p class="meta">${two(`${s.when}. Stone ${s.ch}.`, `${s.whenZh}。寶石篇第 ${s.ch} 章。`)}</p><p>${two(s.say, s.sayZh)}</p><p class="la" lang="la">“${s.la}”</p>`;
}
hour.addEventListener('input', () => stone(nearest(+hour.value)));
document.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => stone(STONES.find(s => s.id === b.dataset.s), true)));

/* 212 claims */
$('#dots').innerHTML = Array.from({ length: HITS.claims }, (_, i) => `<i class="${i < HITS.matched ? 'hit' : ''}${i < Math.round(HITS.chance) ? ' luck' : ''}"></i>`).join('');

/* language */
function lang(l, save) {
  root.dataset.lang = l; root.lang = l === 'zh' ? 'zh-Hant-TW' : 'en'; document.title = T[l].title;
  for (const [s, v] of Object.entries(T[l].labels)) $(s).setAttribute('aria-label', v);
  day.forEach(s => $(`.gem[data-s=${s.id}]`).setAttribute('aria-label', l === 'zh' ? s.zh : s.en));
  document.querySelectorAll('[data-lang-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.langSet === l));
  stone(STONES.find(s => s.id === $('#stone').dataset.id) || day[0]);
  if (!save) return;
  const p = new URL(location); p.searchParams.set('lang', l); history.replaceState(null, '', p);
  try { localStorage.setItem('apothecary-lang', l); } catch {}
}
let saved; try { saved = localStorage.getItem('apothecary-lang'); } catch {}
const asked = new URLSearchParams(location.search).get('lang');
stone(day[0], true);
lang(['en', 'zh'].includes(asked) ? asked : saved || (/^zh/i.test(navigator.language) ? 'zh' : 'en'));
document.querySelectorAll('[data-lang-set]').forEach(b => b.addEventListener('click', () => lang(b.dataset.langSet, true)));
if (!narrow.matches) show(PLANTS.find(p => p.id === 'fennel'));
