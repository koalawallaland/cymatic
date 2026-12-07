// preview.js — the public preview (KT, 3 Dec 2026; 3D look from 7 Dec). Loaded only by preview.html, before the game starts.
// The preview is the same game files as index.html, untouched. This script changes three things from outside:
//   1. Nothing is saved. Every visit starts at the morning, and KT's own save in the locked game is never read or written.
//   2. The look is fixed to the full game's 3D (KT, 7 Dec: "not go 2d"). The Look switch, the P key and the
//      "show all controls" button are taken away,
//      along with the shortcuts that open things from later in the game.
//   3. It ends. A few seconds after the morning is over (the game writes its first save at that moment), the picture
//      fades to a "more soon" card.
// Words on the cards are Claude's placeholders for Astra.
(function () {
  // ---- 1 and 2: an in-memory save, with the look already chosen ----
  var mem = new Map([['mw-mode', '3d'], ['mw-quiet', '1']]);
  var ended = false, endTimer = 0, END_AFTER_MS = 7000;
  var P = Storage.prototype;
  P.getItem = function (k) { k = String(k); return mem.has(k) ? mem.get(k) : null; };
  P.setItem = function (k, v) {
    k = String(k); v = String(v);
    if (k === 'mw-mode' || k === 'mw-quiet') return;                 // the look and the quiet frame are not the visitor's to change here
    mem.set(k, v);
    if (k === 'mw-opening' && !endTimer && !ended) endTimer = setTimeout(end, END_AFTER_MS);   // the morning is over
  };
  P.removeItem = function (k) { mem.delete(String(k)); };
  P.clear = function () { mem.clear(); };

  var BLOCKED = { KeyP: 1, KeyJ: 1, KeyM: 1, KeyT: 1, KeyL: 1, KeyK: 1, KeyC: 1 };
  addEventListener('keydown', function (e) {
    if (ended) {
      var inCard = e.target.closest?.('#preview-end');
      if (e.key === 'Tab' || (inCard && (e.key === 'Enter' || e.key === ' '))) {
        e.stopImmediatePropagation(); return; // Keep native navigation/activation; don't steer the game.
      }
      e.stopImmediatePropagation(); e.preventDefault(); return;
    }
    if (BLOCKED[e.code] && !e.target.matches?.('input,textarea,select')) e.stopImmediatePropagation();
  }, true);

  var css = document.createElement('style');
  css.textContent =
    '#hud,#credits,label:has(#mode-setting),label:has(#nightmare),label:has(#drones),#quiet-bar button:not([title="Pause"]){display:none!important}' +
    '#preview-end{position:fixed;inset:0;z-index:99;display:grid;place-items:center;padding:24px;background:#14101c;color:#f4ecfb;opacity:0;transition:opacity 1.6s;font:16px/1.6 ui-monospace,Menlo,Consolas,monospace;text-align:center}' +
    '#preview-end.on{opacity:1}#preview-end[hidden]{display:none}' +
    '#preview-end div{width:min(100%,460px);padding:28px 24px;border:4px solid #f4ecfb;background:#241c2e;box-shadow:8px 8px 0 #eba9d0}' +
    '#preview-end p{margin:0 0 14px}#preview-end .eyebrow{font-size:11px;letter-spacing:.2em;color:#eba9d0}' +
    '#preview-end h2{margin:0 0 14px;font:700 30px/1.15 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.04em}' +
    '#preview-end button{margin:6px 0 16px;padding:14px 20px;border:4px solid #f4ecfb;border-radius:0;background:#eba9d0;color:#241c2e;font:700 16px ui-monospace,Menlo,Consolas,monospace;box-shadow:4px 4px 0 #f4ecfb;cursor:pointer}' +
    '#preview-end a{color:#d9bfe6;font-size:13px}' +
    '#intro .scout-preview-go,#preview-end .scout-preview-go{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:7px 13px;border:2px solid #f5cded;color:#fff0f7;font-weight:750;font-size:15px;text-decoration:none;background:#483153}' +
    '.scout-preview-go:focus-visible{outline:3px solid #f5e88c;outline-offset:3px}' +
    '@media (prefers-reduced-motion:reduce){#preview-end{transition:none}}';
  document.head.append(css);

  // ---- 3: the end ----
  function end() {
    if (ended) return; ended = true;
    var card = document.getElementById('preview-end'); if (!card) return;
    card.hidden = false; requestAnimationFrame(function () { card.classList.add('on'); });
    setTimeout(function () {                                          // once the card covers the picture, stop the game underneath
      try { document.getElementById('pause').click(); } catch (e) {}
      var intro = document.getElementById('intro'); if (intro) intro.hidden = true;
      (card.querySelector('.scout-preview-go') || card.querySelector('button')).focus();
    }, 1700);
  }
  window.MallWorldPreview = { end: end, get ended() { return ended; }, get ending() { return !!endTimer; } };
})();
