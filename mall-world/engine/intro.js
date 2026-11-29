// Game-loader intro: BIOS text -> loading window -> caution dialog -> start window.
// Drives itself from #enter's state (main.js enables it once the world is built).
import { KOALA, KOALA_CROWN, spriteCanvas } from './sprites.js';

const $ = (id) => document.getElementById(id);
const intro = $('intro');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const enter = $('enter');
let stage = 'boot', shown = 0, ready = false, failed = false, entered = false, warned = false;

// Storefront logo (original pixel art).
const LOGO = [
  '......................',
  '..pppmmpppmmpppmmppp..',
  '.pppmmpppmmpppmmpppp..',
  '.pmmpppmmpppmmpppmmp..',
  '.oooooooooooooooooo...',
  '.o....o........o...o..',
  '.o.ww.o..bbbb..o.ww.o.',
  '.o.ww.o..bbbb..o.ww.o.',
  '.o....o..bbbb..o....o.',
  '.o....o..bbbb..o....o.',
  '.o..s.o..bbbb..o.s..o.',
  '.oooooooooooooooooooo.',
  '......................',
];
const LP = { p: '#f08cc6', m: '#9fe8d6', o: '#2b2a8f', w: '#cfe9ff', b: '#6b5fb3', s: '#ffe27a' };
(function drawLogo() {
  const c = $('logo'); if (!c) return; const x = c.getContext('2d');
  LOGO.forEach((row, y) => [...row].forEach((k, i) => { if (LP[k]) { x.fillStyle = LP[k]; x.fillRect(i, y + 1, 1, 1); } }));
})();

const sayK = $('say-koala'); if (sayK) sayK.appendChild(spriteCanvas(KOALA_CROWN));
const barK = $('bar-koala'); if (barK) barK.appendChild(spriteCanvas(KOALA));

const TIPS = [
  'tip: the mycelium roots hum louder when the drone is near.',
  'tip: befriend stray drones to carry more and unlock the map.',
  'tip: eight parts. one bench. build the Dew Engine.',
  'tip: hearts come back if you rest by a glowing root.',
  'tip: it is always a little after closing.',
  'tip: press P to flip the pixel look on and off.',
];
let tipI = 0; const tip = $('tip');
function nextTip() { if (tip) tip.textContent = TIPS[tipI++ % TIPS.length]; }
nextTip(); if (!reduce) setInterval(() => stage === 'load' && nextTip(), 2600);

function setStage(s) {
  stage = s;
  intro.classList.toggle('stage-boot', s === 'boot');
  $('win-load').hidden = !(s === 'load');
  $('win-warn').hidden = !(s === 'warn');
  $('win-menu').hidden = !(s === 'menu');
  if (s === 'warn') $('warn-ok').focus({ preventScroll: true });
  if (s === 'menu') (enter.disabled ? enter : enter).focus({ preventScroll: true });
}

// BIOS
const BIOS = [
  'CRYNET BIOS v0.20  (c) after-hours systems',
  'memory test ............ 640K ok',
  'detecting escalators ... 2 found',
  'detecting fountains .... <i>off</i>',
  'mounting /atrium ........ ok',
  'mounting /hotel ......... ok',
  'mounting /toilets ....... <i>ok?</i>',
  'mounting /tokyo ......... ok',
  'mycelium link .......... <i>listening</i>',
  'starting after_closing.exe',
];
function runBios(done) {
  const out = $('bios-text'); let i = 0, ended = false;
  const finish = () => { if (ended) return; ended = true; done(); };
  $('bios').addEventListener('pointerdown', finish, { once: true });
  addEventListener('keydown', finish, { once: true });
  if (reduce) return finish();
  (function step() {
    if (ended) return;
    if (i >= BIOS.length) return setTimeout(finish, 260);
    out.innerHTML += BIOS[i++] + '\n';
    setTimeout(step, 150);
  })();
}

// Loading bar: climbs on its own, holds near 92% until the world is really ready.
const fill = $('bar-fill'), pct = $('bar-pct'), bar = $('bar'), barKoala = $('bar-koala');
function setPct(n) {
  n = Math.round(n);
  fill.style.width = n + '%'; pct.textContent = n + '%'; bar.setAttribute('aria-valuenow', n);
  const track = bar.clientWidth - 8;
  barKoala.style.left = Math.max(0, track * n / 100 - 26) + 'px';
  if (stage === 'menu' && !ready && !failed) enter.textContent = 'Loading… ' + n + '%';
}
let t0 = performance.now(), minMs = reduce ? 300 : 2800;
function tick() {
  const el = performance.now() - t0;
  const target = ready ? 100 : Math.min(92, (el / minMs) * 92);
  shown += Math.max(0.35, (target - shown) * 0.08);
  if (shown > target) shown = target;
  setPct(shown);
  if (ready && shown >= 99.5 && el >= minMs) { setPct(100); return afterLoad(); }
  if (failed) return;
  requestAnimationFrame(tick);
}
function afterLoad() {
  if (stage === 'menu' || entered) return;
  setTimeout(() => stage === 'load' && setStage(warned ? 'menu' : 'warn'), 350);
}

// React to main.js changing the Enter button.
function sync() {
  const label = enter.textContent;
  if (/retry|reload/i.test(label)) {
    failed = true; intro.classList.add('err'); $('bar-pct').textContent = 'crash'; setStage('menu');
    $('win-menu').querySelector('h1').textContent = 'Something crashed.';
    $('win-menu').querySelector('.sub').textContent = 'the mall did not finish loading';
    return;
  }
  if (!enter.disabled && !ready) { ready = true; enter.textContent = 'Enter the mall'; }
}
new MutationObserver(sync).observe(enter, { attributes: true, attributeFilter: ['disabled'], childList: true, characterData: true, subtree: true });

$('warn-ok').addEventListener('click', () => { warned = true; setStage('menu'); if (ready) enter.textContent = 'Enter the mall'; });

// Pausing returns to the start window, not the boot sequence.
new MutationObserver(() => {
  if (!intro.hidden) { if (entered) { stage = 'menu'; intro.classList.remove('stage-boot'); setStage('menu'); } }
  else entered = true;
}).observe(intro, { attributes: true, attributeFilter: ['hidden'] });

if (!enter.disabled) ready = true;
runBios(() => { setStage('load'); t0 = performance.now(); requestAnimationFrame(tick); });
