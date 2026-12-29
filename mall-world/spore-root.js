// The mushrooms growing in a scene that has its own page. Nothing shows until the trail has woken the network.
//   <script type="module" src="spore-root.js?scene=angel&into=nav.nav&v=web3"></script>
import { CAP, byId, mountMap, readWeb, ring, rootPlace } from './spore-web.js?v=web14';
const q = new URL(import.meta.url).searchParams, scene = q.get('scene'), place = byId[scene];
if (place) {
  const before = q.get('before') && document.querySelector(q.get('before')), host = before?.parentElement ?? document.querySelector(q.get('into') || 'nav') ?? document.body, pauseB = q.get('pause') && document.querySelector(q.get('pause'));
  const css = document.createElement('style'); css.textContent = `.spore-here{display:inline-flex;align-items:center;gap:7px;min-height:44px;padding:6px 14px 6px 10px;border-radius:999px;border:1px solid ${place.color};background:#1b1230;color:#f7f2ff;font:600 15px/1.2 system-ui,sans-serif;cursor:pointer;pointer-events:auto;white-space:nowrap}.spore-here:focus-visible{outline:3px solid #fff;outline-offset:2px}@media(max-width:480px){.spore-here.tight span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.spore-here.tight{padding:6px 11px}}`;
  document.head.append(css);
  const map = mountMap({ base: new URL('./', import.meta.url), here: () => scene });
  let btn = null; const label = () => { btn.innerHTML = `${CAP(place.color, !!readWeb().rooted[scene])}<span>${readWeb().rooted[scene] ? 'Live map' : 'Touch the mushrooms'}</span>`; };
  function show() {
    if (!readWeb().awake) return; if (btn) { label(); return; }
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'spore-here' + (q.has('tight') ? ' tight' : ''); label(); before ? before.before(btn) : host.append(btn);
    btn.onclick = () => { if (rootPlace(scene)) for (const [i, r] of [1, 1.25, 1.5, 2].entries()) ring(place.hz * r, { at: i * .1, len: 1.8 });
      label(); const resting = [...document.querySelectorAll('.card')].some(c => !c.hidden && c.getClientRects().length); if (pauseB && !resting) pauseB.click(); map.open(scene); };
  }
  show(); addEventListener('storage', show); document.addEventListener('visibilitychange', show);
  if (new URLSearchParams(location.search).has('test')) window.__spores = { map };
}
