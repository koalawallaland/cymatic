// Trade Corner for the SQUISH! Squishy Store (KT, 4 Dec 2026: "maybe a trading message board or service?").
// Kid-safe by design: no chat, no accounts, nothing uploaded. Coco's customers mark what they HAVE and WANT,
// see Coco's trade values (trade stars, not prices), and show a QR at a swap table or the trade-in counter.
// Scanning someone's QR opens their list next to yours and shows what could swap.
// Code cards that come with real items unlock gold stickers here (only hashes of the codes are in this repo).
// The catalogue is trade-catalog.json: edit it to match the real shop. QR: qrcode-generator (MIT).
import qrcode from '../vendor/qrcode.mjs';
import {sound, state as s, persist, burst} from './shop.js?v=2';

const GOLD = {'gold-bao': ['🥟', 'Gold bao'], 'gold-kitty': ['🐱', 'Gold kitty'], 'gold-cloud': ['☁️', 'Gold cloud'], 'gold-berry': ['🍓', 'Gold berry'], 'gold-glitter': ['✨', 'Gold glitter'], 'gold-galaxy': ['🌌', 'Gold galaxy']};
let catalog = null;
async function load() {
  if (!catalog) catalog = await (await fetch('trade-catalog.json?v=1')).json();
  s.haves ??= []; s.wants ??= []; s.gold ??= []; s.redeemed ??= [];
  return catalog;
}
const items = () => catalog.groups.flatMap(g => g.items.map(i => ({...i, group: g.name})));
const stars = tier => catalog.tiers[tier] ?? 1;
const pack = (h, w) => 'H.' + h.join('.') + '~W.' + w.join('.');
function unpack(str) {
  const out = {h: [], w: []}, known = new Set(items().map(i => i.id));
  for (const part of decodeURIComponent(str || '').split('~')) {
    const [k, ...ids] = part.split('.');
    if (k === 'H') out.h = ids.filter(id => known.has(id)); if (k === 'W') out.w = ids.filter(id => known.has(id));
  }
  return out;
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
function card(i, on, mode) {
  return `<button class="trade-item ${on ? 'on' : ''} t-${i.tier}" data-id="${i.id}" aria-pressed="${on}"><span class="big">${i.icon}</span><b>${esc(i.name)}</b><small>${'⭐'.repeat(Math.min(stars(i.tier), 4))}${stars(i.tier) > 4 ? '+' : ''}</small>${on ? `<i>${mode === 'wants' ? '❤️' : '🎒'}</i>` : ''}</button>`;
}
function tabs(active) {
  return `<div class="trade-tabs" role="tablist">${[['wants', '❤️ Wants'], ['haves', '🎒 Haves'], ['values', '⭐ Values'], ['swap', '📱 Swap card'], ['code', '🎟️ Code']].map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === active}">${l}</button>`).join('')}</div>`;
}
export async function trade(room, go, tab = 'wants', arg = '') {
  await load();
  let body = '';
  if (tab === 'wants' || tab === 'haves') {
    const list = s[tab];
    body = `<p class="hint">${tab === 'wants' ? 'Tap what you WANT.' : 'Tap what you HAVE to trade.'}</p>` + catalog.groups.map(g => `<h3 class="trade-group">${esc(g.name)}</h3><div class="trade-grid">${g.items.map(i => card(i, list.includes(i.id), tab)).join('')}</div>`).join('');
  } else if (tab === 'values') {
    body = `<p class="hint">Trade stars: swap things with the same stars. ⭐ = 1, ⭐⭐ = 2, ⭐⭐⭐⭐ = 4, chase = 8.</p><div class="values">${items().sort((a, b) => stars(b.tier) - stars(a.tier)).map(i => `<div class="value-row t-${i.tier}"><span>${i.icon}</span><b>${esc(i.name)}</b><em>${stars(i.tier)} ⭐</em></div>`).join('')}</div>`;
  } else if (tab === 'swap') {
    const url = location.origin + location.pathname + '#swap=' + pack(s.haves, s.wants);
    let qr = ''; try { const q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({cellSize: 6, margin: 2, scalable: true}); } catch {}
    body = (s.haves.length || s.wants.length)
      ? `<p class="hint">Show this at a swap table. A grown-up scans it with their camera.</p><div class="swap-card"><div class="qr">${qr}</div><div><h3>🎒 I have</h3><p>${s.haves.map(id => items().find(i => i.id === id)).filter(Boolean).map(i => i.icon + ' ' + esc(i.name)).join('<br>') || '—'}</p><h3>❤️ I want</h3><p>${s.wants.map(id => items().find(i => i.id === id)).filter(Boolean).map(i => i.icon + ' ' + esc(i.name)).join('<br>') || '—'}</p></div></div>`
      : `<p class="hint">Pick some Wants and Haves first!</p>`;
  } else if (tab === 'code') {
    body = `<p class="hint">Got a code card with a real squishy? Type it here!</p>
      <form class="code-form"><input name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="9" placeholder="ABCD-EFGH" value="${esc(arg)}" aria-label="Code from your card"><button class="go-make" type="submit">Unlock ✨</button></form>
      <p class="code-msg" role="status"></p>
      <div class="gold-row">${Object.entries(GOLD).map(([k, [ic, nm]]) => `<span class="gold ${s.gold.includes(k) ? 'got' : ''}" title="${nm}">${s.gold.includes(k) ? ic : '?'}</span>`).join('')}</div>`;
  }
  room.innerHTML = `<div class="store trade"><h2 class="store-title">🔁 Trade Corner</h2>${tabs(tab)}<div class="trade-body">${body}</div>
    <div class="store-actions"><a class="go-make" href="#shop">Back to the counter</a></div></div>`;
  room.querySelectorAll('.trade-tabs button').forEach(b => b.onclick = () => { sound('tap'); trade(room, go, b.dataset.tab); });
  room.querySelectorAll('.trade-item').forEach(b => b.onclick = () => {
    const list = s[tab], id = b.dataset.id, at = list.indexOf(id);
    if (at >= 0) list.splice(at, 1); else list.push(id);
    persist(); sound(at >= 0 ? 'tap' : 'pop', at >= 0 ? .8 : 1.2); trade(room, go, tab);
  });
  const form = room.querySelector('.code-form');
  if (form) {
    form.onsubmit = async e => { e.preventDefault(); await redeem(room, form.code.value); };
    if (arg) redeem(room, arg);
  }
}
async function redeem(room, raw) {
  const msg = room.querySelector('.code-msg'), code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^(.{4})(.{4}).*$/, '$1-$2');
  if (code.length !== 9) { msg.textContent = 'Codes look like ABCD-EFGH.'; sound('oops'); return; }
  let list; try { list = await (await fetch('codes.json?v=1')).json(); } catch { msg.textContent = 'Could not check codes right now.'; return; }
  const hex = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(list.salt + ':' + code)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const reward = list.codes[hex];
  if (!reward) { msg.textContent = 'Hmm, that code isn’t right. Check the letters?'; sound('oops'); return; }
  if (s.redeemed.includes(hex)) { msg.textContent = 'You already unlocked this one! 💛'; return; }
  s.redeemed.push(hex); if (!s.gold.includes(reward)) s.gold.push(reward); s.coins += 50; persist();
  const [ic, nm] = GOLD[reward] || ['⭐', 'Gold sticker'];
  msg.innerHTML = `Unlocked <b>${ic} ${nm}</b> + 50 🪙!`;
  room.querySelectorAll('.gold').forEach(g => { if (g.title === nm) { g.classList.add('got'); g.textContent = ic; } });
  sound('cheer'); burst(msg, ['#ffd36b', '#fff4b8', '#ffffff', '#ffb340'], 1.4);
  history.replaceState(null, '', '#trade');
}
// Someone scanned a friend's swap card: show their list next to yours and what could swap.
export async function swapView(room, go, packed) {
  await load();
  const them = unpack(packed), byId = id => items().find(i => i.id === id);
  const canGive = them.w.filter(id => s.haves.includes(id)), canGet = them.h.filter(id => s.wants.includes(id));
  const row = ids => ids.map(byId).filter(Boolean).map(i => `<span class="chip t-${i.tier}">${i.icon} ${esc(i.name)} <em>${stars(i.tier)}⭐</em></span>`).join('') || '<span class="chip">—</span>';
  room.innerHTML = `<div class="store trade"><h2 class="store-title">🔁 Swap check</h2>
    <div class="swap-match ${canGive.length && canGet.length ? 'yes' : ''}">${canGive.length && canGet.length ? '🎉 You can swap!' : canGive.length || canGet.length ? '🙂 Maybe a swap!' : '🤔 No match yet'}</div>
    <h3 class="trade-group">They have, you want</h3><div class="chips">${row(canGet)}</div>
    <h3 class="trade-group">You have, they want</h3><div class="chips">${row(canGive)}</div>
    <h3 class="trade-group">Everything they have</h3><div class="chips">${row(them.h)}</div>
    <p class="hint">Swap things with the same trade stars, with a grown-up there. Or bring extras to the trade-in counter for store credit.</p>
    <div class="store-actions"><a class="go-make" href="#trade">My Trade Corner</a></div></div>`;
  sound(canGive.length && canGet.length ? 'cheer' : 'arrive');
}
