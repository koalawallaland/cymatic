// Visual-novel style layer for Mall World: a dialogue box with a nametag and a menu row,
// pixel hearts, and a small dock. All sprites are drawn in code (see sprites.js).
import { KOALA, HEART, ICONS, spriteCanvas } from './sprites.js';

const SCENES = {
  atrium: { who: 'pocketkoala', lines: [
    'welcome back. the fountain is off, but i can still hear it ( ◜ᴗ◝ )',
    'everything is closed. that just means it’s ours.',
  ] },
  toilets: { who: 'guest_02', lines: [
    'the hand dryer is humming a note. i think it likes you (っ◞‸◟ c)',
    'that stall is out of order. it might just want to hear something first.',
  ] },
  hotel: { who: 'concierge', lines: [
    'your room is ready. it was ready yesterday, too ( ˘ω˘ )',
    'the lavender coffee is on the house. everything is, after hours.',
  ] },
  tokyo: { who: 'viewer_01', lines: [
    'the viewer count says 1. it has always said 1 ( ´ ▽ ` )',
    'the sky over the gallery is listening. there’s a telescope if you want to look.',
  ] },
};
const PLACES = { atrium: 'Atrium', toilets: 'Toilet World', hotel: 'Hotel', tokyo: 'Tokyo' };
const EMPTY_HEART = { p: '#4a3d57', w: '#4a3d57' };

