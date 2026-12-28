// dream-book.js — the Book. The game keeps an illuminated book for each player: every real discovery becomes a page,
// and the picture on the page is drawn from what that player was doing at that moment (their pulse, their Resonance,
// the place, the minute), so no two books are the same. Pages can be saved as pictures. Nothing here needs a server.
// The page titles and lines are Claude's placeholders for Astra [ph]. The book is permanent and survives a restart.
const PAGES = [
  ['limbo', 'The morning ended', 'You noticed. That is the first thing it asks of you.', s => s.phase === 'limbo'],
  ['contact', 'Three tones under the noise', 'Someone was already listening.', s => s.phase === 'limbo' && s.step !== 'contact'],
  ['powered', 'One lamp', 'A single lit window, and the dark changes shape around it.', s => s.step === 'powered'],
  ['slip', 'The room was the morning again', 'For a few seconds. You did not imagine it.', s => s.slipping],
  ['lucid', 'You stayed', 'You knew it was a dream and you did not leave.', s => s.lucid],
  ['rest', 'After the edges closed in', 'You stopped. Then you could see where the ground was hurt.', s => s.sight],
  ['door', 'A door that wanted three notes', 'It was never a wall.', s => s.workshopDoor],
  ['scope', 'The instrument is not the source', 'It needs no current. It spelled anyway.', s => s.built],
  ['hail', 'Cut one open', 'The storm kept a record of itself in rings.', s => s.hail],
  ['ground', 'Ground, held', 'Something smaller than you did the work. You only kept time.', s => s.healed >= 1],
  ['crystal', 'What was inside the stone', 'It was ringing before you opened it.', s => s.crystals >= 1],
  ['tooth', 'A key that fits no lock', 'It lets you notice what was already there.', s => s.key],
  ['019', 'Chamber 019', 'Not on any map you were given.', s => s.door019],
  ['teeth', 'The doors were only ever listening', 'Each one carries a signature. So do you.', s => s.heard],
  ['lower', 'A Floor Between Floors', 'Everything is the color of old honey. Nothing has been put away.', s => s.lower],
  ['exit', 'The Other Side of Inside', "The door works. The world doesn't.", s => s.exits >= 1],
  ['ch1', 'After Closing', 'I thought I was trying to leave. I think I was being brought somewhere.', s => s.ended],
  ['all', 'All the ground you could reach', 'It is quieter now. You can hear farther.', s => s.healed >= 3],
];
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const PAL = ['#ffc2e0', '#d9c8ff', '#b9e6ff', '#fff3a8', '#c8f2d8', '#ffd9a8', '#f3c56b'];

