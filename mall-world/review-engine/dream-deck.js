// dream-deck.js — KT's cyberdeck (the Pomera DM250 with the receiver mod) as something you carry and operate. T opens it in limbo.
// It is a terminal, and the interface is part of the story: as reality slips the readings disagree, the text corrupts, and the
// deck cannot be trusted past a point. Restoring her is a verb you perform on it (verify, anchor, tune), not a stat that refills.
// Reality integrity is computed from the shared state (Insanity stays owned by dream-loop; nothing here writes it).
// All wording is [ph] for Astra. REAL / STORY labels are kept: what the instruments really measure is marked REAL.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CHANNELS = [['SIGHT', 'what you see'], ['SOUND', 'what you hear'], ['TIME', 'what the clock says'], ['PLACE', 'where the map says you are'], ['SELF', 'what your body reports']];
const GLYPHS = '░▒▓█▚▞#%?';

export function mountDeck({ servers, morning, field, modes, objective, mobile, pause, enter, player, read }) {
  const css = document.createElement('style');
  css.textContent = `#deck{width:min(94vw,560px);max-height:86vh;padding:0;border:3px solid #d8ff3e;border-radius:14px;background:#0b0d07;color:#cfe0c0;font:13px/1.55 ui-monospace,Menlo,monospace;box-shadow:0 0 40px #d8ff3e44,inset 0 0 0 2px #1f2a0c}
  #deck::backdrop{background:#050604cc}#deck header{display:flex;justify-content:space-between;padding:8px 12px;background:#d8ff3e;color:#11130c;font-weight:700;letter-spacing:.14em}
  #deck-int{margin:8px 12px 0;height:8px;border:1px solid #d8ff3e88;border-radius:2px;overflow:hidden}#deck-int i{display:block;height:100%;background:linear-gradient(90deg,#ff2d6f,#d8ff3e);transition:width .4s}
  #deck-out{height:min(30vh,200px);overflow:auto;margin:8px 12px;padding:8px;background:#11140a;border-radius:6px;white-space:pre-wrap;word-break:break-word;background-image:radial-gradient(#d8ff3e10 1px,transparent 1.3px);background-size:4px 4px}
  #deck-out .bad{color:#ff6b9d}#deck-out .dim{color:#7d8a5a}#deck-out b{color:#d8ff3e;font-weight:600}
  #deck form{display:flex;gap:6px;margin:0 12px 10px}#deck input{flex:1;min-width:0;padding:9px;border:1px solid #d8ff3e88;border-radius:6px;background:#0b0d07;color:#d8ff3e;font:inherit}
  #deck button{font:inherit;color:#11130c;background:#d8ff3e;border:0;border-radius:6px;padding:8px 12px}#deck .quick{display:flex;flex-wrap:wrap;gap:6px;margin:0 12px 12px}#deck .quick button{background:#1f2a0c;color:#d8ff3e;border:1px solid #d8ff3e66}
  #deck-man{position:static!important;inset:auto!important;display:block;margin:8px auto 0;width:min(40vw,168px);height:auto;border-radius:50%;background:#11140a}
  #deck-btn{min-width:44px}`;
  document.head.append(css);
  const dlg = document.createElement('dialog'); dlg.id = 'deck'; dlg.setAttribute('aria-label', 'Cyberdeck');
  dlg.innerHTML = `<header><span>POMERA DM250 · RECEIVER MOD</span><span><span id="deck-bat">BAT --</span> · <span id="deck-int-n">100%</span></span></header><div id="deck-int" aria-hidden="true"><i></i></div><canvas id="deck-man" width="320" height="320" aria-label="Your mandala: whole when the world agrees with itself, broken when it does not"></canvas><div id="deck-out" role="log" aria-live="polite"></div>
    <form autocomplete="off"><input id="deck-in" aria-label="Deck command" placeholder="type help" spellcheck="false" autocapitalize="off"><button>RUN</button></form>
    <div class="quick"><button data-c="scan">scan</button><button data-c="verify">verify</button><button data-c="anchor">anchor</button><button data-c="draw">draw</button><button data-c="mirror">mirror</button><button data-c="tune 110">tune 110</button><button data-c="next">next</button><button id="deck-close" type="button">close</button></div>`;
  document.body.append(dlg);
  const out = dlg.querySelector('#deck-out'), inp = dlg.querySelector('#deck-in'), bar = dlg.querySelector('#deck-int i'), barN = dlg.querySelector('#deck-int-n'), batN = dlg.querySelector('#deck-bat'), man = dlg.querySelector('#deck-man').getContext('2d');
  const btn = document.createElement('button'); btn.id = 'deck-btn'; btn.textContent = mobile ? '▣' : '▣ · T'; btn.hidden = true; btn.setAttribute('aria-label', 'Cyberdeck');
  (document.getElementById('keys-btn') ?? document.getElementById('view-mode') ?? document.getElementById('characters'))?.after(btn);
  if (mobile) btn.style.cssText = 'position:fixed;right:12px;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 90px);z-index:4;min-width:44px;min-height:40px';

  // The comb: restoration is not planned from the centre. Each action adds one cell where the last one ended, and a spiral
  // appears. REAL (Cartwright et al., J. R. Soc. Interface, 2020): Tetragonula bees grow spiral combs by simple local
  // rules that match how crystals grow, with no plan. STORY: the Watchers hold the sky by central control; the ground heals by this.
  let comb = 0; try { comb = +localStorage.getItem('mw-comb') || 0; } catch {}
  const grow = n => { const before = comb; comb = Math.min(61, comb + n); try { localStorage.setItem('mw-comb', comb); } catch {} if (!before && comb) { say('A single cell of wax appears in the middle of the circle. Nobody told it where to go.', 'dim'); say('REAL · stingless bees (Tetragonula) build spiral combs by simple local rules, no plan, the same rules that grow crystals (Cartwright et al., 2020). STORY · so does the ground.', 'dim'); } };
  const hexAt = k => { if (k === 0) return [0, 0]; let ring = 1, left = k - 1; while (left >= 6 * ring) { left -= 6 * ring; ring++; } const side = Math.floor(left / ring), off = left % ring, dirs = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]; let q = dirs[4][0] * ring + 0, r = dirs[4][1] * ring; q = ring; r = 0; const a = [[ -1, 1], [-1, 0], [0, -1], [1, -1], [1, 0], [0, 1]]; q = ring; r = 0; for (let t = 0; t < side; t++) { q += a[t][0] * ring; r += a[t][1] * ring; } q += a[side][0] * off; r += a[side][1] * off; return [q, r]; };
  // The mirror: take any noise and reflect it down the middle and a face appears. REAL: that is pareidolia (we see faces
  // in anything symmetric), and the same trick makes the symmetric "entity" photos that circulate online. STORY: the
  // Watchers are exactly this, what observation makes of noise. Break the symmetry and they have nothing to stand on.
  let blot = null, blotUntil = 0;
  const makeBlot = () => { const W = 320, h = document.createElement('canvas'); h.width = W / 2; h.height = W; const g = h.getContext('2d'); g.fillStyle = '#0d0f08'; g.fillRect(0, 0, W / 2, W);
    const pal = ['#a2304f', '#f4ecfb', '#3b6bff', '#e0a93a', '#56ffb0', '#2a1620']; for (let k = 0; k < 46; k++) { const x = Math.random() * W / 2, y = Math.random() * W, r = 14 + Math.random() * 46, gr = g.createRadialGradient(x, y, 0, x, y, r), c = pal[Math.floor(Math.random() * pal.length)]; gr.addColorStop(0, c + 'cc'); gr.addColorStop(1, c + '00'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const o = document.createElement('canvas'); o.width = W; o.height = W; const c = o.getContext('2d'); c.drawImage(h, 0, 0); c.save(); c.translate(W, 0); c.scale(-1, 1); c.drawImage(h, 0, 0); c.restore(); return o; };
  let drawn = 0; try { drawn = +localStorage.getItem('mw-mandalas') || 0; } catch {}
  // The mandala is the deck's picture of you: twelve quartered discs ring a star. Each disc is a thing that is still holding.
  // Discs that cannot hold drift off the ring and lose their quarters; verified channels fill the petals. It is drawn from the
  // same integrity the readings use, so the picture and the numbers cannot disagree.
  const paintMandala = (time) => { if (blot && performance.now() < blotUntil) { man.clearRect(0, 0, 320, 320); man.drawImage(blot, 0, 0); return; } const i = integrity() / 100, W = 320, c = W / 2, v = verified.size; man.clearRect(0, 0, W, W);
    const wob = (1 - i) * 14; for (let p = 0; p < 5; p++) { const a = p / 5 * Math.PI * 2 - Math.PI / 2; man.fillStyle = [...verified][0] !== undefined && p < v ? '#d8ff3e55' : '#d8ff3e14'; man.beginPath(); man.ellipse(c + Math.cos(a) * 96, c + Math.sin(a) * 96, 44, 22, a, 0, 7); man.fill(); }
    man.strokeStyle = '#d8ff3e66'; man.lineWidth = 2; for (const r of [132, 118, 62]) { man.beginPath(); man.arc(c, c, r, 0, 7); man.stroke(); }
    for (let k = 0; k < 12; k++) { const holding = k / 12 < i + .04, a = k / 12 * Math.PI * 2 - Math.PI / 2, jit = holding ? 0 : Math.sin(time * 2.1 + k * 7) * wob, rr = 90 + jit * 1.4 + (holding ? 0 : (k % 2 ? 10 : -10) * (1 - i)), x = c + Math.cos(a + jit * .01) * rr, y = c + Math.sin(a + jit * .01) * rr;
      man.save(); man.translate(x, y); man.rotate(a + (holding ? 0 : jit * .05)); for (let q = 0; q < 4; q++) { if (!holding && q % 2) continue; man.beginPath(); man.moveTo(0, 0); man.arc(0, 0, 13, q * Math.PI / 2, (q + 1) * Math.PI / 2); man.closePath(); man.fillStyle = q % 2 ? '#f4ecfb' : (q ? '#2a1620' : '#a2304f'); man.fill(); } man.strokeStyle = '#d8ff3e'; man.lineWidth = 1.2; man.beginPath(); man.arc(0, 0, 13, 0, 7); man.stroke(); man.restore(); }
    const rays = 16; man.save(); man.translate(c, c); man.rotate(time * .08 * i); man.beginPath(); for (let k = 0; k < rays * 2; k++) { const a = k / (rays * 2) * Math.PI * 2, r = k % 2 ? 14 : 44 * (.5 + i * .5) + (Math.random() - .5) * wob; man.lineTo(Math.cos(a) * r, Math.sin(a) * r); } man.closePath(); man.globalAlpha = comb > 6 ? .4 : .8; man.fillStyle = i > .5 ? '#3b6bff' : '#ff2d6f'; man.fill(); man.globalAlpha = 1; man.fillStyle = '#fff'; man.beginPath(); man.arc(0, 0, 7, 0, 7); man.fill(); man.restore();
    for (let k = 0; k < comb; k++) { const [q, r] = hexAt(k), R = 6.2, x = c + R * Math.sqrt(3) * (q + r / 2), y = c + R * 1.5 * r; man.beginPath(); for (let t = 0; t < 6; t++) { const a = Math.PI / 6 + t * Math.PI / 3; man.lineTo(x + Math.cos(a) * R * .92, y + Math.sin(a) * R * .92); } man.closePath(); man.fillStyle = k === comb - 1 ? '#fff2a8' : '#e0a93a'; man.fill(); man.strokeStyle = '#6b4a12'; man.lineWidth = 1; man.stroke(); } };
  let drawAt = -99, anchorAt = -99, verified = new Set(), lastSense = 0;
  const S = () => window.MallWorldState ?? {};
  // How much of the world agrees with itself. Insanity and tension pull it down; anchor, resonance and what you have verified pull it up.
  const integrity = () => { const s = S(); return clamp(100 - (s.insanity ?? 0) * .6 - (s.tension ?? 0) * .25 + (s.anchor ?? 0) * .25 + (s.resonance ?? 0) * .15 + verified.size * 3, 0, 100); };
  const scramble = (t, amt) => amt <= 0 ? t : [...t].map(ch => ch !== ' ' && Math.random() < amt ? GLYPHS[Math.floor(Math.random() * GLYPHS.length)] : ch).join('');
  const say = (t, cls = '') => { const p = document.createElement('div'); if (cls) p.className = cls; p.textContent = scramble(t, integrity() < 45 ? (45 - integrity()) / 140 : 0); out.append(p); out.scrollTop = out.scrollHeight; };
  const html = h => { const p = document.createElement('div'); p.innerHTML = h; out.append(p); out.scrollTop = out.scrollHeight; };
  const bars = v => '█'.repeat(Math.round(v / 10)) + '░'.repeat(10 - Math.round(v / 10));
  const readings = () => { const s = S(), i = integrity(), noise = (100 - i) / 100;   // the deck's reading and your own senses agree less as you slip
    return CHANNELS.map(([n, d], k) => { const real = clamp(i + (k - 2) * 4, 0, 100), seen = verified.has(n) ? real : clamp(real + (Math.random() - .5) * noise * 70, 0, 100); return { n, d, real, seen, agree: Math.abs(seen - real) < 8 || verified.has(n) }; }); };
  const COMMANDS = {
    help: () => { say('mirror    reflect noise and see what looks back'); say('draw      draw today\'s mandala (the circle you make shows your state)'); say('log       what you have proved so far'); say('scan      read all five channels'); say('verify    check the channel that disagrees (costs a listen)'); say('anchor    ground yourself; the deck helps, you do the work'); say('tune <hz>  set the receiver. the field is 7.83 Hz; places ring at whole multiples'); say('next      what to do now'); say('close     put the deck down', 'dim'); },
    scan: () => { modes?.hold?.(6); say('SCAN · the deck measures the world, your body reports its own side'); for (const r of readings()) html(`<b>${r.n.padEnd(5)}</b> ${bars(r.seen)} ${String(Math.round(r.seen)).padStart(3)}  ` + (r.agree ? '<span class="dim">agrees</span>' : '<span class="bad">DISAGREES</span>') + ` <span class="dim">${r.d}</span>`);
      const bad = readings().filter(r => !r.agree); say(bad.length ? 'Something is wrong about ' + bad.map(r => r.n).join(', ') + '. Do not trust the deck OR your eyes on those. verify them.' : 'Everything agrees. For now.', bad.length ? 'bad' : 'dim'); say('REAL: it is a measured radio, a pulse and a clock. STORY: what it says they mean.', 'dim'); },
    verify: () => { modes?.hold?.(6); const r = readings().find(x => !x.agree); if (!r) return say('Nothing disagrees. Nothing to verify.', 'dim');
      say('Verifying ' + r.n + ' against two independent sources…'); setTimeout(() => { if (integrity() < 30 && Math.random() < .5) say('Both sources disagree with each other. Ground yourself first (anchor), then try again.', 'bad'); else { verified.add(r.n); grow(2); say(r.n + ' holds. Two sources, one answer. Write it down.'); field?.calm?.(); } }, 900); },
    mirror: () => { blot = makeBlot(); blotUntil = performance.now() + 9000; modes?.hold?.(6); say('MIRROR · noise, reflected down the middle. Look at it. It looks back.'); say('REAL · a symmetric blot reads as a face (pareidolia). Photos of "entities" that are mirrored noise do this on purpose or by accident. STORY · the Watchers are what observation makes of noise.', 'dim'); say('Break the symmetry (run any other command) and it is only noise again.', 'dim'); },
    draw: () => { const now = performance.now() / 1000; if (now - drawAt < 45) return say('The page is still wet (' + Math.ceil(45 - (now - drawAt)) + ' s).', 'dim'); drawAt = now; drawn++; grow(3); try { localStorage.setItem('mw-mandalas', drawn); } catch {}
      field?.calm?.(); say('You draw the circle the way it comes. Twelve discs, a star. It looks like the state you are in: ' + Math.round(integrity()) + '% held.'); say('REAL · Carl Jung, in the years after 1913, drew a small circle most mornings and later wrote that each one matched his inner state. STORY · here the drawing is also how you hold the world.', 'dim'); if (drawn % 3 === 0) say('Three pages. The pattern is steadier than the hand that made it.'); },
    anchor: () => { const now = performance.now() / 1000; if (now - anchorAt < 20) return say('Wait. Grounding is not something you can spam (' + Math.ceil(20 - (now - anchorAt)) + ' s).', 'dim');
      anchorAt = now; grow(1); field?.calm?.(); say('Name five things you can touch. Name the floor.'); say('The deck steadies. The rest is you.', 'dim'); },
    tune: a => { const hz = +a; if (!hz) return say('usage: tune <hz>   e.g. tune 110', 'dim'); const n = Math.round(hz / 7.83), off = Math.abs(hz - n * 7.83), pr = servers?.probe?.(hz);
      if (pr?.pad !== undefined) { modes?.hold?.(5); return say(`${hz} Hz. Rack ${pr.rack} answers. Its drive is humming pad ${pr.pad + 1}. Play it near the rack.`); } if (pr?.near) say(`Nearest rack (${pr.near}) does not answer this.`, 'dim');
      say(`${hz} Hz = 7.83 × ${(hz / 7.83).toFixed(2)}.` + (off < 1.2 ? ` A whole multiple (${n}). Something rings.` : ' Between multiples. Static.')); if (off < 1.2) modes?.hold?.(5); },
    log: () => { const r = read?.() ?? {}; const L = [[r.heard, 'You learned what a key is.'], [r.key, 'You hold a Tooth Key.'], [r.door019, 'Door 019 has opened.'], [r.healed > 0, 'You healed ' + r.healed + ' poisoned patch' + (r.healed > 1 ? 'es' : '') + '.'], [verified.size > 0, 'Verified: ' + [...verified].join(', ') + '.'], [r.lower, 'You found the lower floor.'], [comb > 0, 'The comb has ' + comb + ' cell' + (comb > 1 ? 's' : '') + '.'], [drawn > 0, 'You have drawn ' + drawn + ' mandala' + (drawn > 1 ? 's' : '') + '.']].filter(x => x[0]);
      say('LOG · what the deck can prove you did'); if (!L.length) say('Nothing yet. A deck with an empty log is a deck waiting.', 'dim'); L.forEach(x => say('· ' + x[1])); say('A thing in the log cannot be argued away later.', 'dim'); },
    next: () => say(objective(), 'dim'), close: () => dlg.close(),
  };
  const bat = () => morning.signals?.deck ?? 100;
  const run = line => { const [c, ...rest] = line.trim().split(/\s+/); if (!c) return; if (bat() <= 1 && !['close', 'help'].includes(c.toLowerCase())) { say('> ' + line, 'dim'); return say('BATTERY DEAD. The screen holds the last word and goes grey. Find power (the car).', 'bad'); } say('> ' + line, 'dim'); if (blot && performance.now() < blotUntil && c.toLowerCase() !== 'mirror') { blotUntil = 0; grow(1); field?.calm?.(); say('The symmetry breaks. It was noise. You are the one who made it a face.', 'dim'); } const f = COMMANDS[c.toLowerCase()]; if (f) f(rest[0]); else say('unknown command. type help', 'dim'); };
  dlg.querySelector('form').onsubmit = e => { e.preventDefault(); run(inp.value); inp.value = ''; };
  dlg.querySelectorAll('.quick button[data-c]').forEach(b => b.onclick = () => run(b.dataset.c)); dlg.querySelector('#deck-close').onclick = () => dlg.close();
  const open = () => { if (dlg.open || morning.phase !== 'limbo') return; pause?.(); const intro = document.getElementById('intro'); if (intro) intro.hidden = true; player.frozen = true; dlg.showModal(); if (!out.childElementCount) { say('0 1', 'dim'); say('REAL · Leibniz, 1697: binary on a medal, one and nothing enough to make the rest.', 'dim'); say('POMERA DM250 · receiver mod · crystal neon', 'dim'); say('The screen is steady. For now. type help.'); } inp.focus(); };
  dlg.addEventListener('close', () => { player.frozen = false; player.keys?.clear?.(); enter?.(); });
  btn.onclick = open; addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !e.target.matches?.('input,textarea,select') && !document.querySelector('dialog[open]')) open(); });
  return { open, get integrity() { return integrity(); }, update(active) {
    if (dlg.open) paintMandala(performance.now() / 1000);
    batN.textContent = 'BAT ' + Math.round(bat()) + '%';
    btn.hidden = morning.phase !== 'limbo'; const i = integrity(); bar.style.width = i + '%'; barN.textContent = Math.round(i) + '%';
    if (dlg.open && i < 45 && Math.random() < .02) dlg.style.transform = `translate(${(Math.random() - .5) * 6}px,${(Math.random() - .5) * 4}px)`; else if (dlg.open) dlg.style.transform = ''; } };
}
