// SQUISH! Plush Shop: hug a plush to earn hearts, spin it round, adopt it.
// Libraries: canvas-confetti (ISC) and ZzFX (MIT), see ../vendor/THIRD-PARTY-LICENSES.txt.
import confetti from '../vendor/confetti.module.mjs';
import {zzfx} from '../vendor/zzfx.js';
import {PLUSH, MYSTERY, SPIN, START_HEARTS} from './plush-data.js?v=1';

const KEY = 'squish-plush-v1';
const $ = id => document.getElementById(id);
const art = (id, v) => `plush/art/${id}-${v}.webp?v=2`;
const pick = a => a[Math.floor(Math.random() * a.length)];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const byId = Object.fromEntries(PLUSH.map(p => [p.id, p]));

// ---------- save ----------
let s = load();
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && typeof v.hearts === 'number' && Array.isArray(v.adopted)) return {sound: true, hugs: 0, ...v, adopted: v.adopted.filter(id => byId[id])};
  } catch {}
  return {hearts: START_HEARTS, adopted: [], hugs: 0, sound: true};
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
const owned = id => s.adopted.includes(id);

// ---------- juice ----------
const SFX = {
  hop: [.4, .05, 600, 0, .02, .06, 0, 1.6, 6],
  squeak: [.55, .05, 880, .01, .04, .12, 0, 1.4, -18, 0, 0, 0, 0, .1],
  heart: [.35, 0, 1320, 0, .02, .1, 1, .6, 0, 0, 660, .04],
  turn: [.18, .1, 300, 0, .01, .04, 4, 1, 0, 0, 0, 0, 0, .3],
  cheer: [.6, 0, 523, .02, .14, .4, 0, 1.1, 0, 0, 262, .09],
  stamp: [.6, .05, 140, 0, .02, .12, 3, 2, 0, 0, 0, 0, 0, .4],
  nope: [.35, 0, 260, 0, .05, .18, 0, 1, -8],
  open: [.4, .05, 520, .02, .06, .14, 0, 1.2, 4, 0, 260, .04]
};
const sound = name => { if (s.sound) try { zzfx(...SFX[name]); } catch {} };
const burst = (x, y, power = 1) => confetti({
  particleCount: Math.round(80 * power), spread: 70 + 30 * power, startVelocity: 30 + 14 * power, origin: {x, y}, scalar: 1,
  colors: ['#ff8fc4', '#ffc4df', '#c98cf5', '#ffcf6b', '#ffffff', '#9fe3ff'], disableForReducedMotion: true, zIndex: 70
});

function floatHeart(x, y) {
  const pill = $('hearts').getBoundingClientRect();
  const h = document.createElement('span');
  h.className = 'heart'; h.textContent = pick(['💗', '💖', '💕']); h.setAttribute('aria-hidden', 'true');
  h.style.left = `${x - 15}px`; h.style.top = `${y - 15}px`;
  document.body.append(h);
  if (calm()) { h.remove(); return Promise.resolve(); }
  const dx = pill.left + 14 - x, dy = pill.top + 10 - y, wob = (Math.random() - .5) * 120;
  return h.animate([
    {transform: 'translate(0,0) scale(.4)', opacity: 0},
    {transform: `translate(${wob}px,-70px) scale(1.25)`, opacity: 1, offset: .3},
    {transform: `translate(${dx}px,${dy}px) scale(.6)`, opacity: .9}
  ], {duration: 820, easing: 'cubic-bezier(.4,0,.3,1)'}).finished.then(() => h.remove(), () => h.remove());
}
function bumpHearts() {
  $('hearts').textContent = s.hearts;
  const pill = $('hearts').parentElement;
  pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump');
}

// ---------- shop window ----------
function friendButton(p, i) {
  const b = document.createElement('button');
  b.className = 'friend' + (owned(p.id) ? ' adopted' : '');
  b.setAttribute('role', 'listitem');
  b.dataset.id = p.id;
  b.style.setProperty('--d', `${(i * .7) % 2.4}s`);
  b.style.setProperty('--tilt', `${i % 2 ? -1.4 : 1.4}deg`);
  b.style.setProperty('--tag', `${i % 2 ? 2 : -2}deg`);
  b.setAttribute('aria-label', owned(p.id) ? `${p.name}, adopted. Open.` : `${p.name}, ${p.price} hearts. Open.`);
  b.innerHTML = `<span class="art"><img src="${art(p.id, 0)}" alt="" draggable="false"></span>` +
    `<span class="tag">${p.name}<span class="price">${owned(p.id) ? '♡ mine' : `💗${p.price}`}</span></span>`;
  b.onclick = () => { hop(b); sound('hop'); setTimeout(() => open(p.id, b), calm() ? 0 : 200); };
  return b;
}
function mysteryButton() {
  const b = document.createElement('button');
  b.className = 'friend mystery'; b.setAttribute('role', 'listitem');
  b.setAttribute('aria-label', 'Mystery box. A new friend is coming soon.');
  b.innerHTML = `<span class="art"></span><span class="tag">${MYSTERY.name}</span>`;
  b.onclick = () => { hop(b); sound('nope'); greet(pick(MYSTERY.lines)); };
  return b;
}
function hop(el) { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); setTimeout(() => el.classList.remove('hop'), 520); }
function greet(text) { const g = $('greet'); g.textContent = text; g.classList.remove('pop'); void g.offsetWidth; g.classList.add('pop'); }

