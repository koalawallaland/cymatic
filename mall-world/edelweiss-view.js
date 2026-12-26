// The Council Room's fourth sitting, on screen: seal, sketch, answer, reveal. Rules: edelweiss-viewing.js.
// Each session also goes to the site's shared research log (kwl-assets/research-session.js) as source "viewing", if it loaded.
import * as V from './edelweiss-viewing.js?v=1';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const place = r => Number.isInteger(r) ? ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'][r - 1] : `${r} (a tie)`;

export function mountViewing(box, { onClose = () => {}, sound = () => {}, store = globalThis.localStorage, kid = null } = {}) {
  let views = V.load(store), sealed = null, answers = {}, sketch = null, step = 'seal';
  const tally = () => { const s = V.summary(views); return s.n ? `<p class="tally">${s.n} session${s.n === 1 ? '' : 's'} · the target came first ${s.firsts} time${s.firsts === 1 ? '' : 's'} (luck alone: about ${s.expected}) · its average place ${s.mean} (luck: ${s.chanceMean})</p>` : ''; };
  function draw() {
    if (kid) box.innerHTML = step === 'seal' ? kid.seal() : step === 'sketch' ? kid.sketch() : step === 'ask' ? kid.ask(V.DESCRIPTORS, answers) : kid.reveal(V.judge(sealed, answers), sketch);
    else words(); if (step === 'sketch') pad(box.querySelector('#vSketch'));
    box.querySelector('button.go')?.focus({ preventScroll: true }); box.scrollTop = 0;
  }
  function words() {
    if (step === 'seal') box.innerHTML = `<h2>Remote viewing</h2><p class="zh" lang="zh-Hant">遙視</p>
      <p>The circle didn’t only listen. On some nights one of them sealed a picture away, and the others drew what they saw. The W4TCHERS see through cameras; this is the one kind of seeing they can’t watch. <span class="ph">[ph]</span></p>
      <p class="zh" lang="zh-Hant">這圈人不只是聽。有些夜裡，一個人把一張圖封起來，其他人畫出他們看見的東西。W4TCHERS 用鏡頭看；這是他們看不到的那種看。</p>
      <p>A target is chosen at random the moment you seal it, before you draw anything. The targets are eight of KT’s own photographs.</p>${tally()}
      <button class="go" data-a="seal">Seal a target</button><button data-a="close">Back to the table</button>`;
    if (step === 'sketch') box.innerHTML = `<p class="coord">${esc(sealed.coord)}</p><p class="small">Sealed at ${new Date(sealed.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. Nobody, including this page, will show it until you’re done.</p>
      <p><b>Draw the first shapes that come.</b> Lines, masses, light and dark. Try not to name things.</p><p class="zh" lang="zh-Hant">畫出最先出現的形狀。線條、塊面、明暗。盡量不要說出它是什麼。</p>
      <canvas id="vSketch" width="600" height="600" aria-label="Your sketch. Draw with a finger or mouse."></canvas>
      <div class="row"><button data-a="clear">Clear</button><button class="go" data-a="ask">Next: a few questions</button></div>`;
    if (step === 'ask') box.innerHTML = `<p class="coord">${esc(sealed.coord)}</p><p><b>Is it there?</b> Leave anything you don’t feel as “not sure”. Only yes and no are scored.</p><p class="zh" lang="zh-Hant">有嗎？感覺不到的就留「不確定」。只有「有」和「沒有」會計分。</p>
      <div class="qs">${V.DESCRIPTORS.map(d => `<div class="q" role="group" aria-label="${esc(d.q)}"><span>${esc(d.q)} <span class="zh" lang="zh-Hant">${d.zh}</span></span>${[['y', 'Yes', true], ['n', 'No', false], ['u', 'Not sure', undefined]].map(([k, l, v]) => `<button data-q="${d.id}" data-v="${k}" aria-pressed="${answers[d.id] === v}">${l}</button>`).join('')}</div>`).join('')}</div>
      <button class="go" data-a="reveal">Show me the target</button>`;
    if (step === 'reveal') { const j = V.judge(sealed, answers), t = j.target;
      box.innerHTML = `<p class="coord">${esc(sealed.coord)}</p><div class="pair"><figure><img src="${t.img}" alt="${esc(t.en)}"><figcaption>${esc(t.en)} <span class="zh" lang="zh-Hant">${t.zh}</span></figcaption></figure><figure>${sketch ? `<img src="${sketch}" alt="Your sketch">` : '<div class="nosketch">No sketch</div>'}<figcaption>Your sketch</figcaption></figure></div>
        <p class="verdict">${j.n ? `Your answers fit this target on <b>${j.hit} of ${j.n}</b>. They fit an average target on ${j.average}. Among all eight, this one came <b>${place(j.rank)}</b>.` : 'You left every question as “not sure”, so there is nothing to score. The sketch is still yours to compare.'}</p>
        ${j.n ? `<p class="small">${j.first ? 'First place. Luck alone puts the target first about 1 time in 8, so one session can’t tell luck from seeing. Many sessions can.' : 'Luck alone puts the target first about 1 time in 8. What counts is how this goes over many sessions.'}</p>` : ''}
        <p class="zh" lang="zh-Hant">${j.n ? `你的答案和這張圖有 ${j.hit}／${j.n} 對上；八張裡它排第 ${j.rank}。` : '你全部留了「不確定」，所以沒有分數。'}</p>${tally()}
        <div class="row"><button class="go" data-a="again">Another session</button><button data-a="close">Back to the table</button></div>`; }
  }
  function pad(c) {   // a finger sketch on paper
    const g = c.getContext('2d'); g.fillStyle = '#f4ead8'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#2a1e2e'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round'; let on = false;
    const at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * c.width, (e.clientY - r.top) / r.height * c.height]; };
    c.addEventListener('pointerdown', e => { e.preventDefault(); on = true; c.setPointerCapture?.(e.pointerId); const [x, y] = at(e); g.beginPath(); g.moveTo(x, y); g.lineTo(x + .1, y); g.stroke(); });
    c.addEventListener('pointermove', e => { if (!on) return; const [x, y] = at(e); g.lineTo(x, y); g.stroke(); });
    for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, () => { on = false; });
  }
  function keep() { const c = box.querySelector('#vSketch'); if (!c) return; const s = document.createElement('canvas'); s.width = s.height = 240; s.getContext('2d').drawImage(c, 0, 0, 240, 240); sketch = s.toDataURL('image/jpeg', .7); }
  function finish() {
    let j; [views, j] = V.record(views, sealed, answers, store); sound(j.first ? 'plate' : 'letter');
    try { if (j.n && !kid) globalThis.CymaticResearch?.capture({ source: 'viewing', kind: 'observation', title: `Remote viewing ${sealed.coord}`, note: 'Council Room, Mall World. Target sealed at random before sketching; KT’s Jiufen photographs.', metrics: { place: { value: j.rank, unit: 'of 8', method: 'yes/no answers matched against every target; 1 is best' }, matched: { value: j.hit, unit: `of ${j.n}`, method: 'answers that fit the real target' } }, params: { target: j.target.id, answers } }); } catch { /* the log is optional */ }
  }
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.q) { const v = { y: true, n: false, u: undefined }[b.dataset.v]; if (v === undefined) delete answers[b.dataset.q]; else answers[b.dataset.q] = v; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); return; }
    const a = b.dataset.a;
    if (a === 'seal') { sealed = V.seal(); answers = {}; sketch = null; step = 'sketch'; sound('cross'); }
    if (a === 'clear') { const c = box.querySelector('#vSketch'), g = c.getContext('2d'); g.fillStyle = '#f4ead8'; g.fillRect(0, 0, c.width, c.height); return; }
    if (a === 'ask') { keep(); step = 'ask'; }
    if (a === 'reveal') { finish(); step = 'reveal'; }
    if (a === 'again') step = 'seal';
    if (a === 'close') { step = 'seal'; onClose(); return; }
    draw();
  });
  return { open() { views = V.load(store); if (step === 'reveal') step = 'seal'; draw(); }, state: () => ({ step, sealed, answers, views }) };
}
