// dive-door.js: the first visit to Mall World goes in by the dive (dive.html), once. When the dive hands over, this
// page opens in the dark with one button, "Open your eyes", so the fall runs straight into waking up in the condo.
// Links with something in them (a mushroom port, a test, a frame inside another page) go straight to the game.
(function () {
  var root = document.documentElement, store; if (root.style.display === 'none') return;   // the lock is on
  try { store = localStorage; store.setItem('mw-dive-try', '1'); store.removeItem('mw-dive-try'); } catch (e) { return; }
  var here = location, local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(here.hostname), dived = false;
  try { dived = sessionStorage.getItem('mw-dived') === '1'; sessionStorage.removeItem('mw-dived'); } catch (e) {}
  if (!dived) {
    var plain = !here.search && !here.hash && window.top === window.self;
    if (plain && !store.getItem('mw-dive-v1') && (!local || window.__diveOnLocal)) { root.style.display = 'none'; here.replace('dive.html'); }
    return;
  }
  var fresh = !store.getItem('mw-opening');   // someone part-way through a day keeps the game's own words
  root.classList.add('from-dive');
  var css = document.createElement('style');
  css.textContent = 'html.from-dive #intro{background:#07060a}html.from-dive #intro{display:grid!important;place-items:center!important}html.from-dive #intro[hidden]{display:none!important}html.from-dive #intro .sheet{background:none!important;border:0!important;box-shadow:none!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important;margin:0 auto!important;display:grid!important;justify-items:center;text-align:center;width:auto}html.from-dive #intro .sheet::before,html.from-dive #intro .sheet::after,html.from-dive #intro::before,html.from-dive #intro::after{display:none!important}html.from-dive #introText{padding:0!important;margin:0 0 18px!important;border:0!important;background:none!important}html.from-dive #introText::before,html.from-dive #introText::after{display:none!important}' +
    'html.from-dive #intro .sheet>:not(#enter):not(#introText){display:none!important}html.from-dive #hud,html.from-dive #dream-hud,html.from-dive #credits{visibility:hidden}' +
    'html.from-dive #intro #enter:disabled{opacity:0}html.from-dive #intro #enter:not(:disabled){background:#fff;color:#0a1a9c;border-radius:29px;font-weight:700;min-height:58px;padding:0 34px}';
  document.head.appendChild(css);
  document.addEventListener('DOMContentLoaded', function () {
    var b = document.getElementById('enter'), line = document.getElementById('introText'), was = '';
    function wake() { if (line.dataset.failed) { root.classList.remove('from-dive'); return; } if (b.disabled || was) return;
      if (fresh && /^(Enter After Closing|Begin in Wilshire)$/.test(b.textContent)) { was = b.textContent; b.textContent = 'Open your eyes'; } }
    var see = new MutationObserver(wake); see.observe(b, { attributes: true, childList: true }); see.observe(line, { attributes: true, childList: true }); wake();
    // The game reads this button's own words, so they go back before it hears the press.
    addEventListener('click', function (e) { if (e.target !== b) return; see.disconnect(); if (b.textContent === 'Open your eyes') b.textContent = was; root.classList.remove('from-dive'); }, { capture: true, once: false });
  });
})();