function renderShop() {
  const [a, b] = [$('shelf-a'), $('shelf-b')];
  a.replaceChildren(...PLUSH.slice(0, 2).map(friendButton));
  b.replaceChildren(...PLUSH.slice(2).map((p, i) => friendButton(p, i + 2)), mysteryButton());
  const n = s.adopted.length, all = PLUSH.length;
  $('goal-count').textContent = `${n}/${all}`;
  $('goal-bar').style.width = `${(n / all) * 100}%`;
  $('goal-title').textContent = n === all ? 'You adopted everyone! ⭐' : 'Adopt every friend';
  document.querySelector('.goal').classList.toggle('done', n === all);
  $('hearts').textContent = s.hearts;
}
function renderPile(newId) {
  const pile = $('pile');
  pile.querySelectorAll('.pal').forEach(e => e.remove());
  $('pile-empty').hidden = s.adopted.length > 0;
  s.adopted.forEach((id, i) => {
    const b = document.createElement('button');
    b.className = 'pal' + (id === newId ? ' new' : '');
    b.setAttribute('role', 'listitem'); b.setAttribute('aria-label', `${byId[id].name}. Open.`);
    b.style.setProperty('--d', `${i * .5}s`);
    b.innerHTML = `<img src="${art(id, i % 2 ? 1 : 0)}" alt="" draggable="false">`;
    b.onclick = () => { sound('hop'); open(id, b); };
    pile.append(b);
  });
}

// ---------- showcase ----------
let cur = null, frame = 0, lastFocus = null, lastHug = 0, spinning = 0;
const big = $('big');
function open(id, from) {
  cur = byId[id]; lastFocus = from || document.activeElement; frame = 0;
  const body = document.createElement('span'); body.className = 'body';
  for (let v = 0; v < 4; v++) {
    const img = new Image(); img.src = art(id, v); img.alt = ''; img.draggable = false;
    body.append(img);
  }
  big.replaceChildren(body);
  big.setAttribute('aria-label', `Hug ${cur.name}`);
  $('show-name').textContent = cur.name;
  $('show-tag').textContent = cur.tag;
  $('say').textContent = '';
  document.querySelector('.show-card').style.setProperty('--tint', cur.tint);
  setFrame(0, true);
  updateAdopt();
  const show = $('show');
  show.hidden = false; show.classList.remove('in'); void show.offsetWidth; show.classList.add('in');
  document.body.style.overflow = 'hidden';
  sound('open');
  setTimeout(() => say(pick(cur.lines)), calm() ? 0 : 380);
  $('hug').focus({preventScroll: true});
}
function close() {
  $('show').hidden = true; $('cert').hidden = true; document.body.style.overflow = '';
  cur = null; spinning++;
  if (lastFocus && lastFocus.isConnected) lastFocus.focus({preventScroll: true});
}
function setFrame(f, quiet) {
  frame = ((f % SPIN.length) + SPIN.length) % SPIN.length;
  const [v, flip] = SPIN[frame];
  big.querySelectorAll('img').forEach((img, i) => { img.classList.toggle('on', i === v); img.classList.toggle('flip', i === v && flip); });
  if (!quiet) {
    big.classList.remove('turn'); void big.offsetWidth; big.classList.add('turn');
    sound('turn');
  }
}
function say(text) { const b = $('say'); b.textContent = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }

