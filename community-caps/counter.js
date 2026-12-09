// counter.js: the small digital counter. It shows how many casts are really saved in the Community Tray,
// read from the tray itself. If the tray cannot be reached it shows dashes, never a guess.
import {count} from './api.js?v=tray1';
const css=`a.tray-count.tray-count{display:inline-flex;align-items:center;gap:7px;padding:5px 9px 5px 8px;border-radius:9px;background:#10201a;border:1px solid #2f5a48;
 box-shadow:inset 0 0 0 2px #0a1511,0 0 14px #7dffb822;color:#7dffb8;text-decoration:none;font:700 10px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.14em;min-height:30px;pointer-events:auto;-webkit-backdrop-filter:none;backdrop-filter:none}
.tray-count b{font:700 17px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.12em;font-variant-numeric:tabular-nums;text-shadow:0 0 8px #7dffb8aa}
.tray-count[data-state=off] b{color:#3c6b55;text-shadow:none}
.tray-count:focus-visible{outline:2px solid #d8ff3e;outline-offset:3px}
.tray-count.is-corner{position:fixed;z-index:40;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom))}
@media(prefers-reduced-motion:no-preference){.tray-count.tick b{animation:tray-tick .5s ease-out}}
@keyframes tray-tick{0%{color:#fff;text-shadow:0 0 14px #fff}100%{color:#7dffb8}}`;
function style(){if(document.getElementById('tray-count-style'))return;const s=document.createElement('style');s.id='tray-count-style';s.textContent=css;document.head.append(s)}
const pad=n=>String(n).padStart(4,'0');
// href: where the tray lives from this page. Returns the element; it keeps itself current.
export function mountCounter({href,parent=document.body,corner=false}){style();
 const a=document.createElement('a');a.className='tray-count'+(corner?' is-corner':'');a.href=href;a.dataset.state='off';
 const label=document.createElement('span');label.textContent='TRAY';const digits=document.createElement('b');digits.textContent='----';a.append(label,digits);
 a.setAttribute('aria-label','Community tray. Count loading.');parent.append(a);
 let shown=null;
 async function refresh(){const n=await count();if(n===null){if(shown===null){a.dataset.state='off';a.setAttribute('aria-label','Community tray. The count is unavailable right now.')}return}
  if(shown!==null&&n!==shown){a.classList.remove('tick');void a.offsetWidth;a.classList.add('tick')}
  shown=n;digits.textContent=pad(n);a.dataset.state='on';a.dataset.count=String(n);a.setAttribute('aria-label','Community tray: '+n+(n===1?' cast':' casts')+' saved by visitors. Open the tray.')}
 refresh();window.addEventListener('kwl-tray-saved',refresh);window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 a.refresh=refresh;return a}
