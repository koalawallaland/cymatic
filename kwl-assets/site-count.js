// Hidden daily totals for the desk and Mall World (KT, 26 Dec 2026), and for every page (KT, 30 Dec 2026). Adds one
// to a day's total and shows nothing. Nothing about the visitor is sent or kept. Each event and each page counts once
// per browser tab session. KT's own devices are skipped (the switch on studio/rig-lab/visits.html, where the totals
// are), and so are frames, previews and robots. Every public page loads this file; tests/site-count.test.mjs checks.
import { rpc, isOwner } from '../studio/rig-lab/visits.js?v=visits1';
import { chapterStop, reader } from '../mall-world/mw-state.js';
export const EVENTS = ['desk', 'mall', 'start', 'daycare', 'stop1', 'stop2', 'stop3', 'stop4', 'stop5', 'stop6', 'stop7', 'stop8', 'end'];
const BEST = 'kwl-mall-best', END = 9;
// The Mall World pages whose opens and starts make up the game's own totals. Its other pages count only as pages.
export const GAME = ['angel-machine', 'backrooms', 'balcony', 'bentov-room', 'ciao-garden', 'classic', 'coast-drive', 'daycare', 'district', 'dive', 'edelweiss', 'flight222', 'fordcity', 'garden-table', 'heist', 'hillsdale', 'index', 'konpira', 'light-hall', 'moon-relay', 'night-shift', 'oldmill', 'other-end', 'reaper-chase', 'reaper-drive', 'venusfort'];
// A page's name in the totals: its address under the site, without index.html or .html ("blog/oreo", "home", "index").
export const PAGE = /^[a-z0-9][a-z0-9/_-]{0,79}$/;
export const pageKey = path => {
  const key = String(path).toLowerCase().replace(/^\/cymatic(\/|$)/, '').replace(/^\/+/, '').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '').replace(/\/+$/, '') || 'index';
  return PAGE.test(key) ? key : null;
};

// How far a save is: Chapter I's stops 0 to 8, then 9 once it has ended.
export const reached = read => read('mw-depths').ended === true ? END : chapterStop(read);
// The stops passed between the furthest already counted and now.
export const passed = (best, now) => Array.from({ length: Math.max(0, now - best) }, (_, i) => best + 1 + i).map(n => n === END ? 'end' : 'stop' + n);

const sent = new Set();
function once(name) {
  if (location.hostname !== 'koalawallaland.github.io' || window.top !== window.self || navigator.webdriver || isOwner() || sent.has(name)) return false;
  try { if (sessionStorage.getItem(name)) return false; sessionStorage.setItem(name, '1'); } catch {}
  sent.add(name); return true;
}
function count(event) { if (EVENTS.includes(event) && once('kwl-count-' + event)) rpc('site_hit', { p_event: event }, { keepalive: true }).catch(() => {}); }
function countPage(page) { if (once('kwl-page-' + page)) rpc('page_hit', { p_page: page }, { keepalive: true }).catch(() => {}); }
// An open is someone looking at the page for a few seconds, not a tab left in the background.
function whenSeen(fn, after = 3000) {
  let t = 0; const go = () => { clearTimeout(t); if (!document.hidden) t = setTimeout(() => { document.removeEventListener('visibilitychange', go); fn(); }, after); };
  document.addEventListener('visibilitychange', go); go();
}
function watchChapter() {
  let store; try { store = localStorage; } catch { return; }
  const read = reader(store), save = n => { try { store.setItem(BEST, String(n)); } catch {} };
  // A save from before counting began starts from where it is, so old progress isn't counted as today's.
  let best = parseInt(store.getItem(BEST) ?? '', 10); if (!(best >= 0)) save(best = reached(read));
  const look = () => { const now = reached(read); if (now > best) { passed(best, now).forEach(count); save(best = now); } };
  look(); setInterval(look, 5000); addEventListener('pagehide', look);
}
function watchStart(page) {
  const main = { index: '#enter', dive: '#go', daycare: '#walkIn' }[page];
  const press = e => {
    if (!e.isTrusted) return;
    if (main ? !e.target.closest?.(main) || document.getElementById('introText')?.dataset.failed : e.target.closest?.('a')) return;
    count('mall'); count('start'); removeEventListener('click', press, true); if (!main) removeEventListener('keydown', press, true);
  };
  addEventListener('click', press, true); if (!main) addEventListener('keydown', press, true);
}
if (typeof document !== 'undefined') try {
  const key = pageKey(location.pathname), game = key?.match(/^mall-world(?:\/([a-z0-9-]+))?$/), page = game && (game[1] || 'index');
  if (key) whenSeen(() => countPage(key));
  if (page && GAME.includes(page)) {
    whenSeen(() => { count('mall'); if (page === 'daycare') count('daycare'); });
    watchStart(page); watchChapter();
  } else if (key === 'home') whenSeen(() => count('desk'));
} catch {}
