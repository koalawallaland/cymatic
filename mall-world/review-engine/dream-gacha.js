// dream-gacha.js — capsule machines. In the limbo version of the world the parts you need are inside them,
// and they do not give you what you want first. The machine tallies what it has cost you.
import * as T from 'three';

// Wording is placeholder for Astra to rewrite.
export const GACHA_COPY = {
  junk: [
    ['receipt', 'A RECEIPT', 'Trash. Somebody else\'s groceries, itemised.'],
    ['meat', 'SUPERMARKET MEAT TRAY', 'On sale. This is not what I wanted…'],
    ['battery', 'A DEAD AA BATTERY', 'Of course.'],
    ['key', 'SOMEBODY\'S HOUSE KEY', 'No tag. No door.'],
    ['capsule', 'A SMALLER CAPSULE', 'There is another one inside it. And inside that.'],
  ],
  part: {
    inverter: ['THE INVERTER', 'It is warm, as if someone had just put it down.'],
    cable: ['THE CABLE', 'Short and heavy. The shorter the better.'],
    fuse: ['THE FUSE', 'So that it fails before you do.'],
  },
  again: 'ONE MORE!',
  // Charms. Every pull lands on one. The odds printed on the card are the real odds in TIERS below.   [ph] wording for Astra
  charms: [
    ['pearl', 'A BOBA PEARL CHARM', 'Still chewy. Somehow.', 'uncommon'],
    ['pin', 'A PIXEL KOALA PIN', 'It blinks when you are not looking at it.', 'uncommon'],
    ['cap', 'A MATCHA BOTTLE CAP', 'White strawberry. The good one.', 'uncommon'],
    ['fork', 'A TUNING FORK', 'Stamped 110. It is already ringing.', 'rare'],
    ['shell', 'A PEARL SPIRAL SHELL', 'Like the ones in your hair. Not yours.', 'rare'],
    ['fluff', 'A SAMOYED FLUFF KEYCHAIN', 'It is warm. It smells like home.', 'rare'],
    ['coil', 'A 7.83 COIL', 'Copper, wound by hand. It hums at the planet.', 'epic'],
    ['halo', 'A HALO, SLIGHTLY BENT', 'Somebody returned it.', 'epic'],
    ['tooth', 'THE TOOTH KEY', 'The keys were made of sound and teeth.', 'mythic'],
  ],
  resonant: 'RESONANT',
};

// Real odds. A pull that is not a part rolls once against these, rarest first; whatever is left is common.
export const TIERS = { mythic: { oneIn: 10000, colour: '#ff4d6d' }, epic: { oneIn: 400, colour: '#c77dff' }, rare: { oneIn: 40, colour: '#4cc9f0' }, uncommon: { oneIn: 6, colour: '#80ed99' }, common: { oneIn: 0, colour: '#d8d8e0' } };
export const RESONANT_ONE_IN = 50;