export function mountDreamUI({ room, getLoad, pause, scopeLink, relay }) {
  const $ = (id) => document.getElementById(id);
  const vn = $('vn'), who = $('vn-name'), text = $('vn-text'), more = $('vn-more'), sr = $('vn-sr');
  const log = $('vn-log'), logList = $('vn-log-list');
  const hud = $('vn-hud'), hearts = [...document.querySelectorAll('#vn-hearts i')];
  const pixel = $('pixel'), autoBtn = $('vn-auto'), pixelBtn = $('vn-pixel');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  $('vn-face').append(spriteCanvas(KOALA));
  hearts.forEach((h) => { h.append(spriteCanvas(HEART)); h.append(spriteCanvas(HEART, EMPTY_HEART)); });
  for (const [id, rows] of [['dock-diary', ICONS.diary], ['dock-map', ICONS.map], ['dock-phone', ICONS.phone], ['dock-cam', ICONS.cam], ['dock-jam', ICONS.jam], ['vn-pack', ICONS.drone]]) {
    $(id).prepend(spriteCanvas(rows));
  }

  let scene = null, index = 0, line = '', typed = 0, typing = false;
  let timer = 0, hideTimer = 0, auto = false, lastRoom = '', lastHearts = -1, tick = 0;
  const history = [];
  const clearTimers = () => { clearInterval(timer); clearTimeout(hideTimer); timer = 0; hideTimer = 0; };
  const isLast = () => !scene || index >= scene.lines.length - 1;

  let prio = false;
  function hide() { clearTimers(); typing = false; vn.hidden = true; prio = false; }
  function settle() {
    clearInterval(timer);
    typing = false;
    text.textContent = line;
    more.hidden = isLast();
    clearTimeout(hideTimer);
    if (isLast()) hideTimer = setTimeout(hide, auto ? 5000 : 9000);
    else if (auto) hideTimer = setTimeout(advance, 3000);
  }
  function say() {
    clearTimers();
    line = scene.lines[index];
    history.push({ who: scene.who, line });
    sr.textContent = scene.who + ': ' + line;
    typed = 0; typing = true; more.hidden = true; text.textContent = '';
    if (reduced.matches) { settle(); return; }
    timer = setInterval(() => {
      typed += 1;
      text.textContent = line.slice(0, typed);
      if (typed >= line.length) settle();
    }, 28);
  }
  function play(next) {
    scene = next;
    if (!scene) return;
    index = 0;
    who.textContent = scene.who;
    vn.hidden = false;
    say();
  }
  const show = (key) => play(SCENES[key]);
  function advance() {
    if (vn.hidden || !scene) return;
    if (typing) { settle(); return; }
    if (isLast()) { hide(); return; }
    index += 1;
    say();
  }

  function setPressed(button, value) { button.setAttribute('aria-pressed', String(value)); }
  function setAuto(value) {
    auto = value; setPressed(autoBtn, auto);
    if (auto && !typing && !vn.hidden && !isLast()) { clearTimeout(hideTimer); hideTimer = setTimeout(advance, 3000); }
  }
  function setPixel(value) {
    pixel.checked = value;
    pixel.dispatchEvent(new Event('change'));
    setPressed(pixelBtn, value);
  }
  function openLog() {
    if (document.pointerLockElement) pause();
    logList.replaceChildren(...(history.length ? history : [{ who: '', line: 'Nothing yet. Walk somewhere.' }]).map((entry) => {
      const li = document.createElement('li');
      if (entry.who) { const b = document.createElement('b'); b.textContent = entry.who; li.append(b, ' '); }
      li.append(entry.line);
      return li;
    }));
    log.hidden = false;
    $('vn-log-close').focus();
  }
  const closeLog = () => { log.hidden = true; };

  $('vn-box').addEventListener('click', (event) => { if (!event.target.closest('#vn-menu')) advance(); });
  $('vn-skip').addEventListener('click', hide);
  autoBtn.addEventListener('click', () => setAuto(!auto));
  pixelBtn.addEventListener('click', () => setPixel(!pixel.checked));
  $('vn-history').addEventListener('click', openLog);
  $('vn-log-close').addEventListener('click', closeLog);
  log.addEventListener('keydown', (event) => { if (event.key === 'Escape') closeLog(); });
  pixel.addEventListener('change', () => setPressed(pixelBtn, pixel.checked));
  setPressed(pixelBtn, pixel.checked);

  $('dock-phone').addEventListener('click', () => $('shift-toggle').click());
  const map = $('vn-map');
  $('dock-map').addEventListener('click', () => {
    map.hidden = !map.hidden;
    $('dock-map').setAttribute('aria-expanded', String(!map.hidden));
  });
  function buildMap() {
    map.replaceChildren(...Object.entries(PLACES).map(([key, label]) => {
      const b = document.createElement('button');
      b.type = 'button';
      const open = !relay || relay.can(key);
      b.textContent = open ? label : label + ' · needs ' + relay.need(key) + ' drone' + (relay.need(key) > 1 ? 's' : '');
      b.setAttribute('aria-disabled', String(!open));
      b.addEventListener('click', () => {
        if (!open) return;
        $('destination').value = key;
        $('destination').dispatchEvent(new Event('change'));
        map.hidden = true;
        $('dock-map').setAttribute('aria-expanded', 'false');
      });
      return b;
    }));
  }
  buildMap();
  $('dock-map').addEventListener('click', buildMap);

  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest?.('input,select,textarea')) return;
    const onControl = event.target.closest?.('button,a');
    if (event.code === 'Enter' && !onControl && !vn.hidden) { event.preventDefault(); advance(); }
    else if (event.code === 'KeyH' && !onControl) { log.hidden ? openLog() : closeLog(); }
    else if (event.code === 'KeyP' && !onControl) setPixel(!pixel.checked);
  });

  return {
    show,
    speak: (who, lines) => { play({ who, lines }); prio = true; },
    update(active, dt = 0) {
      if (active && hud.hidden) hud.hidden = false;
      const here = room();
      if (active && here !== lastRoom) { lastRoom = here; if (!(prio && !vn.hidden)) show(here); }
      document.body.classList.toggle('scope-near', !scopeLink.hidden);
      tick += dt;
      if (tick > 0.25) {
        tick = 0;
        const load = getLoad();
        const full = load >= 100 ? 0 : load >= 67 ? 1 : load >= 34 ? 2 : 3;
        if (full !== lastHearts) {
          lastHearts = full;
          hearts.forEach((h, i) => h.classList.toggle('empty', i >= full));
          $('vn-hearts').setAttribute('aria-label', 'Calm: ' + full + ' of 3');
        }
      }
    },
  };
}
