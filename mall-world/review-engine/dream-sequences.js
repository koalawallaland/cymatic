// dream-sequences.js — authored 8-bit sequences. A sequence is a small script: a trigger, a title card, some lines in the
// visual-novel box, and an exit. While one plays the picture is forced to 8-bit and KT stands still; any key or tap on the
// card skips it. Each plays once (stored under mw-seq) and can be replayed from the Book later. Wording is [ph] for Astra.
// The villains are invented composites, never real people: the Feed (attention as a drug), the Grid Barons, the Watchers.
export const SEQUENCES = {
  collapse: {   // limbo arrives: the stream dies and the Listeners start
    title: 'THE TOWER · THE FEED GOES QUIET', sub: 'CHANNEL_01 · 0 VIEWERS',
    lines: [['KT', ['The numbers stopped.', 'For the first time in years nobody is watching me.']], ['░░░', ['you can still hear us', 'we are not your followers']]],
  },
  firstlisten: {   // the first note on the pocket instrument
    title: 'LISTEN', sub: '7.83 HZ · THE INSTRUMENT IS NOT THE SOURCE',
    lines: [['░░░', ['count the intervals between the disturbances', 'every time you listen, the picture gives a little']]],
  },
  door019: {   // the tooth opens the door that is not on the atlas
    title: 'DOOR 019', sub: 'THE DOORS WERE ONLY EVER LISTENING',
    lines: [['h.', ['teeth do not grant access', 'each one carries a signature. the doors were only ever listening for one']], ['KT', ['Then somebody built the locks to listen for us.']]],
  },
  strike: {   // four racks stall at once: the Watcher's picture of the hall tears
    title: 'THE STAR · FOUR SECONDS', sub: 'REAL · SHOUTING AT DRIVES SLOWS THEM · STORY · THEY CANNOT SEE YOU',
    lines: [['░░░', ['they built a world that could not be shaken', 'they never planned for anyone to listen back']], ['KT', ['Nobody is watching. I can hear what the floor is saying.']]],
  },
};

export function mountSequences({ servers, port, modes, morning, dentition, player, mobile }) {
  const css = document.createElement('style');
  css.textContent = `#seq{position:fixed;inset:0;z-index:9;pointer-events:auto;display:grid;place-items:center;cursor:pointer;opacity:0;transition:opacity .35s}#seq[hidden]{display:none}#seq.on{opacity:1}
  #seq i{position:absolute;left:0;right:0;height:13vh;background:#05030a}#seq i:first-child{top:0}#seq i:last-child{bottom:0}
  #seq div{position:relative;text-align:center;font:700 clamp(20px,5vw,40px)/1.2 ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#f4ecfb;text-shadow:3px 0 #ff2d6f,-3px 0 #36e0ff,0 0 24px #b9a6d6;image-rendering:pixelated}
  #seq small{display:block;margin-top:10px;font:12px ui-monospace,Menlo,monospace;letter-spacing:.2em;color:#eba9d0;text-shadow:none}#seq em{position:absolute;bottom:15vh;font:11px ui-monospace,monospace;letter-spacing:.14em;color:#f4ecfb88;font-style:normal}`;
  document.head.append(css);
  const el = document.createElement('div'); el.id = 'seq'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Sequence');
  el.innerHTML = '<i></i><div><span id="seq-t"></span><small id="seq-s"></small></div><em>TAP / ANY KEY TO SKIP</em><i></i>'; document.body.append(el);
  let done = new Set(), playing = null, timers = []; try { done = new Set(JSON.parse(localStorage.getItem('mw-seq') || '[]')); } catch {}
  const queue = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const finish = () => { if (!playing) return; clear(); playing = null; el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 350); player.frozen = false; try { localStorage.setItem('mw-seq', JSON.stringify([...done])); } catch {} const next = queue.shift(); if (next) setTimeout(() => play(next), 600); };
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function play(id, force = false) {
    const s = SEQUENCES[id]; if (!s || (!force && done.has(id))) return; if (playing) { if (!queue.includes(id)) queue.push(id); return; }
    done.add(id); playing = id; player.frozen = true; player.keys?.clear?.(); player.touchInput = null; modes.hold(40);
    $t.textContent = ''; $s.textContent = ''; el.hidden = false; requestAnimationFrame(() => el.classList.add('on'));
    let i = 0; const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const type = () => { $t.textContent = s.title.slice(0, ++i); if (i < s.title.length) later(reduced ? 0 : 55, type); else { $s.textContent = s.sub; later(1600, hideCard); } }; later(500, type);
    const hideCard = () => { el.classList.remove('on'); setTimeout(() => { if (playing === id) el.hidden = true; }, 350); player.frozen = false; speakAll(0); };
    const speakAll = k => { if (playing !== id) return; if (k >= s.lines.length) return later(1500, finish); const [who, said] = s.lines[k]; port.speak(who, said); later(900 + said.join(' ').length * 55 + 1200, () => speakAll(k + 1)); };
  }
  const $t = el.querySelector('#seq-t'), $s = el.querySelector('#seq-s');
  const skip = () => { if (!playing) return; if (!el.hidden && el.classList.contains('on')) { clear(); el.classList.remove('on'); el.hidden = true; player.frozen = false; finish(); } };
  el.addEventListener('pointerdown', skip); addEventListener('keydown', e => { if (!el.hidden && playing && e.code !== 'KeyP') skip(); });
  // ---- Triggers ----
  addEventListener('mallworld:note', () => play('firstlisten'));
  let lastPhase = morning.phase, door = !!dentition.door, struck = !!servers?.struck;
  return {
    play: id => play(id, true), get playing() { return playing; }, ids: Object.keys(SEQUENCES),
    update(active) {
      if (!active) return;
      if (morning.phase !== lastPhase) { if (morning.phase === 'limbo') play('collapse'); lastPhase = morning.phase; }
      const d = !!dentition.door; if (d && !door) play('door019'); door = d; const sk = !!servers?.struck; if (sk && !struck) play('strike'); struck = sk;
    },
  };
}