const ICON = {
  pearl: '<circle cx="50" cy="54" r="24" fill="#3a2418"/><circle cx="42" cy="46" r="6" fill="#7a5540"/><path d="M50 30V14" stroke="#c9b26a" stroke-width="3"/><circle cx="50" cy="12" r="5" fill="none" stroke="#c9b26a" stroke-width="3"/>',
  pin: '<rect x="22" y="26" width="56" height="50" rx="6" fill="#cfd3e6"/><rect x="14" y="20" width="18" height="18" fill="#cfd3e6"/><rect x="68" y="20" width="18" height="18" fill="#cfd3e6"/><rect x="34" y="42" width="8" height="8" fill="#2b2440"/><rect x="58" y="42" width="8" height="8" fill="#2b2440"/><rect x="44" y="52" width="12" height="10" fill="#2b2440"/>',
  cap: '<ellipse cx="50" cy="56" rx="32" ry="12" fill="#e58aa9"/><ellipse cx="50" cy="48" rx="32" ry="12" fill="#f7c4d6"/><path d="M36 46q14-10 28 0" stroke="#fff" stroke-width="3" fill="none"/><circle cx="50" cy="48" r="5" fill="#cfe6b8"/>',
  fork: '<path d="M40 14v34a10 10 0 0 0 20 0V14" fill="none" stroke="#c7ccd6" stroke-width="7" stroke-linecap="round"/><path d="M50 58v28" stroke="#c7ccd6" stroke-width="7" stroke-linecap="round"/><g stroke="#4cc9f0" stroke-width="2" fill="none"><path d="M26 22q-6 8 0 16M74 22q6 8 0 16"/></g>',
  shell: '<path d="M50 50m-30 0a30 30 0 1 1 60 0a24 24 0 1 1-48 0a17 17 0 1 1 34 0a10 10 0 1 1-20 0" fill="none" stroke="#f3e9ff" stroke-width="7" stroke-linecap="round"/><path d="M50 50m-30 0a30 30 0 1 1 60 0" fill="none" stroke="#b9e6ff" stroke-width="3"/>',
  fluff: '<circle cx="50" cy="58" r="26" fill="#fbfaf6"/><circle cx="34" cy="48" r="12" fill="#fbfaf6"/><circle cx="66" cy="48" r="12" fill="#fbfaf6"/><circle cx="42" cy="58" r="3" fill="#1d1a1c"/><circle cx="58" cy="58" r="3" fill="#1d1a1c"/><ellipse cx="50" cy="66" rx="4" ry="3" fill="#1d1a1c"/><path d="M50 30V16" stroke="#c9b26a" stroke-width="3"/>',
  coil: '<g fill="none" stroke="#d98a4a" stroke-width="5"><ellipse cx="50" cy="30" rx="24" ry="8"/><ellipse cx="50" cy="42" rx="24" ry="8"/><ellipse cx="50" cy="54" rx="24" ry="8"/><ellipse cx="50" cy="66" rx="24" ry="8"/></g><path d="M26 30V18M74 66v14" stroke="#d98a4a" stroke-width="5"/>',
  halo: '<ellipse cx="50" cy="46" rx="34" ry="12" fill="none" stroke="#ffe9a8" stroke-width="8" transform="rotate(-9 50 46)"/><ellipse cx="50" cy="46" rx="34" ry="12" fill="none" stroke="#fff" stroke-width="2" transform="rotate(-9 50 46)"/><path d="M30 74l6-8M50 78v-10M70 74l-6-8" stroke="#ffe9a8" stroke-width="3"/>',
  tooth: '<path d="M30 22q20-12 40 0q8 14 2 30l-8 30q-4 6-8-2l-6-18l-6 18q-4 8-8 2l-8-30q-6-16 2-30z" fill="#fbf7ee" stroke="#c9c2b2" stroke-width="2"/><g stroke="#9fb7c9" stroke-width="2" fill="none"><path d="M40 34h20M44 34v12h12V34M50 46v10"/><circle cx="50" cy="60" r="3"/></g>',
  receipt: '<path d="M30 14l44-6 6 30-8 34-40 6-6-28z" fill="#f7f6f1" stroke="#b9b7ae"/><g stroke="#8d8b84" stroke-width="2"><path d="M38 26l30-4M38 34l32-4M37 42l30-3M36 50l28-3M36 58l24-3"/></g>',
  meat: '<rect x="14" y="24" width="72" height="52" rx="8" fill="#d9dbe0" stroke="#aeb1b8"/><path d="M26 40q10-10 22-4t14 2q10 8 6 18t-20 8-22-4-0-20z" fill="#c9363f"/><path d="M34 48q10-6 22 2M40 58q10 2 20-4" stroke="#f1a7a7" stroke-width="3" fill="none"/><circle cx="30" cy="34" r="10" fill="#e02b2b"/><text x="30" y="37" font-size="7" font-weight="700" text-anchor="middle" fill="#fff">SALE</text>',
  battery: '<rect x="20" y="36" width="56" height="28" rx="4" fill="#2c2f36"/><rect x="20" y="36" width="20" height="28" rx="4" fill="#c58b2a"/><rect x="76" y="44" width="6" height="12" fill="#9aa0a8"/><path d="M52 44l-6 8h8l-6 8" stroke="#ff6b5c" stroke-width="2.5" fill="none"/>',
  key: '<circle cx="30" cy="50" r="14" fill="none" stroke="#c9b26a" stroke-width="7"/><path d="M44 50h40M70 50v10M80 50v8" stroke="#c9b26a" stroke-width="7" fill="none"/>',
  capsule: '<circle cx="50" cy="50" r="30" fill="#f08fc0"/><path d="M20 50a30 30 0 0 1 60 0z" fill="#fdf3f8" opacity=".85"/><path d="M20 50h60" stroke="#8a3d66" stroke-width="2"/><circle cx="50" cy="56" r="12" fill="#7fc7ff"/><path d="M38 56h24" stroke="#2c5b86" stroke-width="1.5"/>',
  inverter: '<rect x="12" y="30" width="76" height="42" rx="5" fill="#f0c419" stroke="#1b1b1b" stroke-width="3"/><g stroke="#1b1b1b" stroke-width="3"><path d="M22 38v26M30 38v26M38 38v26M46 38v26"/></g><rect x="58" y="40" width="20" height="22" rx="3" fill="#1b1b1b"/><path d="M64 46v6M72 46v6" stroke="#f0c419" stroke-width="2.5"/>',
  cable: '<path d="M18 62c0-30 30-30 30-10s30 20 30-10" fill="none" stroke="#c9363f" stroke-width="9" stroke-linecap="round"/><path d="M22 70c0-30 30-30 30-10s30 20 30-10" fill="none" stroke="#1b1b1b" stroke-width="9" stroke-linecap="round"/><rect x="74" y="18" width="14" height="14" rx="2" fill="#c9b26a"/>',
  fuse: '<rect x="26" y="40" width="48" height="20" rx="3" fill="#dff1ff" stroke="#8fb3cc" opacity=".9"/><rect x="14" y="38" width="16" height="24" rx="3" fill="#b9bec6"/><rect x="70" y="38" width="16" height="24" rx="3" fill="#b9bec6"/><path d="M30 50h40" stroke="#6b7078" stroke-width="2"/>',
};

