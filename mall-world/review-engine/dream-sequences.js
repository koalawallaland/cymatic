// dream-sequences.js — authored 8-bit sequences. A sequence is a small script: a trigger, a title card, some lines in the
// visual-novel box, and an exit. While one plays the picture is forced to 8-bit and KT stands still; any key or tap on the
// card skips it. Each plays once (stored under mw-seq) and can be replayed from the Book later. Wording is [ph] for Astra.
// The villains are invented composites, never real people: the Feed (attention as a drug), the Grid Barons, the W4TCHERS
// (the surveillance state: drones, CCTV, cameras). Not to be confused with the Irin, the Wakeful: the ancient wheel of
// eyes and the shadow, who are on the player's side, though the game keeps that unclear until later (KT, 5 Dec 2026;
// see the project doc "after-closing-watchers").
export const SEQUENCES = {
  collapse: {   // limbo arrives: the stream dies and the Listeners start
    title: 'THE FEED GOES QUIET', sub: 'CHANNEL_01 · 0 VIEWERS',
    lines: [['KT', ["Every viewer's gone.", 'Why is the little red light still on?']], ['▦▦▦', ['we were here before you went live']]],   // Astra, 3 Dec 2026; "viewer" since 25 Dec, because Sonny is home
  },
  firstlisten: {   // the first note on the pocket instrument
    title: 'LISTEN', sub: '7.83 HZ · THE INSTRUMENT IS NOT THE SOURCE',
    lines: [['▦▦▦', ['again', 'listen to what happens between the notes']]],   // Astra, 3 Dec 2026
  },
  keep: {   // the elevator goes down (words by Astra, 2 Dec 2026)
    title: 'THE THINGS WE KEEP', sub: '',
    lines: [['KT', ['I remember this place.', "I don't remember being here.", 'There is a difference.']]],
  },
  door019: {   // the tooth opens the door that is not on the atlas
    title: 'DOOR 019', sub: 'THE DOORS WERE ONLY EVER LISTENING',
    lines: [['h.', ['every tooth remembers a voice']], ['KT', ['Whose voice did I just use?']]],   // Astra, 3 Dec 2026
  },
};

export function mountSequences({ port, modes, morning, dentition, player, mobile }) {
  const css = document.createElement('style');
  css.textContent = `#seq{position:fixed;inset:0;z-index:9;pointer-events:auto;display:grid;place-items:center;cursor:pointer;opacity:0;transition:opacity .35s}#seq[hidden]{display:none}#seq.on{opacity:1}
  #seq::before{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center,#05030ad9,#05030a66 75%)}body:has(#seq.on) #said{visibility:hidden}
  #seq i{position:absolute;left:0;right:0;height:13vh;background:#05030a}#seq i:first-child{top:0}#seq i:last-child{bottom:0}
  #seq div{position:relative;max-width:100vw;padding:0 22px;text-align:center;font:700 clamp(20px,5vw,40px)/1.2 ui-monospace,Menlo,monospace;letter-spacing:.18em;color:#f4ecfb;text-shadow:3px 0 #ff2d6f,-3px 0 #36e0ff,0 0 24px #b9a6d6;image-rendering:pixelated}
  #seq small{display:block;margin-top:10px;font:12px ui-monospace,Menlo,monospace;letter-spacing:.2em;color:#eba9d0;text-shadow:none;text-wrap:balance}#seq em{position:absolute;z-index:1;bottom:5.5vh;font:11px ui-monospace,monospace;letter-spacing:.14em;color:#f4ecfb88;font-style:normal}`;
  document.head.append(css);
  const el = document.createElement('div'); el.id = 'seq'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Sequence');
  el.innerHTML = '<i></i><div><span id="seq-t"></span><small id="seq-s"></small></div><em>' + (mobile ? 'TAP TO SKIP' : 'ANY KEY TO SKIP') + '</em><i></i>'; document.body.append(el);
  let done = new Set(), playing = null, timers = []; try { done = new Set(JSON.parse(localStorage.getItem('mw-seq') || '[]')); } catch {}
  const queue = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  const finish = () => { if (!playing) return; clear(); playing = null; dispatchEvent(new Event('mallworld:seq-end')); el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 350); player.frozen = false; try { localStorage.setItem('mw-seq', JSON.stringify([...done])); } catch {} const next = queue.shift(); if (next) setTimeout(() => play(next), 600); };
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function play(id, force = false) {
    const s = SEQUENCES[id]; if (!s || (!force && done.has(id))) return; if (playing) { if (!queue.includes(id)) queue.push(id); return; }
    done.add(id); playing = id; dispatchEvent(new CustomEvent('mallworld:hush', { detail: { seq: id } })); player.frozen = true; player.keys?.clear?.(); player.touchInput = null; modes.hold(40);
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
  addEventListener('mallworld:descent', () => play('keep'));
  let lastPhase = morning.phase, door = !!dentition.door;
  return {
    play: id => play(id, true), get playing() { return playing; }, ids: Object.keys(SEQUENCES),
    update(active) {
      if (!active) return;
      if (morning.phase !== lastPhase) { if (morning.phase === 'limbo') play('collapse'); lastPhase = morning.phase; }
      const d = !!dentition.door; if (d && !door) play('door019'); door = d;
    },
  };
}