export function paint(cv, page) {                               // a mandala whose every choice comes from the page's own numbers
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, r = rng(page.seed), cx = W / 2, cy = H * .44;
  g.fillStyle = '#17121f'; g.fillRect(0, 0, W, H); const bg = g.createRadialGradient(cx, cy, 10, cx, cy, W * .7); bg.addColorStop(0, '#3a2a55'); bg.addColorStop(1, '#17121f'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { g.fillStyle = '#ffffff' + (20 + Math.floor(r() * 50)).toString(16); g.fillRect(r() * W, r() * H, 1.4, 1.4); }
  const fold = 5 + Math.floor(r() * 8), rings = 3 + Math.round(page.res / 22), R = W * .36, slow = Math.max(.4, 1 - (page.bpm - 48) / 140);
  g.save(); g.translate(cx, cy);
  for (let k = rings; k >= 1; k--) { const rr = R * k / rings, col = PAL[Math.floor(r() * PAL.length)], petal = .25 + r() * .5, kind = Math.floor(r() * 3);
    for (let i = 0; i < fold; i++) { g.save(); g.rotate(i / fold * Math.PI * 2 + k * .21 * slow); g.strokeStyle = col + 'cc'; g.fillStyle = col + '2e'; g.lineWidth = 1.6;
      g.beginPath(); if (kind === 0) { g.moveTo(0, -rr * .35); g.quadraticCurveTo(rr * petal, -rr * .7, 0, -rr); g.quadraticCurveTo(-rr * petal, -rr * .7, 0, -rr * .35); }
      else if (kind === 1) { g.moveTo(0, -rr); g.lineTo(rr * petal * .5, -rr * .6); g.lineTo(0, -rr * .3); g.lineTo(-rr * petal * .5, -rr * .6); g.closePath(); }
      else g.arc(0, -rr * .72, rr * .22 * (.6 + petal), 0, 7);
      g.fill(); g.stroke(); g.restore(); }
    g.strokeStyle = col + '55'; g.beginPath(); g.arc(0, 0, rr, 0, 7); g.stroke(); }
  g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(0, 0, 5 + page.res / 14, 0, 7); g.fill(); g.restore();
  g.strokeStyle = '#f3c56b'; g.lineWidth = 3; g.strokeRect(10, 10, W - 20, H - 20); g.lineWidth = 1; g.strokeRect(17, 17, W - 34, H - 34);
  g.fillStyle = '#fff8e6'; g.textAlign = 'center'; g.font = `600 ${W * .058}px Georgia,serif`; g.fillText(page.title, cx, H * .82, W - 60);
  g.fillStyle = '#d9c8ff'; g.font = `italic ${W * .036}px Georgia,serif`; const words = page.line.split(' '); let ln = '', y = H * .875; for (const w of words) { if (g.measureText(ln + w).width > W - 80) { g.fillText(ln, cx, y); ln = ''; y += W * .046; } ln += w + ' '; } g.fillText(ln, cx, y);
  g.fillStyle = '#8a7a98'; g.font = `${W * .026}px ui-monospace,Menlo,monospace`; g.fillText(`${page.place} · ♥ ${page.bpm} · resonance ${page.res} · ${page.when}`, cx, H - 28, W - 50);
}

export function mountBook({ morning, read, mobile }) {
  let pages = []; try { pages = JSON.parse(localStorage.getItem('mw-book') ?? '[]'); } catch {}
  const save = () => { try { localStorage.setItem('mw-book', JSON.stringify(pages)); } catch {} };
  const css = document.createElement('style');
  css.textContent = `#book{width:min(94vw,400px);background:#17121f;border:2px solid #f3c56b;border-radius:16px;padding:12px;color:#fff8e6;font:12px ui-monospace,Menlo,monospace;box-shadow:0 0 50px #d9c8ff55}#book::backdrop{background:#0b0814e6}
  #book canvas{position:static;inset:auto;width:100%;aspect-ratio:.8;display:block;border-radius:8px}#book nav{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:8px}
  #book button,#book a{font:inherit;padding:7px 11px;border-radius:99px;border:2px solid #f3c56b;background:#0000;color:#fff8e6;text-decoration:none}#book button[disabled]{opacity:.3}
  #book-toast{position:fixed;z-index:9;left:50%;top:22%;transform:translateX(-50%);padding:8px 16px;border-radius:99px;background:#17121fee;border:2px solid #f3c56b;color:#fff8e6;font:italic 14px Georgia,serif;box-shadow:0 0 30px #f3c56b66;opacity:0;transition:opacity .6s;pointer-events:none}#book-toast.on{opacity:1}`;
  document.head.append(css);
  const dlg = document.createElement('dialog'); dlg.id = 'book'; dlg.innerHTML = '<canvas width="640" height="800" role="img"></canvas><nav><button type="button" class="prev">‹</button><span class="n"></span><button type="button" class="next">›</button><a class="save" download>save page</a><button type="button" class="x">close</button></nav>'; document.body.append(dlg);
  const file = document.createElement('details');
  file.hidden = true;
  file.style.cssText = 'margin-top:12px;line-height:1.55;color:#f7daeb';
  file.innerHTML = `<summary style="cursor:pointer;padding:10px 0;color:#f3c56b">CRYNET · EX-404 · Missing destination</summary>
    <p>Three exit scans. Three returns. The directory says you chose to stay.</p>
    <div style="display:flex;flex-wrap:wrap;gap:6px"><button type="button">Check again</button><button type="button">Read the door sensor</button><button type="button">Leave it blank</button></div>
    <p role="status" style="min-height:3em"></p>
    <a href="./exteriority.html#paper" target="_blank" rel="noopener" style="display:inline-block">Research file ↗</a>`;
  dlg.append(file);
  const report = file.querySelector('[role=status]');
  let scans = 3, checked = false;
  const [repeat, sensor, blank] = file.querySelectorAll('button');
  repeat.onclick = () => {
    scans++;
    report.textContent = checked ? 'The directory repeats STAY. The door log still disagrees.' : scans + ' confirmations of STAY. Source: the same three scans.';
  };
  sensor.onclick = () => {
    checked = true;
    report.textContent = 'Door log · Three outward crossings. No inward crossings. Who put you back inside?';
  };
  blank.onclick = () => {
    report.textContent = checked ? 'INTENT: ______. For once, the archive lets me finish my own sentence.' : 'INTENT: ______. I can leave a question unanswered.';
  };
  file.ontoggle = () => { if (file.open) file.scrollIntoView({block:'nearest'}); };
  const cv = dlg.querySelector('canvas'); let at = 0;
  const show = i => { if (!pages.length) return; at = Math.max(0, Math.min(pages.length - 1, i)); const p = pages[at]; file.hidden = p.id !== 'ch1'; file.open = false; scans = 3; checked = false; report.textContent = ''; dlg.scrollTop = 0; paint(cv, p); cv.setAttribute('aria-label', `${p.title}. ${p.line}`); dlg.querySelector('.n').textContent = `${at + 1} / ${pages.length}`;
    dlg.querySelector('.prev').disabled = at === 0; dlg.querySelector('.next').disabled = at === pages.length - 1; const a = dlg.querySelector('.save'); a.href = cv.toDataURL('image/png'); a.download = `mall-world-book-${String(at + 1).padStart(2, '0')}-${p.id}.png`; };
  dlg.querySelector('.prev').onclick = () => show(at - 1); dlg.querySelector('.next').onclick = () => show(at + 1); dlg.querySelector('.x').onclick = () => dlg.close();
  const btn = document.createElement('button'); btn.id = 'book-btn'; btn.type = 'button'; btn.hidden = true; btn.onclick = () => { show(pages.length - 1); if (!dlg.open) dlg.showModal(); };
  const label = () => { btn.textContent = `Book ${pages.length}`; btn.hidden = !pages.length; }; label(); (document.getElementById('crystals-btn') ?? document.getElementById('characters'))?.after(btn);
  const toast = document.createElement('div'); toast.id = 'book-toast'; toast.setAttribute('role', 'status'); document.body.append(toast); let acc = 0, toastT = 0;
  return { get pages() { return pages; }, show, open: btn.onclick,
    update(dt) { if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('on'); if ((acc += dt) < 1) return; acc = 0; const s = read();
      for (const [id, title, line, when] of PAGES) { if (pages.some(p => p.id === id) || !when(s)) continue; const d = new Date();
        pages.push({ id, title, line, seed: (Date.now() ^ (s.bpm * 7919) ^ (s.res * 104729) ^ (pages.length * 31)) | 0, bpm: Math.round(s.bpm), res: Math.round(s.res), place: s.place, when: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) });
        save(); label(); toast.textContent = `A page was written · ${title}`; toast.classList.add('on'); toastT = 5; morning.sound.tone(660, morning.sound.now + .02, 1.4, .03, 'sine'); morning.sound.tone(990, morning.sound.now + .2, 1.6, .02, 'sine'); break; } } };
}