function hug(x, y) {
  if (!cur) return;
  const now = performance.now();
  if (now - lastHug < 160) return;
  lastHug = now;
  big.classList.remove('squish'); void big.offsetWidth; big.classList.add('squish');
  sound('squeak');
  s.hugs++;
  if (Math.random() < .55 || s.hugs < 3) say(pick(cur.lines));
  const r = big.getBoundingClientRect();
  const hx = x ?? r.left + r.width / 2, hy = y ?? r.top + r.height * .45;
  s.hearts++; save();
  floatHeart(hx, hy).then(() => { sound('heart'); bumpHearts(); updateAdopt(); });
  if (s.hugs % 10 === 0) { // a bonus heart every tenth hug
    s.hearts++; save();
    setTimeout(() => floatHeart(hx + 30, hy).then(() => { bumpHearts(); updateAdopt(); }), 160);
  }
}
function updateAdopt() {
  const btn = $('adopt');
  if (!cur) return;
  btn.classList.toggle('owned', owned(cur.id));
  if (owned(cur.id)) { btn.disabled = false; btn.textContent = '♡ Yours!'; btn.style.removeProperty('--p'); return; }
  const ok = s.hearts >= cur.price;
  btn.disabled = !ok;
  btn.style.setProperty('--p', `${Math.min(100, (s.hearts / cur.price) * 100)}%`);
  btn.textContent = ok ? `Adopt · 💗${cur.price}` : `💗 ${s.hearts}/${cur.price} · hug!`;
}
function adopt() {
  if (!cur) return;
  if (owned(cur.id)) { hug(); return; }
  if (s.hearts < cur.price) { sound('nope'); say('More hugs please!'); return; }
  s.hearts -= cur.price; s.adopted.push(cur.id); save();
  bumpHearts(); sound('cheer');
  const r = big.getBoundingClientRect();
  burst((r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, 1.2);
  $('cert-img').src = art(cur.id, 0);
  $('cert-name').textContent = cur.name;
  $('cert').hidden = false;
  setTimeout(() => sound('stamp'), calm() ? 0 : 300);
  $('cert-ok').focus({preventScroll: true});
}
function certDone() {
  const id = cur && cur.id;
  $('cert').hidden = true;
  close();
  renderShop(); renderPile(id);
  const all = s.adopted.length === PLUSH.length;
  if (all) {
    greet('You adopted everyone! You’re the best plush parent ever ⭐');
    sound('cheer');
    [.2, .5, .8].forEach((x, i) => setTimeout(() => burst(x, .35, 1.4), i * 220));
  } else {
    greet(pick([`${byId[id].name} loves you! ♡`, `${byId[id].name} is in your plush pile!`, 'Who will you hug next?']));
  }
  $('pile').scrollIntoView({behavior: calm() ? 'auto' : 'smooth', block: 'center'});
}

// Drag to spin; a tap (no drag) is a hug.
(() => {
  const stage = $('stage');
  let id = null, x0 = 0, f0 = 0, moved = false, lastX = 0, lastT = 0, vel = 0;
  stage.addEventListener('pointerdown', e => {
    if (e.button > 0 || e.target.closest('.close')) return;
    id = e.pointerId; x0 = lastX = e.clientX; lastT = performance.now(); f0 = frame; moved = false; vel = 0; spinning++;
    stage.setPointerCapture(id);
  });
  stage.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 12) moved = true;
    if (moved) {
      const f = (((f0 - Math.round(dx / 46)) % SPIN.length) + SPIN.length) % SPIN.length;
      if (f !== frame) setFrame(f);
      $('drag-hint').classList.add('gone');
    }
    const t = performance.now();
    vel = (e.clientX - lastX) / Math.max(1, t - lastT); lastX = e.clientX; lastT = t;
  });
  const up = e => {
    if (e.pointerId !== id) return;
    id = null;
    if (!moved) { hug(e.clientX, e.clientY); return; }
    let steps = Math.min(6, Math.round(Math.abs(vel) * 4));
    const dir = vel > 0 ? -1 : 1, token = ++spinning;
    const coast = (k, wait) => {
      if (k <= 0 || token !== spinning) return;
      setFrame(frame + dir);
      setTimeout(() => coast(k - 1, wait * 1.35), wait);
    };
    if (!calm()) coast(steps, 70);
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', e => { if (e.pointerId === id) id = null; });
  big.addEventListener('keydown', e => { // keyboard: arrows spin, Enter/Space hug
    if (e.key === 'ArrowLeft') { setFrame(frame - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { setFrame(frame + 1); e.preventDefault(); }
  });
  big.addEventListener('click', e => { if (e.detail === 0) hug(); }); // keyboard click only
})();

function spinAround() {
  const token = ++spinning;
  let k = 0;
  const step = () => {
    if (token !== spinning || !cur) return;
    setFrame(frame + 1);
    if (++k < SPIN.length) setTimeout(step, calm() ? 0 : 130);
  };
  step();
  $('drag-hint').classList.add('gone');
}

// ---------- wire up ----------
$('hug').onclick = () => hug();
$('spin').onclick = spinAround;
$('adopt').onclick = adopt;
$('cert-ok').onclick = certDone;
$('close').onclick = close;
$('show').addEventListener('click', e => { if (e.target === $('show')) close(); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || $('show').hidden) return;
  if (!$('cert').hidden) certDone(); else close();
});
const soundBtn = $('sound');
const paintSound = () => { soundBtn.setAttribute('aria-pressed', String(s.sound)); soundBtn.setAttribute('aria-label', s.sound ? 'Sound on' : 'Sound off'); soundBtn.textContent = s.sound ? '♪' : '♪̸'; };
soundBtn.onclick = () => { s.sound = !s.sound; save(); paintSound(); sound('hop'); };
paintSound();

renderShop();
renderPile();
if (s.adopted.length === PLUSH.length) greet('Welcome back! Your plush missed you ♡');
else if (s.adopted.length) greet(`Welcome back! ${PLUSH.length - s.adopted.length} more friend${PLUSH.length - s.adopted.length > 1 ? 's' : ''} to adopt ♡`);
// Warm the cache so the turntable never blinks.
addEventListener('load', () => PLUSH.forEach(p => { for (let v = 0; v < 4; v++) new Image().src = art(p.id, v); }));
