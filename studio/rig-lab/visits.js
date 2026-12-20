// KT Live's private visit counter (KT, 17 Dec 2026). Adds one to a daily total: page opened, Talk reached her,
// she was busy, her voice was offline, or a Watch was started. Nothing about the visitor is sent or kept.
// Each is counted once per browser tab session, so the totals are close to visits, not clicks.
// KT's own devices are skipped (the same switch as blog/stats.html). Totals: studio/rig-lab/visits.html.
import { wallConfig } from '../../wall/config.js';
export const OWNER = 'kwl-journal-owner';
export const EVENTS = ['open', 'talk', 'busy', 'offline', 'watch'];
export const isOwner = () => { try { return localStorage.getItem(OWNER) === '1' } catch { return false } };

export async function rpc(name, body, opts = {}) {
  const r = await fetch(`${wallConfig.supabaseUrl}/rest/v1/rpc/${name}`, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', apikey: wallConfig.publishableKey }, body: JSON.stringify(body), ...opts });
  if (!r.ok) throw Error('HTTP ' + r.status);
  return r.status === 204 ? null : r.json().catch(() => null);
}

const sent = new Set();
export function countVisit(event) {
  // Only on the live site: previews, tests and robots don't count.
  if (!EVENTS.includes(event) || location.hostname !== 'koalawallaland.github.io' || navigator.webdriver || isOwner() || sent.has(event)) return;
  const key = 'kt-live-visit-' + event;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1') } catch {}
  sent.add(event); rpc('kt_live_hit', { p_event: event }, { keepalive: true }).catch(() => {});
}
// A visit is someone looking at the page for a few seconds, not a preview or a tab left in the background.
export function countOpen(after = 3000) {
  let t = 0; const go = () => { clearTimeout(t); if (!document.hidden) t = setTimeout(() => { document.removeEventListener('visibilitychange', go); countVisit('open') }, after) };
  document.addEventListener('visibilitychange', go); go();
}
