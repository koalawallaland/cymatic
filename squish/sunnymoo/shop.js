// SQUISH! Squishy Store — the game layer over the Sunnymoo studios (KT for Coco, 4 Dec 2026:
// "polish the crap out of that studio. it needs to feel much more like a game. and I'd love for it to be in the SQUISH store").
// Customers come to the counter with a picture order, you make it at the squishy, wax or slime bench,
// they pay in coins and stars. Coins buy decorations for the shop; every colour you make fills a sticker book;
// stars level the shop up and open new benches. Sunny the shopkeeper talks you through it in a few words.
// Libraries: canvas-confetti (ISC) and ZzFX (MIT), see ../vendor/THIRD-PARTY-LICENSES.txt. No sound or art files.
import confetti from '../vendor/confetti.module.mjs';
import {zzfx} from '../vendor/zzfx.js';
import {colors,names,fresh,art} from './maker.js?v=worktop3';

const KEY = 'squish-store-v1';
const SHAPES = ['Bao', 'Kitten', 'Puddle'], TEXTURES = ['Glossy', 'Butter', 'Floam'];
const KINDS = [{name: 'Squishy', bench: 'squishy', icon: '🥟'}, {name: 'Wax crackle', bench: 'wax', icon: '🕯️'}, {name: 'Slime', bench: 'slime', icon: '🫧'}];
const CUSTOMERS = ['🐰', '🐻', '🐱', '🐸', '🐼', '🦊', '🐨', '🐶', '🐹', '🦄', '🐧', '🐷', '🐮', '🦋', '🐢', '🐙'];
const NAMES = ['Bun', 'Mochi', 'Pip', 'Lulu', 'Boba', 'Kiki', 'Nori', 'Peach', 'Tofu', 'Dot', 'Bean', 'Suki', 'Coco', 'Fig', 'Momo', 'Yuzu'];
const LEVELS = [0, 3, 8, 15, 25, 38, 54, 74, 98, 126, 160];                       // stars needed for each shop level
const DECOR = [
  {id: 'lights', icon: '✨', name: 'Fairy lights', price: 25},
  {id: 'plant', icon: '🪴', name: 'Fluffy plant', price: 35},
  {id: 'sign', icon: '💡', name: 'SQUISH! neon', price: 50},
  {id: 'rug', icon: '🌈', name: 'Rainbow rug', price: 70},
  {id: 'bubbles', icon: '🫧', name: 'Bubble machine', price: 90},
  {id: 'lamp', icon: '🏮', name: 'Bao lamp', price: 120},
  {id: 'jars', icon: '🍯', name: 'Glitter jar wall', price: 160},
  {id: 'crown', icon: '👑', name: 'Golden counter', price: 220}
];
const SUNNY = {
  hello: ['Hi! Customers are waiting!', 'Welcome back, shopkeeper!', 'Ready to squish?'],
  order: ['Look what they want!', 'Can you make this?', 'Ooh, a new order!'],
  perfect: ['PERFECT!', 'Wow, exactly right!', 'They LOVE it!'],
  good: ['So cute!', 'Nice job!', 'Almost perfect!'],
  oops: ['Oops, wrong kind!', 'Hmm, try the picture!'],
  level: ['Level up! New things to make!']
};
const pick = a => a[Math.floor(Math.random() * a.length)];
const rand = n => Math.floor(Math.random() * n);

let s = load();
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (v && typeof v.coins === 'number') return {coins: 0, stars: 0, served: 0, decor: [], stickers: [], order: null, sound: true, ...v};
  } catch {}
  return {coins: 10, stars: 0, served: 0, decor: [], stickers: [], order: null, sound: true};
}
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} }
export const level = () => LEVELS.filter(t => s.stars >= t).length;               // 1-based
const calm = () => document.documentElement.dataset.calm === 'true';

