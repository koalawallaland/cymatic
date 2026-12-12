// lock.js — KT, 3 Dec 2026: the current Mall World pages are locked for now; the 8-bit preview is the only public way in.
// Loaded first by mall-world/index.html, mall-world/classic.html, mall-world-beta/index.html, mall-world-beta/classic.html
// and mall-world-home/index.html. A visitor without the key is sent to mall-world/locked.html, which points at preview.html.
// KT opens any locked page once with ?key=<her key> and that browser stays unlocked. ?lock puts the lock back on.
// This is a soft lock: the site is public, so the files stay reachable by anyone who goes looking. It is a curtain, not a safe.
// Local test servers (localhost, 127.0.0.1) are never locked, so the playthrough tests run as before.
// KT, 12 Dec 2026: the lock is OFF. Every page opens for everyone. To put it back, set LOCKED to true; nothing else changes.
(function () {
  var LOCKED = false; if (!LOCKED) return;
  var STORE = 'mw-unlock', WANT = 4272263543;
  function hash(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  var host = location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return;
  var open = false;
  try {
    var q = new URLSearchParams(location.search);
    if (q.has('lock')) localStorage.removeItem(STORE);
    var key = q.get('key');
    if (key && hash(key) === WANT) {
      localStorage.setItem(STORE, String(WANT)); open = true;
      q.delete('key'); var rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);   // keep the key out of the address bar
    } else open = localStorage.getItem(STORE) === String(WANT);
  } catch (e) {}
  if (open) return;
  document.documentElement.style.display = 'none';
  location.replace(new URL('locked.html', document.currentScript.src).href);
})();
