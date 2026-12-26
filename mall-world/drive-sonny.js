// drive-sonny.js — Sonny in the back seat on the Chapter I drive (KT, 25 Dec 2026: she comes along, because her safe room is inside
// the mall). You hear her; a small round picture says it is her. She only rides along on the story's own drive, never in free play.
// The pictures are stills of the talking Sonny from Sonny's Room, Coco's own drawing. Words are placeholders for Astra [ph].
// `lines` has no page in it, so a test can read it.
export const LINES = {
  a1: [[1.6, 'happy', 'Seat belt’s on. Mama, why are those lights red?'], [9, 'listen', 'You blink at them and they go to sleep!']],
  spotted: [[.4, 'scared', 'It looked right at us!']],
  a2: [[1.4, 'scared', 'Mama. There’s something big behind us.'], [9, 'listen', 'It’s okay. I’m holding on.']],
  a3: [[1.6, 'listen', 'It doesn’t look mean. It looks stuck.']],
  hit: [[.6, 'listen', 'I think it’s crying.']],
  a4: [[1.6, 'happy', 'I see the mall! My daycare’s in there!']],
};
export function mountBackSeat({ S, on = false }) {
  if (!on) return { update() {} };
  const el = document.createElement('div'); el.id = 'backseat'; el.setAttribute('role', 'status');
  el.innerHTML = '<img alt="Sonny" width="54" height="54"><span></span>';
  const css = document.createElement('style');
  css.textContent = `#backseat{position:fixed;z-index:6;left:max(14px,env(safe-area-inset-left));top:calc(196px + env(safe-area-inset-top));display:flex;align-items:center;gap:10px;max-width:min(330px,calc(100vw - 28px));padding:6px 16px 6px 6px;border-radius:99px;background:#1c1430e6;box-shadow:0 0 0 1px #ff8fc888,0 8px 24px #0008;color:#fff4fa;font:600 16px/1.25 system-ui,sans-serif;opacity:0;translate:-12px 0;transition:opacity .25s,translate .25s;pointer-events:none}
  #backseat.low{top:calc(284px + env(safe-area-inset-top))}   /* Act II: under the rear-view mirror */
  #backseat.on{opacity:1;translate:0 0}#backseat img{flex:none;border-radius:50%;box-shadow:0 0 0 2px #ff8fc8}@media (max-height:520px){#backseat{left:calc(132px + env(safe-area-inset-left));top:calc(8px + env(safe-area-inset-top));max-width:min(400px,calc(100vw - 330px));font-size:14px}#backseat.low{left:max(14px,env(safe-area-inset-left));top:150px;max-width:270px}#backseat img{width:42px;height:42px}}
  @media (prefers-reduced-motion:reduce){#backseat{transition:none;translate:0 0}}`;
  document.head.append(css); document.body.append(el);
  const img = el.querySelector('img'), text = el.querySelector('span'), src = f => new URL(`./art/sonny-${f}.jpg?v=1`, import.meta.url).href;
  for (const f of ['happy', 'listen', 'scared']) new Image().src = src(f);
  let act = 0, hits = 0, eta = null, queue = [], t = 0, off = 0; const told = new Set();
  const play = k => { if (told.has(k)) return; told.add(k); queue = LINES[k].map(l => [t + l[0], l[1], l[2]]); };
  return {
    update(dt) {
      if (S.mode !== 'play') { if (S.mode !== 'cine') { el.classList.remove('on'); act = S.mode === 'intro' ? 0 : act; } return; }
      t += dt;
      if (S.act !== act) { act = S.act; hits = 0; eta = null; el.classList.toggle('low', act === 2); play('a' + act); }
      if (act === 1 && eta !== null && S.eta < eta - 4) play('spotted'); eta = S.eta;
      if (act === 3 && S.hits > hits) { hits = S.hits; if (hits === 2) play('hit'); }
      if (queue.length && t >= queue[0][0]) { const [, face, line] = queue.shift(); img.src = src(face); text.textContent = line; el.classList.add('on'); off = t + 2.2 + line.length * .05; }
      if (off && t > off) { off = 0; el.classList.remove('on'); }
    },
  };
}