// ---------- juice ----------
const SFX = {
  tap: [.4, .05, 520, 0, .01, .05, 0, 1.8, -4],
  pop: [.6, .05, 340, 0, .01, .09, 0, 1.4, 12, 0, 0, 0, 0, .2],
  coin: [.45, 0, 1180, 0, .02, .2, 1, .6, 0, 0, 470, .06],
  star: [.5, 0, 880, 0, .05, .28, 0, 1.2],
  cheer: [.55, 0, 523, .02, .12, .35, 0, 1.1, 0, 0, 262, .09],
  arrive: [.35, .1, 720, .02, .06, .2, 0, 1, 2, 0, 120, .05],
  oops: [.45, 0, 300, 0, .08, .3, 3, 1, -14],
  buy: [.5, 0, 660, 0, .05, .25, 1, 1, 0, 0, 330, .08]
};
export function sound(name, pitch = 1) {
  if (!s.sound || calm()) return;
  const p = SFX[name].slice(); p[2] *= pitch;
  try { zzfx(...p); } catch {}
}
function buzz(ms = 12) { try { if (!calm()) navigator.vibrate?.(ms); } catch {} }
export function burst(at, hues, power = 1) {
  if (calm()) return;
  const r = at?.getBoundingClientRect?.(), x = r ? (r.left + r.width / 2) / innerWidth : .5, y = r ? (r.top + r.height / 2) / innerHeight : .5;
  confetti({particleCount: Math.round(70 * power), spread: 70 + 30 * power, startVelocity: 32 + 12 * power, origin: {x, y}, colors: hues, scalar: .95, disableForReducedMotion: true, zIndex: 50});
}
function bounce(el, scale = 1.18) {
  if (!el || calm()) return;
  el.animate([{transform: 'scale(1)'}, {transform: `scale(${scale},${2 - scale})`}, {transform: `scale(${2 - scale},${scale})`}, {transform: 'scale(1)'}], {duration: 380, easing: 'cubic-bezier(.3,1.6,.5,1)'});
}
function flyCoins(from, to, n) {                                                 // little coins hop from the customer to the purse
  if (calm() || !from || !to) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  for (let i = 0; i < Math.min(n, 12); i++) {
    const c = document.createElement('span'); c.className = 'fly-coin'; c.textContent = '🪙'; document.body.append(c);
    const x0 = a.left + a.width / 2 + (Math.random() - .5) * 40, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
    c.animate([{transform: `translate(${x0}px,${y0}px) scale(.6)`, opacity: 0}, {transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 90}px) scale(1.2)`, opacity: 1, offset: .5}, {transform: `translate(${x1}px,${y1}px) scale(.7)`, opacity: .9}],
      {duration: 700 + i * 60, delay: i * 55, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards'}).onfinish = () => { c.remove(); sound('coin', 1 + i * .04); };
  }
}

// ---------- orders ----------
export function newOrder() {
  const open = Math.min(3, level());                                            // level 1 squishies, 2 adds wax, 3 adds slime
  const kind = rand(open), r = {...fresh(kind), pigment: rand(6)};
  if (kind === 2) r.finish = rand(3); else r.shape = rand(3);
  if (kind === 1) r.accent = rand(6);
  const who = rand(CUSTOMERS.length);
  s.order = {r, face: CUSTOMERS[who], name: NAMES[who], tip: level() >= 4 && Math.random() < .35 ? 5 + rand(10) : 0};
  persist(); return s.order;
}
export const activeOrder = () => s.order;
export function wants(kind, key) {                                               // which option the customer asked for at this step
  const o = s.order?.r; if (!o || o.kind !== kind) return null;
  if (key === 'pigment') return o.pigment;
  if (key === 'shape' && kind !== 2) return o.shape;
  if (key === 'finish' && kind === 2) return o.finish;
  return null;
}
const trait = r => r.kind === 2 ? TEXTURES[r.finish] : SHAPES[r.shape];
function score(made) {
  const o = s.order.r;
  if (made.kind !== o.kind) return 0;
  return 1 + (made.pigment === o.pigment) + (made.kind === 2 ? made.finish === o.finish : made.shape === o.shape);
}

// ---------- screens ----------
function hud() {
  const lv = level(), lo = LEVELS[lv - 1], hi = LEVELS[lv] ?? lo + 40, pct = Math.min(100, Math.round(100 * (s.stars - lo) / (hi - lo)));
  return `<div class="hud" role="group" aria-label="Your shop">
    <span class="purse" aria-label="${s.coins} coins">🪙 <b>${s.coins}</b></span>
    <span class="level" aria-label="Shop level ${lv}">⭐ Lv ${lv}<i style="--p:${pct}%"></i></span>
    <button class="hud-btn" data-go="book" aria-label="Sticker book">📒</button>
    <button class="hud-btn" data-go="decor" aria-label="Decorate the shop">🛋️</button>
    <button class="hud-btn" data-go="trade" aria-label="Trade Corner">🔁</button>
    <button class="hud-btn snd" aria-pressed="${s.sound}" aria-label="Sound">${s.sound ? '🔊' : '🔈'}</button></div>`;
}
function sunny(line) {
  return `<div class="sunny" aria-hidden="true"><svg viewBox="0 0 120 120"><ellipse cx="60" cy="112" rx="38" ry="6" fill="#0002"/>
    <path d="M24 46q-14-6-18 4 8 6 20 2zM96 46q14-6 18 4-8 6-20 2z" fill="#fff3e4" stroke="#6a4b5c" stroke-width="3"/>
    <path d="M38 30q-4-14 4-18 4 8 2 18zM82 30q4-14-4-18-4 8-2 18z" fill="#ffd36b" stroke="#6a4b5c" stroke-width="3"/>
    <ellipse cx="60" cy="58" rx="38" ry="34" fill="#fffaf2" stroke="#6a4b5c" stroke-width="3"/>
    <path d="M30 44q8-14 22-12-4 12-22 12z" fill="#7a5a6b"/><ellipse cx="60" cy="76" rx="22" ry="14" fill="#ffc2d6" stroke="#6a4b5c" stroke-width="3"/>
    <circle cx="52" cy="76" r="3" fill="#6a4b5c"/><circle cx="68" cy="76" r="3" fill="#6a4b5c"/><circle cx="45" cy="55" r="5" fill="#3d2c38"/><circle cx="75" cy="55" r="5" fill="#3d2c38"/>
    <circle cx="47" cy="53" r="1.6" fill="#fff"/><circle cx="77" cy="53" r="1.6" fill="#fff"/><circle cx="36" cy="66" r="5" fill="#ff9fc0" opacity=".6"/><circle cx="84" cy="66" r="5" fill="#ff9fc0" opacity=".6"/>
    <g transform="translate(83 22)"><circle r="9" fill="#ffd36b" stroke="#6a4b5c" stroke-width="2.5"/><path d="M0-15v5M0 10v5M-15 0h5M10 0h5" stroke="#ffb340" stroke-width="3" stroke-linecap="round"/></g></svg></div>
    <p class="bubble" role="status">${line}</p>`;
}
function scene() {
  const d = new Set(s.decor);
  return `<div class="shopfront ${[...d].map(x => 'has-' + x).join(' ')}">
    <div class="wall"><div class="shelf">${[0, 2, 4, 1, 3, 5].map(i => `<span class="mini-jar" style="--c:${colors[i]}"></span>`).join('')}</div>
      <div class="decor-sign">SQUISH!</div><div class="decor-lights"></div><div class="decor-jars">${'<span></span>'.repeat(9)}</div>
      <span class="decor-item decor-plant">🪴</span><span class="decor-item decor-lamp">🏮</span><span class="decor-item decor-bubbles">🫧</span></div>
    <div class="floor"><div class="decor-rug"></div></div>
    <div class="counter"></div></div>`;
}
export function counter(room, go) {
  if (!s.order) newOrder();
  const o = s.order, k = KINDS[o.r.kind];
  room.innerHTML = `<div class="store">${hud()}
    <div class="stage">${scene()}
      <div class="keeper">${sunny(s.served ? pick(SUNNY.order) : pick(SUNNY.hello))}</div>
      <div class="customer"><div class="face" aria-hidden="true">${o.face}</div>
        <div class="ticket" aria-label="${o.name} wants a ${names[o.r.pigment]} ${trait(o.r)} ${k.name}">
          <div class="ticket-art">${art(o.r, 'play')}</div>
          <div class="ticket-tags"><span>${k.icon}</span><span class="dot" style="background:${colors[o.r.pigment]}"></span><span class="trait">${trait(o.r)}</span></div>
          ${o.tip ? `<span class="tip">+${o.tip} tip</span>` : ''}</div>
        <small class="who">${o.name}</small></div></div>
    <div class="store-actions"><a class="go-make" href="#${k.bench}"><span>${k.icon}</span> Make it!</a>
      <button class="skip" aria-label="Next customer">🔄</button></div>
    <div class="benches" aria-label="Benches">${KINDS.map((x, i) => `<a href="#${x.bench}" class="${i < Math.min(3, level()) ? '' : 'locked'}" ${i < Math.min(3, level()) ? '' : 'aria-disabled="true"'}><span>${i < Math.min(3, level()) ? x.icon : '🔒'}</span>${x.name}${i < Math.min(3, level()) ? '' : `<small>Lv ${i + 1}</small>`}</a>`).join('')}
      <a href="#floor"><span>🧪</span>Slime hall</a><a href="#wall"><span>🖼️</span>Wall</a></div></div>`;
  wire(room, go);
  const face = room.querySelector('.customer'); if (!calm()) face.animate([{transform: 'translateX(60px)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 450, easing: 'cubic-bezier(.3,1.4,.5,1)'});
  sound('arrive');
  room.querySelector('.skip').onclick = () => { sound('tap'); newOrder(); counter(room, go); };
  room.querySelectorAll('.benches .locked').forEach(a => a.onclick = e => { e.preventDefault(); sound('oops'); bounce(a); room.querySelector('.bubble').textContent = 'Level up to open that bench!'; });
  room.querySelector('.go-make').addEventListener('click', () => { sound('pop'); buzz(); });
}
function wire(room, go) {
  room.querySelectorAll('.hud-btn[data-go]').forEach(b => b.onclick = () => { sound('tap'); go(b.dataset.go); });
  const snd = room.querySelector('.snd'); if (snd) snd.onclick = () => { s.sound = !s.sound; persist(); snd.textContent = s.sound ? '🔊' : '🔈'; snd.setAttribute('aria-pressed', s.sound); sound('tap'); };
}
// Called when a bench finishes something. Returns true when the shop takes over the screen.
export function deliver(room, made, go) {
  if (!s.order) return false;
  const o = s.order, stars = score(made), before = level();
  const pay = stars ? 5 + stars * 5 + o.tip : 2;
  s.coins += pay; s.stars += stars; s.served++;
  const sticker = made.kind * 6 + made.pigment, fresh_ = !s.stickers.includes(sticker);
  if (fresh_) s.stickers.push(sticker);
  s.order = null; persist();
  const up = level() > before, line = stars === 3 ? pick(SUNNY.perfect) : stars ? pick(SUNNY.good) : pick(SUNNY.oops);
  room.innerHTML = `<div class="store">${hud()}
    <div class="stage result">${scene()}<div class="keeper">${sunny(line)}</div>
      <div class="customer"><div class="face happy-${stars}" aria-hidden="true">${o.face}</div><div class="reaction" aria-hidden="true">${['🤔', '🙂', '😊', '😍'][stars]}</div></div>
      <div class="made">${art(made, 'play')}</div></div>
    <div class="stars" aria-label="${stars} of 3 stars">${[0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('')}</div>
    <p class="earned" role="status">+${pay} 🪙${fresh_ ? ' · new sticker! 📒' : ''}${up ? ' · LEVEL UP! ⭐' : ''}</p>
    <div class="store-actions"><button class="go-make next">Next customer ➜</button></div></div>`;
  wire(room, go);
  const starEls = room.querySelectorAll('.stars span.on');
  starEls.forEach((el, i) => setTimeout(() => { el.classList.add('pop'); sound('star', 1 + i * .26); buzz(10); }, 350 + i * 300));
  setTimeout(() => {
    if (stars) burst(room.querySelector('.made'), [colors[made.pigment], '#fff4b8', '#ffffff', colors[(made.pigment + 2) % 6]], stars / 2);
    if (stars === 3) sound('cheer'); else if (!stars) sound('oops');
    flyCoins(room.querySelector('.customer'), room.querySelector('.purse'), pay);
    bounce(room.querySelector('.made'));
  }, 350 + starEls.length * 300);
  if (up) setTimeout(() => { burst(null, ['#ffd36b', '#ff88b1', '#a58aeb', '#7cd5bc'], 2); sound('cheer', 1.25); room.querySelector('.bubble').textContent = pick(SUNNY.level); }, 1700);
  room.querySelector('.next').onclick = () => { sound('pop'); newOrder(); go('shop'); };
  return true;
}
export function book(room, go) {
  room.innerHTML = `<div class="store">${hud()}<h2 class="store-title">📒 Sticker book <small>${s.stickers.length} / 18</small></h2>
    <p class="hint">Make every colour of every kind!${(s.gold || []).length ? ' Gold ones come from real code cards.' : ''}</p>
    <div class="book">${KINDS.map((k, kind) => `<div class="book-row"><span class="row-icon">${k.icon}</span>${colors.map((c, p) => { const got = s.stickers.includes(kind * 6 + p); return `<span class="sticker ${got ? 'got' : ''}" title="${names[p]} ${k.name}">${got ? art({...fresh(kind), pigment: p, ...(kind === 2 ? {finish: p % 3} : {shape: p % 3})}, 'play') : '?'}</span>`; }).join('')}</div>`).join('')}${(s.gold || []).length ? `<div class="book-row gold-book"><span class="row-icon">🏅</span>${s.gold.map(g => `<span class="sticker got gold">${{'gold-bao': '🥟', 'gold-kitty': '🐱', 'gold-cloud': '☁️', 'gold-berry': '🍓', 'gold-glitter': '✨', 'gold-galaxy': '🌌'}[g] || '⭐'}</span>`).join('')}</div>` : ''}</div>
    <div class="store-actions"><a class="go-make" href="#shop">Back to the counter</a></div></div>`;
  wire(room, go);
}
export function decor(room, go) {
  room.innerHTML = `<div class="store">${hud()}<h2 class="store-title">🛋️ Decorate</h2>
    <div class="stage small">${scene()}</div>
    <div class="decor-grid">${DECOR.map(d => { const own = s.decor.includes(d.id); return `<button class="decor-card ${own ? 'own' : ''}" data-id="${d.id}" ${own ? 'disabled' : ''}><span class="big">${d.icon}</span><b>${d.name}</b><small>${own ? 'In your shop ✓' : '🪙 ' + d.price}</small></button>`; }).join('')}</div>
    <div class="store-actions"><a class="go-make" href="#shop">Back to the counter</a></div></div>`;
  wire(room, go);
  room.querySelectorAll('.decor-card:not(.own)').forEach(b => b.onclick = () => {
    const d = DECOR.find(x => x.id === b.dataset.id);
    if (s.coins < d.price) { sound('oops'); bounce(room.querySelector('.purse')); b.querySelector('small').textContent = `Need ${d.price - s.coins} more 🪙`; return; }
    s.coins -= d.price; s.decor.push(d.id); persist(); sound('buy'); burst(b, ['#ffd36b', '#ff88b1', '#ffffff'], .8); decor(room, go);
  });
}
// The bench screens get the customer's picture in the corner, so Coco never has to remember the order.
export function benchBadge(kind) {
  const o = s.order; if (!o) return '';
  const match = o.r.kind === kind;
  return `<div class="order-badge ${match ? '' : 'wrong'}" aria-label="${o.name}'s order">${o.face}<span>${art(o.r, 'play')}</span>${match ? '' : '<small>Wrong bench!</small>'}</div>`;
}
export const unlocked = kind => kind < Math.min(3, level());
export {s as state};