export function mountGacha({ scene, world, pulls = 0, spent = 0 }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .6, ...extra });
  const capGeo = new T.SphereGeometry(.05, 10, 8), capM = ['#7ed36b', '#f08fc0', '#7fc7ff', '#f7d95c', '#c99cf0'].map(c => mat(c, { roughness: .35 }));
  const glass = new T.MeshStandardMaterial({ color: '#dfeaf2', transparent: true, opacity: .28, roughness: .1, depthWrite: false });
  const bodies = ['#c23a4a', '#2f56b8', '#6b3f8f', '#d06a2a', '#c23a4a', '#3a3f8f'].map(c => mat(c, { roughness: .45 }));
  const dark = mat('#1d1b22'), metal = mat('#b9bec6', { metalness: .7, roughness: .3 });

  function poster(live) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 256, 160); grad.addColorStop(0, live ? '#fff3a8' : '#ffd3ea'); grad.addColorStop(1, live ? '#d8ff3e' : '#c9b6ff'); g.fillStyle = grad; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#ffffff55'; for (let y = 4; y < 160; y += 8) for (let x = 4 + (y % 16 ? 4 : 0); x < 256; x += 8) g.fillRect(x, y, 2, 2);          // halftone
    for (const [dx, col] of [[-3, '#ff2d6f'], [3, '#2d7bff'], [0, '#3dff7a']]) { g.strokeStyle = col; g.lineWidth = 3; for (const r of [18, 32]) { g.beginPath(); g.arc(200 + dx, 52, r, 0, 7); g.stroke(); } }
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(200, 52); g.lineTo(182, 130); g.moveTo(200, 52); g.lineTo(218, 130); g.moveTo(188, 104); g.lineTo(212, 104); g.stroke();
    g.fillStyle = '#e0245e'; g.font = '700 30px system-ui,sans-serif'; g.fillText('電波', 14, 44); g.fillStyle = '#3b2a6b'; g.font = '800 26px system-ui,sans-serif'; g.fillText('CAPSULE', 14, 78);
    g.fillStyle = '#1b2be0'; g.fillRect(12, 96, 132, 26); g.fillStyle = '#fff'; g.font = '700 16px ui-monospace,monospace'; g.fillText('NO BLANKS!', 20, 115);
    g.fillStyle = '#e0245e'; g.beginPath(); g.arc(40, 140, 15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 15px system-ui'; g.fillText('1', 25, 146); g.beginPath(); g.ellipse(47, 136, 4.5, 4, 0, 0, 7); g.rect(43, 137, 3, 9); g.rect(48, 137, 3, 9); g.fill();   // one tooth a turn
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  const posterOff = new T.MeshStandardMaterial({ map: poster(false), roughness: .7 });
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const machines = [];
  // A bank of six machines, two high. Only the lower middle one is wired to anything.
  function add(x, z, name) {
    const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
    world.box(x, .8, z - .12, 1.7, 1.6, .5, dark, true);
    const liveM = new T.MeshStandardMaterial({ map: poster(true), roughness: .6, emissive: '#d8ff3e', emissiveIntensity: 0 });
    let knob = null;
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      const u = new T.Group(); u.position.set((col - 1) * .55, row * .78, .14); g.add(u); const live = row === 0 && col === 1;
      const put = (geo, m, px, py, pz) => { const o = new T.Mesh(geo, m); o.position.set(px, py, pz); u.add(o); return o; };
      put(new T.BoxGeometry(.5, .3, .42), bodies[row * 3 + col], 0, .15, 0);                       // base with the handle and chute
      put(new T.BoxGeometry(.46, .42, .4), glass, 0, .52, 0);                                       // globe
      put(new T.BoxGeometry(.5, .04, .42), bodies[row * 3 + col], 0, .75, 0);
      put(new T.PlaneGeometry(.44, .2), live ? liveM : posterOff, 0, .6, .206);
      const k = put(new T.CylinderGeometry(.06, .06, .04, 14), metal, -.1, .17, .22); k.rotation.x = Math.PI / 2; put(new T.BoxGeometry(.1, .025, .03), metal, -.1, .17, .245).userData.bar = true;
      put(new T.BoxGeometry(.14, .1, .03), dark, .12, .1, .212);
      for (let i = 0; i < 7; i++) put(capGeo, capM[Math.floor(rnd() * capM.length)], (rnd() - .5) * .34, .36 + rnd() * .12, (rnd() - .5) * .26);
      if (live) knob = u.children.find(o => o.userData.bar);
    }
    const glow = new T.PointLight('#d8ff3e', 0, 4); glow.position.set(0, .7, 1); g.add(glow);
    const m = { x, z, name, n: 0, lit: false, knob, turn: 0, setLit(on) { if (on === m.lit) return; m.lit = on; liveM.emissiveIntensity = on ? .55 : 0; glow.intensity = on ? 2.2 : 0; } };
    machines.push(m); return m;
  }

  // ---- The pull, on screen ----
  const css = document.createElement('style');
  css.textContent = `#gacha{position:fixed;inset:0;z-index:20;pointer-events:none;display:grid;place-items:center;overflow:hidden;background:#0b0814d9;transition:background .3s}#gacha.still{background:#0b081499}
  #gacha[hidden]{display:none}
  #gacha .cap{width:min(78vw,62vh);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 32% 28%,#ffffffcc 0 6%,transparent 22%),linear-gradient(90deg,transparent 49.2%,#0003 49.6% 50.4%,transparent 50.8%),radial-gradient(circle at 40% 35%,var(--c1),var(--c2) 78%);box-shadow:inset -18px -24px 60px #0005;animation:gacha-in .55s cubic-bezier(.2,1.4,.4,1) both}
  #gacha.open .cap{animation:gacha-pop .45s ease-out both}
  #gacha .flash{position:absolute;inset:0;background:#fff;opacity:0}#gacha.open .flash{animation:gacha-flash .7s ease-out both}
  #gacha .card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(84vw,340px);text-align:center;opacity:0}
  #gacha.open .card{opacity:1;transition:opacity .3s .25s}
  #gacha svg{width:min(52vw,190px);filter:drop-shadow(0 10px 18px #0008)}
  #gacha .name{display:inline-block;margin-top:6px;background:#1b2be0;color:#fff;font:600 14px/1.5 ui-monospace,Menlo,monospace;letter-spacing:.1em;padding:3px 10px;text-shadow:1px 0 #ff2d6f,-1px 0 #36e0ff}
  #gacha .line{margin:8px 0 0;font:15px/1.45 Georgia,serif;color:#fff6ee;text-shadow:0 1px 6px #000d}
  #gacha .again{display:inline-block;margin-top:10px;font:800 15px system-ui;color:#fff34d;text-shadow:0 2px 0 #7a5a00,0 0 10px #000a;letter-spacing:.06em}
  #gacha .count{position:absolute;left:14px;top:max(230px,34vh);font:800 20px/1.25 "Comic Sans MS","Marker Felt",system-ui;color:#fff;text-shadow:0 2px 5px #000c;text-align:left}
  #gacha .count s{color:#ff8f8f}
  #gacha.still .cap,#gacha.still .flash{animation:none;display:none}#gacha.still .card{opacity:1;transition:none}
  #gacha .wheel{position:absolute;left:50%;top:50%;width:min(82vw,60vh);aspect-ratio:1;transform:translate(-50%,-50%);opacity:0;pointer-events:none}
  #gacha.spin .wheel{opacity:1}#gacha.spin .cap,#gacha.spin .card{display:none}#gacha.open .wheel{opacity:0;transition:opacity .25s}
  #gacha .ring{position:absolute;inset:0;border-radius:50%;border:2px solid #9fe3ffcc;box-shadow:0 0 24px #9fe3ff66,inset 0 0 24px #9fe3ff33;transition:transform 2.1s cubic-bezier(.12,.72,.18,1)}
  #gacha .ring i{position:absolute;left:50%;top:50%;width:15%;aspect-ratio:1;margin:-7.5%;border-radius:50%;background:#12101cdd;border:2px solid var(--t,#d8d8e0);display:grid;place-items:center}
  #gacha .ring i svg{width:70%;filter:none}
  #gacha .geo{position:absolute;inset:0;width:100%;height:100%;filter:none;opacity:0;transform:scale(.6) rotate(-40deg)}#gacha.lock .geo{opacity:1;transform:none;transition:all .35s cubic-bezier(.2,1.5,.4,1)}
  #gacha .tick{position:absolute;left:50%;top:-3%;width:0;height:0;margin-left:-9px;border:9px solid transparent;border-top:16px solid #fff;filter:drop-shadow(0 0 6px #fff)}
  #gacha .wname{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;font:800 22px/1.2 system-ui;letter-spacing:.06em;color:#fff;text-shadow:0 0 12px var(--t,#fff),0 2px 0 #000a;opacity:0}#gacha.lock .wname{opacity:1}
  #gacha .rar{display:inline-block;margin-top:6px;padding:2px 10px;border-radius:99px;font:700 11px ui-monospace,Menlo,monospace;letter-spacing:.12em;color:#12101c;background:var(--t,#d8d8e0)}
  #gacha .card .rar{margin-top:8px}#gacha .card .res[hidden]{display:none}#gacha .card .res{color:#fff;background:#1b2be0;text-shadow:1px 0 #ff2d6f,-1px 0 #36e0ff;margin-left:4px}
  #dex{width:min(94vw,420px);color:#3b2f4a;background:#fdf3fa;border:2px solid #b79be0;border-radius:14px;padding:14px;font:12px/1.4 ui-monospace,Menlo,monospace}#dex::backdrop{background:#0b0c08cc}
  #dex h2{font:700 14px ui-monospace,Menlo,monospace;letter-spacing:.1em;margin:0 0 8px}#dex ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px}
  #dex li{border:2px solid var(--t);border-radius:10px;padding:6px;text-align:center;background:#fff}#dex li.no{opacity:.35;filter:grayscale(1)}#dex li svg{width:44px;height:44px}#dex li b{display:block;font-size:9px;letter-spacing:.04em}#dex li small{color:#8a7a98}
  #dex button{font:inherit;margin-top:10px;padding:8px 12px;border-radius:9px;border:0;background:#b79be0;color:#fff}
  @keyframes gacha-in{from{transform:scale(.06) translateY(40vh) rotate(-140deg)}to{transform:none}}
  @keyframes gacha-pop{to{transform:scale(1.5);opacity:0}}@keyframes gacha-flash{0%{opacity:.9}100%{opacity:0}}`;
  document.head.append(css);
  const el = document.createElement('div'); el.id = 'gacha'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="wheel" aria-hidden="true"><div class="ring"></div><svg class="geo" viewBox="0 0 100 100"><g fill="none" stroke="#9fe3ff" stroke-width=".6"><circle cx="50" cy="50" r="36"/><rect x="24.5" y="24.5" width="51" height="51"/><rect x="24.5" y="24.5" width="51" height="51" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="22"/></g></svg><div class="tick"></div><div class="wname"></div></div><div class="cap"></div><div class="flash"></div><div class="card"><svg viewBox="0 0 100 100" aria-hidden="true"></svg><br><span class="name"></span><br><span class="rar"></span><span class="rar res" hidden></span><p class="line"></p><span class="again"></span></div><div class="count"></div>';
  document.body.append(el);
  const q = s => el.querySelector(s); let busy = false, timers = [], bag = [], last = null;
  const colours = [['#a5e88f', '#3f8f3a'], ['#ffc2de', '#c2457f'], ['#b3dcff', '#2f6fb8'], ['#e6ccff', '#7a4bb8']];

  // ---- The collection ----
  const ALL = [...GACHA_COPY.junk.map(j => [...j, 'common']), ...GACHA_COPY.charms];
  let dex = {}; try { dex = JSON.parse(localStorage.getItem('mw-dex') ?? '{}'); } catch {}
  if (new URLSearchParams(location.search).has('morning')) dex = {};
  const saveDex = () => { try { localStorage.setItem('mw-dex', JSON.stringify(dex)); } catch {} };
  const odds = (tier, res) => { const n = (TIERS[tier].oneIn || 1) * (res ? RESONANT_ONE_IN : 1); return n > 1 ? '1 in ' + n.toLocaleString('en-US') : ''; };
  const tag = (tier, res) => tier.toUpperCase() + (odds(tier, res) ? ' · ' + odds(tier, res) : '');
  const dlg = document.createElement('dialog'); dlg.id = 'dex'; document.body.append(dlg);
  const showDex = () => { const have = ALL.filter(c => dex[c[0]]).length;
    dlg.innerHTML = `<h2>CAPSULE DEX · ${have}/${ALL.length}</h2><ul>${ALL.map(([icon, name, , tier]) => { const d = dex[icon]; return `<li class="${d ? '' : 'no'}" style="--t:${TIERS[tier].colour}"><svg viewBox="0 0 100 100" aria-hidden="true">${d ? ICON[icon] : '<text x="50" y="66" font-size="50" text-anchor="middle" fill="#b79be0">?</text>'}</svg><b>${d ? name : '???'}</b><small>${tag(tier)}${d ? ' · ×' + d.n + (d.res ? ' · ♪' + d.res : '') : ''}</small></li>`; }).join('')}</ul><button type="button">Close</button>`;
    dlg.querySelector('button').onclick = () => dlg.close(); dlg.showModal(); };
  const dexBtn = document.createElement('button'); dexBtn.id = 'dex-btn'; dexBtn.type = 'button'; dexBtn.onclick = showDex;
  const dexLabel = () => { dexBtn.textContent = `Dex ${ALL.filter(c => dex[c[0]]).length}/${ALL.length}`; }; dexLabel();
  document.getElementById('characters')?.after(dexBtn);

  function roll() {                                                         // rarest first; real odds
    for (const tier of ['mythic', 'epic', 'rare', 'uncommon']) if (Math.random() < 1 / TIERS[tier].oneIn) { const pool = GACHA_COPY.charms.filter(c => c[3] === tier); return pool[Math.floor(Math.random() * pool.length)]; }
    if (!bag.length) bag = GACHA_COPY.junk.map((_, i) => i).sort(() => Math.random() - .5);
    return [...GACHA_COPY.junk[bag.pop()], 'common'];
  }
  // wantPart: this machine still holds a part you need. Parts are never on the first try, half the time on the second, always by the third.
  function pull(m, quiet, wantPart = true, forced = null, cost = 0) {
    if (busy) return null; m.n++; pulls++; spent += cost; m.turn = 1;
    const win = wantPart && (m.n >= 3 || (m.n === 2 && Math.random() < .5));
    let icon, name, line, tier, res = false;
    if (win) { [icon, name, line] = [m.name, ...GACHA_COPY.part[m.name]]; tier = 'part'; m.n = 0; }
    else { [icon, name, line, tier] = forced ?? roll(); res = Math.random() < 1 / RESONANT_ONE_IN; const d = dex[icon] ??= { n: 0, res: 0 }; d.n++; if (res) d.res++; saveDex(); dexLabel();
      dispatchEvent(new CustomEvent('mallworld:charm', { detail: { icon, tier, resonant: res } })); }
    const colour = win ? '#d8ff3e' : TIERS[tier].colour, label = win ? 'THE PART · by pull 3, always' : tag(tier, res);
    const [c1, c2] = win ? ['#f1ff9c', '#a9cf1f'] : colours[Math.floor(Math.random() * colours.length)];
    timers.forEach(clearTimeout); timers = []; busy = true; last = { win, name, line, tier, resonant: res, icon };
    el.style.setProperty('--c1', c1); el.style.setProperty('--c2', c2); el.style.setProperty('--t', colour); el.hidden = false;
    q('.card svg').innerHTML = ICON[icon]; q('.name').textContent = name; q('.line').textContent = line; q('.again').textContent = win ? '' : GACHA_COPY.again;
    q('.card .rar').textContent = label; q('.card .res').textContent = GACHA_COPY.resonant; q('.card .res').hidden = !res;
    q('.count').innerHTML = `PULLS ${pulls}${spent ? `<br><s>−${spent} ${spent === 1 ? 'tooth' : 'teeth'}</s>` : ''}`;
    if (quiet) { el.className = 'still'; timers.push(setTimeout(() => { el.hidden = true; el.className = ''; }, win ? 4200 : 3000)); busy = false; return { win, name, line, tier, resonant: res, openMs: 0, lockMs: 0 }; }
    // The wheel: sixteen charms on a ring, the result at a random slot, spun so that slot stops under the tick.
    const ring = q('.ring'), slots = 16, at = Math.floor(Math.random() * slots), filler = ALL.filter(c => c[0] !== icon);
    ring.style.transition = 'none'; ring.style.transform = 'rotate(0deg)';
    ring.innerHTML = Array.from({ length: slots }, (_, i) => { const c = i === at ? [icon, , , win ? 'common' : tier] : filler[(i * 5 + pulls) % filler.length], a = i / slots * 360;
      return `<i style="--t:${i === at ? colour : TIERS[c[3]].colour};transform:rotate(${a}deg) translateY(-330%) rotate(${-a}deg)"><svg viewBox="0 0 100 100">${ICON[c[0]]}</svg></i>`; }).join('');
    q('.wname').innerHTML = `${name}<br><span class="rar">${label}</span>`; el.className = 'spin'; void ring.offsetWidth;
    ring.style.transition = ''; ring.style.transform = `rotate(${-(at / slots * 360) - 360 * 4}deg)`;
    const lockMs = 2150, openMs = lockMs + (tier === 'mythic' || tier === 'epic' ? 1900 : 1200);
    timers.push(setTimeout(() => el.classList.add('lock'), lockMs), setTimeout(() => { el.className = ''; void el.offsetWidth; }, openMs - 20),
      setTimeout(() => { el.classList.add('open'); busy = false; }, openMs + 700), setTimeout(() => { el.hidden = true; el.className = ''; }, openMs + 700 + (win ? 4200 : 3200)));
    return { win, name, line, tier, resonant: res, openMs: openMs + 700, lockMs };
  }
  return {
    add, pull, machines, showDex, get dex() { return dex; }, get pulls() { return pulls; }, get spent() { return spent; }, get busy() { return busy; }, get last() { return last; },
    update(dt, quiet) { for (const m of machines) if (m.knob && m.turn > 0) { m.turn = Math.max(0, m.turn - dt * 1.6); m.knob.rotation.z = quiet ? 0 : (1 - m.turn) * Math.PI * 2; } },
  };
}
