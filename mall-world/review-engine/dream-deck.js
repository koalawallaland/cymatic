// dream-deck.js — KT's cyberdeck (the Pomera DM250 with the receiver mod) as something you carry and operate. T opens it in limbo.
// It is a terminal, and the interface is part of the story: as reality slips the readings disagree, the text corrupts, and the
// deck cannot be trusted past a point. Restoring her is a verb you perform on it (verify, anchor, tune), not a stat that refills.
// Reality integrity is computed from the shared state (Insanity stays owned by dream-loop; nothing here writes it).
// All wording is [ph] for Astra. REAL / STORY labels are kept: what the instruments really measure is marked REAL.
import { logLines as councilLines } from '../edelweiss-game.js?v=2';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CHANNELS = [['SIGHT', 'what you see'], ['SOUND', 'what you hear'], ['TIME', 'what the clock says'], ['PLACE', 'where the map says you are'], ['SELF', 'what your body reports']];
const GLYPHS = '░▒▓█▚▞#%?';

export function mountDeck({ morning, field, modes, objective, mobile, pause, enter, player, read, refuge=null }) {
  const css = document.createElement('style');
  css.textContent = `#deck{width:min(94vw,560px);max-height:86vh;padding:0;border:3px solid #d8ff3e;border-radius:14px;background:#0b0d07;color:#cfe0c0;font:13px/1.55 ui-monospace,Menlo,monospace;box-shadow:0 0 40px #d8ff3e44,inset 0 0 0 2px #1f2a0c}
  #deck::backdrop{background:#050604cc}#deck header{display:flex;justify-content:space-between;padding:8px 12px;background:#d8ff3e;color:#11130c;font-weight:700;letter-spacing:.14em}
  #deck-int{margin:8px 12px 0;height:8px;border:1px solid #d8ff3e88;border-radius:2px;overflow:hidden}#deck-int i{display:block;height:100%;background:linear-gradient(90deg,#ff2d6f,#d8ff3e);transition:width .4s}
  #deck-out{height:min(46vh,300px);overflow:auto;margin:8px 12px;padding:8px;background:#11140a;border-radius:6px;white-space:pre-wrap;word-break:break-word;background-image:radial-gradient(#d8ff3e10 1px,transparent 1.3px);background-size:4px 4px}
  #deck-out .bad{color:#ff6b9d}#deck-out .dim{color:#7d8a5a}#deck-out b{color:#d8ff3e;font-weight:600}
  #deck form{display:flex;gap:6px;margin:0 12px 10px}#deck input{flex:1;min-width:0;padding:9px;border:1px solid #d8ff3e88;border-radius:6px;background:#0b0d07;color:#d8ff3e;font:inherit}
  #deck button{font:inherit;color:#11130c;background:#d8ff3e;border:0;border-radius:6px;padding:8px 12px}#deck .quick{display:flex;flex-wrap:wrap;gap:6px;margin:0 12px 12px}#deck .quick button{background:#1f2a0c;color:#d8ff3e;border:1px solid #d8ff3e66}
  #deck-btn{min-width:44px}`;
  document.head.append(css);
  const dlg = document.createElement('dialog'); dlg.id = 'deck'; dlg.setAttribute('aria-label', 'Cyberdeck');
  dlg.innerHTML = `<header><span>POMERA DM250 · RECEIVER MOD</span><span><span id="deck-bat">BAT --</span> · <span id="deck-int-n">100%</span></span></header><div id="deck-int" aria-hidden="true"><i></i></div><div id="deck-out" role="log" aria-live="polite"></div>
    <form autocomplete="off"><input id="deck-in" aria-label="Deck command" placeholder="type help" spellcheck="false" autocapitalize="off"><button>RUN</button></form>
    <div class="quick"><button data-c="scan">scan</button><button data-c="verify">verify</button><button data-c="anchor">anchor</button><button data-c="tune 110">tune 110</button><button data-c="next">next</button><button data-c="refuge" hidden>refuge</button><button id="deck-close" type="button">close</button></div>`;
  document.body.append(dlg);
  const out = dlg.querySelector('#deck-out'), inp = dlg.querySelector('#deck-in'), bar = dlg.querySelector('#deck-int i'), barN = dlg.querySelector('#deck-int-n'), batN = dlg.querySelector('#deck-bat');
  const btn = document.createElement('button'); btn.id = 'deck-btn'; btn.textContent = mobile ? '▣' : '▣ · T'; btn.hidden = true; btn.setAttribute('aria-label', 'Cyberdeck');
  (document.getElementById('keys-btn') ?? document.getElementById('view-mode') ?? document.getElementById('characters'))?.after(btn);
  if (mobile) btn.style.cssText = 'position:fixed;right:92px;bottom:calc(max(20px,env(safe-area-inset-bottom)) + 82px);z-index:4;min-width:44px;min-height:40px';

  let anchorAt = -99, verified = new Set(), lastSense = 0;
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
    help: () => { say('log       what you have proved so far'); say('scan      read all five channels'); say('verify    check the channel that disagrees (costs a listen)'); say('anchor    ground yourself; the deck helps, you do the work'); say('tune <hz>  set the receiver. the field is 7.83 Hz; places ring at whole multiples'); say('next      what to do now');if(refuge?.discovered)say('refuge    return to Zeptoverse'); say('close     put the deck down', 'dim'); },
    scan: () => { modes?.hold?.(6); say('SCAN · the deck measures the world, your body reports its own side'); for (const r of readings()) html(`<b>${r.n.padEnd(5)}</b> ${bars(r.seen)} ${String(Math.round(r.seen)).padStart(3)}  ` + (r.agree ? '<span class="dim">agrees</span>' : '<span class="bad">DISAGREES</span>') + ` <span class="dim">${r.d}</span>`);
      const bad = readings().filter(r => !r.agree); say(bad.length ? 'Something is wrong about ' + bad.map(r => r.n).join(', ') + '. Do not trust the deck OR your eyes on those. verify them.' : 'Everything agrees. For now.', bad.length ? 'bad' : 'dim'); say('REAL: it is a measured radio, a pulse and a clock. STORY: what it says they mean.', 'dim'); },
    verify: () => { modes?.hold?.(6); const r = readings().find(x => !x.agree); if (!r) return say('Nothing disagrees. Nothing to verify.', 'dim');
      say('Verifying ' + r.n + ' against two independent sources…'); setTimeout(() => { if (integrity() < 30 && Math.random() < .5) say('Both sources disagree with each other. Ground yourself first (anchor), then try again.', 'bad'); else { verified.add(r.n); say(r.n + ' holds. Two sources, one answer. Write it down.'); field?.calm?.(); } }, 900); },
    anchor: () => { const now = performance.now() / 1000; if (now - anchorAt < 20) return say('Wait. Grounding is not something you can spam (' + Math.ceil(20 - (now - anchorAt)) + ' s).', 'dim');
      anchorAt = now; field?.calm?.(); say('Name five things you can touch. Name the floor.'); say('The deck steadies. The rest is you.', 'dim'); },
    tune: a => { const hz = +a; if (!hz) return say('usage: tune <hz>   e.g. tune 110', 'dim'); const n = Math.round(hz / 7.83), off = Math.abs(hz - n * 7.83);
      say(`${hz} Hz = 7.83 × ${(hz / 7.83).toFixed(2)}.` + (off < 1.2 ? ` A whole multiple (${n}). Something rings.` : ' Between multiples. Static.')); if (off < 1.2) modes?.hold?.(5); },
    log: () => { const r = read?.() ?? {}; const L = [[r.heard, 'You learned what a key is.'], [r.key, 'You hold a Tooth Key.'], [r.door019, 'Door 019 has opened.'], [r.healed > 0, 'You healed ' + r.healed + ' poisoned patch' + (r.healed > 1 ? 'es' : '') + '.'], [verified.size > 0, 'Verified: ' + [...verified].join(', ') + '.'], [r.lower, 'You found the lower floor.']].filter(x => x[0]);
      say('LOG · what the deck can prove you did'); let C = []; try { C = councilLines() || []; } catch { /* no notebook */ } if (!L.length && !C.length) say('Nothing yet. A deck with an empty log is a deck waiting.', 'dim'); L.forEach(x => say('· ' + x[1])); try { councilLines().forEach(t => say('· ' + t)); } catch { /* no notebook */ } say('A thing in the log cannot be argued away later.', 'dim'); },
    refuge: () => {if(refuge?.enter(true))dlg.close();else say(refuge?.discovered?'The refuge cannot be reached from here.':'Find the quiet threshold at your place first.','dim');},
    next: () => say(objective(), 'dim'), close: () => dlg.close(),
  };
  const bat = () => morning.signals?.deck ?? 100;
  const run = line => { const [c, ...rest] = line.trim().split(/\s+/); if (!c) return; if (bat() <= 1 && !['close', 'help'].includes(c.toLowerCase())) { say('> ' + line, 'dim'); return say('BATTERY DEAD. The screen holds the last word and goes grey. Find power (the car).', 'bad'); } say('> ' + line, 'dim'); const f = COMMANDS[c.toLowerCase()]; if (f) f(rest[0]); else say('unknown command. type help', 'dim'); };
  dlg.querySelector('form').onsubmit = e => { e.preventDefault(); run(inp.value); inp.value = ''; };
  dlg.querySelectorAll('.quick button[data-c]').forEach(b => b.onclick = () => run(b.dataset.c)); dlg.querySelector('#deck-close').onclick = () => dlg.close();
  const open = () => { if (dlg.open || refuge?.inside || morning.phase !== 'limbo') return; pause?.(); const intro = document.getElementById('intro'); if (intro) intro.hidden = true; player.frozen = true; dlg.showModal(); if (!out.childElementCount) { say('POMERA DM250 · receiver mod · crystal neon', 'dim'); say('The screen is steady. For now. type help.'); } inp.focus(); };
  dlg.addEventListener('close', () => { player.frozen = false; player.keys?.clear?.(); enter?.(); });
  btn.onclick = open; addEventListener('keydown', e => { if (e.code === 'KeyT' && !e.repeat && !e.target.matches?.('input,textarea,select') && !document.querySelector('dialog[open]')) open(); });
  return { open, get integrity() { return integrity(); }, update(active) {
    batN.textContent = 'BAT ' + Math.round(bat()) + '%';
    btn.hidden = morning.phase !== 'limbo'||!!refuge?.inside;dlg.querySelector('[data-c=refuge]').hidden=!refuge?.discovered; const i = integrity(); bar.style.width = i + '%'; barN.textContent = Math.round(i) + '%';
    if (dlg.open && i < 45 && Math.random() < .02) dlg.style.transform = `translate(${(Math.random() - .5) * 6}px,${(Math.random() - .5) * 4}px)`; else if (dlg.open) dlg.style.transform = ''; } };
}
