// dream-found-teeth.js: the currency is found teeth (KT, 18 Dec 2026), and it is about a healthcare system that
// forsakes its people. Every tooth in the mall was lost because care wasn't covered, and its tag says how.
//   Two places take them, facing each other in the Atrium.
//   1. W4TCHERS BENEFITS, the claims window: one tooth files a claim, every claim is denied, and it keeps the tooth.
//   2. The Tooth Jar, a table neighbors run: three teeth get someone seen. Three visits and the clinic's light comes on.
// There are twelve teeth, the window closes after three claims, and the clinic needs nine, so nobody can be locked out.
//   3. Night Repair sells upgrades, and the capsule machines take a tooth a turn (KT, 18 Dec). More teeth keep turning up,
//      and every W4TCHERS camera that goes blind gives back two it was holding, so spending never locks anyone out.
// The patients and the insurer are invented. The REAL card is sourced. [ph] marks Claude's placeholder words for Astra.
// Separate from the Tooth Key (dream-dentition.js): keys carry a signature, these carry a bill.
import * as T from 'three';
export const STORE = 'mw-found-teeth', PER_VISIT = 3, VISITS = 3, CLAIMS = 3, PER_CAMERA = 2, CAMERAS = 7, LOOSE_MAX = 3, LOOSE_EVERY = 150;
export const TEETH = [   // place, spot, tag [ph]
  ['atrium', -6.5, 5, 'Molar. Pulled at home with the door locked. The quote for the crown was two months’ rent.'],
  ['atrium', 6.4, -9.5, 'Baby tooth. She asked if the tooth fairy takes insurance.'],
  ['atrium', -12.6, 13, 'Canine. They covered the jaw. They said the tooth was a separate organization.'],
  ['toilets', 18.6, 4, 'Premolar. He waited for open enrollment. The infection didn’t.'],
  ['toilets', 25.2, 12.6, 'Wisdom tooth. Approved, then un-approved, while she was in the chair.'],
  ['toilets', 37.8, -3, 'Molar. The only dentist in network had retired. The list still says accepting new patients.'],
  ['hotel', -21.5, -3.4, 'Incisor. Night clerk. Smiled with her mouth closed for six years.'],
  ['hotel', -32.5, 2.6, 'Crown, no tooth. Repossessed, he says, and laughs, and then stops.'],
  ['hotel', -38.4, 12.4, 'Molar. Coded as cosmetic. She couldn’t chew on that side.'],
  ['tokyo', -8, -32.5, 'Premolar. Medically necessary, said the dentist. Not medically necessary, said a form.'],
  ['tokyo', 8.5, -49, 'Canine. Worked two jobs. Neither was enough hours to count.'],
  ['tokyo', -18.5, -51, 'Last one. He kept it in his pocket so someone would ask.'],
];
export const DENIALS = [   // [ph]
  ['CLAIM DENIED · 0-1', 'Teeth are not part of the body for the purposes of this plan.'],
  ['CLAIM DENIED · 0-2', 'You did not get permission before it hurt. Prior authorization takes 30 business days.'],
  ['POLICY CLOSED', 'Your coverage has ended because you tried to use it. Your deductible was all of them.'],
];
export const SEEN = [   // [ph]
  'The night clerk gets the chair first. She tries out the whole smile, once, at the ceiling.',
  'The little girl is next. Nobody at this table asks her for a card.',
  'He takes the last tooth out of his pocket and puts it in the jar himself. The light over the table comes on.',
];
export const UPGRADES = [   // id, cost, name, what it does [ph]. `reaper` ones need the Reaper on the team.
  { id: 'sense', cost: 2, name: 'Sore tooth', does: 'It aches toward the nearest lost tooth. The counter shows which way and how far.' },
  { id: 'cell', cost: 2, name: 'Bigger deck cell', does: 'The deck’s battery drains three times slower.' },
  { id: 'shoes', cost: 3, name: 'Night-shift shoes', does: 'You walk and run a quarter faster.' },
  { id: 'wings', cost: 3, name: 'Longer wings', does: 'The Reaper can be sent almost twice as far, and is ready again at once.', reaper: true },
  { id: 'twin', cost: 5, name: 'Second look', does: 'One send blinds two W4TCHERS cameras if they’re close together.', reaper: true },
];
export const LOOSE = ['No tag on this one. They keep turning up.', 'Another one. Still no tag.', 'Somebody’s. The mall has more of these than it did yesterday.'];   // [ph]
export const REAL = { medicare: 'https://www.medicare.gov/providers-services/original-medicare/not-covered', survey: 'https://carequest.org/wp-content/uploads/2025/11/CareQuest_Institute_SOHEA-2025-Key-Survey-Findings_11.10.25.pdf', clinics: 'https://findahealthcenter.hrsa.gov/' };

// ---- the sums, kept apart from the world so they can be tested
const ids = a => [...new Set((Array.isArray(a) ? a : []).filter(i => Number.isInteger(i) && i >= 0 && i < TEETH.length))];
export function readTeeth(storage = globalThis.localStorage) { let o = {}; try { o = JSON.parse(storage.getItem(STORE)) ?? {}; } catch {} const n = (v, m) => Math.min(m, Math.max(0, Math.trunc(+v) || 0)); return { found: ids(o.found), claims: n(o.claims, CLAIMS), visits: n(o.visits, VISITS), loose: n(o.loose, 1e6), spent: n(o.spent, 1e6), cams: [...new Set((Array.isArray(o.cams) ? o.cams : []).filter(i => Number.isInteger(i) && i >= 0 && i < CAMERAS))], up: UPGRADES.map(u => u.id).filter(id => Array.isArray(o.up) && o.up.includes(id)) }; }
export const held = s => Math.max(0, s.found.length + (s.loose ?? 0) + (s.cams?.length ?? 0) * PER_CAMERA - s.claims - s.visits * PER_VISIT - (s.spent ?? 0));
export const spend = (s, n) => held(s) >= n ? { ...s, spent: (s.spent ?? 0) + n } : null;
export const buy = (s, id) => { const u = UPGRADES.find(u => u.id === id); if (!u || (s.up ?? []).includes(id)) return null; const p = spend(s, u.cost); return p && { ...p, up: [...(s.up ?? []), id] }; };
export const cameraDark = (s, i) => Number.isInteger(i) && i >= 0 && i < CAMERAS && !(s.cams ?? []).includes(i) ? { ...s, cams: [...(s.cams ?? []), i] } : null;
export const file = s => s.claims < CLAIMS && held(s) >= 1 ? { ...s, claims: s.claims + 1 } : null;
export const visit = s => s.visits < VISITS && held(s) >= PER_VISIT ? { ...s, visits: s.visits + 1 } : null;

const TOOTH = 'M30 22q20-12 40 0q8 14 2 30l-8 30q-4 6-8-2l-6-18l-6 18q-4 8-8 2l-8-30q-6-16 2-30z', svg = s => `<svg viewBox="18 10 64 80" width="${s}" height="${s * 1.2}" aria-hidden="true"><path d="${TOOTH}" fill="#fbf7ee" stroke="#b9ad98" stroke-width="3"/></svg>`;
const WINDOW = [-11, -23.3], JAR = [11, -22.3], REPAIR = [-10.5, 21.9];

export function mountFoundTeeth({ scene, world, player, morning, pause, enter, heal = () => false, getActive = () => true, ally = () => false, blinded = () => [], machines = () => [], teaser = false }) {
  if (teaser) return { get held() { return 0; }, has: () => false, update() {} };
  let st = readTeeth(), chipT = 0, near = false, looseT = 0; const loose = new Set();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch {} paint(); };
  const limbo = () => morning.phase === 'limbo', tone = (hz, at = 0, len = .5, vol = .05, type = 'triangle') => morning.sound.tone(hz, morning.sound.now + .02 + at, len, vol, type);
  const root = new T.Group(); root.name = 'found-teeth'; scene.add(root);
  const M = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .6, ...o }), add = (g, m, x, y, z, p = root) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };

  // ---- the teeth: a crown with two roots, on a paper tag
  const shape = new T.Shape(); shape.moveTo(-.5, .35); shape.bezierCurveTo(-.45, .75, -.12, .5, 0, .55); shape.bezierCurveTo(.12, .5, .45, .75, .5, .35); shape.bezierCurveTo(.52, 0, .36, -.3, .28, -.75); shape.bezierCurveTo(.2, -.95, .1, -.6, 0, -.25); shape.bezierCurveTo(-.1, -.6, -.2, -.95, -.28, -.75); shape.bezierCurveTo(-.36, -.3, -.52, 0, -.5, .35);
  const toothG = new T.ExtrudeGeometry(shape, { depth: .3, bevelEnabled: true, bevelThickness: .14, bevelSize: .1, bevelSegments: 3, curveSegments: 8 }); toothG.translate(0, 0, -.15); toothG.scale(.17, .17, .17);
  const enamel = M('#fffaf0', { roughness: .22, emissive: '#ffe9c8', emissiveIntensity: .5 }), tagM = M('#c98a3c', { side: T.DoubleSide }), tagG = new T.PlaneGeometry(.3, .18), haloM = new T.MeshBasicMaterial({ color: '#8a3f12', transparent: true, opacity: .38, depthWrite: false }), haloG = new T.CircleGeometry(.3, 28), ringG = new T.RingGeometry(.2, .3, 28), ringM = new T.MeshBasicMaterial({ color: '#e08a1e', transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false });
  const clear = (x, z) => world.colliders.every(b => Math.max(b.minX - x, 0, x - b.maxX) ** 2 + Math.max(b.minZ - z, 0, z - b.maxZ) ** 2 > .3);
  const teeth = TEETH.map(([place, x, z, tag], i) => { for (let k = 0; !clear(x, z) && k < 24; k++) { x = TEETH[i][1] + Math.cos(k * 2.4) * (.3 + k * .09); z = TEETH[i][2] + Math.sin(k * 2.4) * (.3 + k * .09); }
    const g = new T.Group(); g.position.set(x, 0, z); const t = add(toothG, enamel, 0, .55, 0, g); add(tagG, tagM, .24, -.08, 0, t).rotation.z = -.35; add(haloG, haloM, 0, .02, 0, g).rotation.x = -Math.PI / 2; add(ringG, ringM, 0, .03, 0, g).rotation.x = -Math.PI / 2; root.add(g); return { i, place, x, z, tag, g, t }; });

  // ---- the two counters
  const sign = (w, h, draw) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const paintIt = (...a) => { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); draw(g, c.width, c.height, ...a); t.needsUpdate = true; }; paintIt(); return { mesh: new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })), paint: paintIt }; };
  const word = (g, text, x, y, size, color, font = 'system-ui,sans-serif', weight = 700) => { g.fillStyle = color; g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y); };
  const solid = (x, z, w, d) => world.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  { const g = new T.Group(); g.position.set(WINDOW[0], 0, WINDOW[1]); root.add(g); const grey = M('#6d6a78', { metalness: .35, roughness: .4 }), slot = M('#15121c');
    add(new T.BoxGeometry(3.4, 1.05, .8), grey, 0, .52, 0, g); add(new T.BoxGeometry(3.4, .5, .5), grey, 0, 2.75, -.1, g); for (const x of [-1.6, 1.6]) add(new T.BoxGeometry(.2, 1.5, .5), grey, x, 1.75, -.1, g);
    add(new T.PlaneGeometry(3, 1.45), M('#b9c7cf', { metalness: .2, roughness: .08, transparent: true, opacity: .35 }), 0, 1.78, .1, g); add(new T.PlaneGeometry(3, 1.45), slot, 0, 1.78, -.3, g); add(new T.BoxGeometry(.5, .03, .2), slot, 0, 1.07, .25, g);
    const s = sign(3.2, .42, (c, w, h) => { c.fillStyle = '#d7e3ea'; c.fillRect(0, 0, w, h); word(c, 'W4TCHERS BENEFITS · CLAIMS', w / 2, h / 2, 30, '#27303c'); }); s.mesh.position.set(0, 2.76, .17); g.add(s.mesh);
    var board = sign(1.9, .8, (c, w, h, closed = st.claims >= CLAIMS) => { c.fillStyle = '#1c2430'; c.fillRect(0, 0, w, h); word(c, closed ? 'CLOSED' : 'NOW SERVING', w / 2, h * .3, 40, '#9fd0e6'); word(c, closed ? 'we value you' : '0000', w / 2, h * .68, closed ? 46 : 84, closed ? '#9fd0e6' : '#ff6f7f'); }); board.mesh.position.set(0, 1.85, -.2); g.add(board.mesh); solid(...WINDOW, 3.4, .9); }
  { const g = new T.Group(); g.position.set(JAR[0], 0, JAR[1]); root.add(g); const cloth = M('#bff0dc', { roughness: .95 });
    add(new T.BoxGeometry(2.4, .06, .9), cloth, 0, .8, 0, g); add(new T.BoxGeometry(2.4, .55, .02), cloth, 0, .54, .45, g); for (const x of [-1.05, 1.05]) for (const z of [-.35, .35]) add(new T.CylinderGeometry(.025, .025, .8, 8), M('#8a8494', { metalness: .6 }), x, .4, z, g);
    add(new T.CylinderGeometry(.22, .2, .5, 20, 1, true), M('#dff6ff', { transparent: true, opacity: .32, roughness: .05, side: T.DoubleSide, depthWrite: false }), .55, 1.08, 0, g); add(new T.CylinderGeometry(.23, .23, .05, 20), M('#f0a6c4'), .55, 1.35, 0, g);
    var inJar = Array.from({ length: 9 }, (_, i) => { const o = add(toothG, enamel, .55 + Math.cos(i * 2.1) * .09, .9 + i * .04, Math.sin(i * 2.1) * .09, g); o.scale.setScalar(.5); o.rotation.set(i, i * 1.7, i * .6); return o; });
    add(new T.BoxGeometry(.5, .22, .34), M('#f4f1ea'), -.6, .94, 0, g); add(new T.BoxGeometry(.2, .05, .01), M('#7fdcb8'), -.6, .95, .18, g); add(new T.BoxGeometry(.05, .16, .01), M('#7fdcb8'), -.6, .95, .18, g);
    const s = sign(2.3, .5, (c, w, h) => { c.fillStyle = '#fff6df'; c.fillRect(4, 4, w - 8, h - 8); word(c, 'THE TOOTH JAR', w / 2, h * .34, 44, '#b3447a', 'Georgia,serif'); word(c, 'no card · no questions', w / 2, h * .74, 28, '#4a6f63', 'Georgia,serif', 400); }); s.mesh.position.set(0, .5, .47); g.add(s.mesh);
    var open = sign(1.5, .5, (c, w, h, lit = st.visits >= VISITS) => { word(c, 'OPEN', w / 2, h / 2, 130, lit ? '#8dffd0' : '#4b5560'); }); open.mesh.position.set(0, 2.5, -.9); g.add(open.mesh); solid(...JAR, 2.4, .9); }
  { const g = new T.Group(); g.position.set(REPAIR[0], 0, REPAIR[1]); g.rotation.y = Math.PI; root.add(g); const wood = M('#5b3f5e'), steel = M('#b9bec6', { metalness: .7, roughness: .3 }), mint = M('#8dffd0', { emissive: '#8dffd0', emissiveIntensity: 1.4 });
    add(new T.BoxGeometry(2.6, .9, .8), wood, 0, .45, 0, g); add(new T.BoxGeometry(2.7, .06, .9), steel, 0, .93, 0, g); for (const x of [-1.25, 1.25]) add(new T.CylinderGeometry(.035, .035, 1.7, 8), steel, x, 1.75, -.35, g); add(new T.BoxGeometry(2.8, .06, 1.1), M('#f0a6c4'), 0, 2.62, -.05, g);
    add(new T.BoxGeometry(.5, .3, .3), M('#2b2440'), -.8, 1.11, 0, g); add(new T.BoxGeometry(.4, .2, .01), mint, -.8, 1.12, .16, g); add(new T.CylinderGeometry(.02, .02, .55, 8), steel, .2, 1.2, 0, g); add(new T.ConeGeometry(.13, .16, 16, 1, true), M('#f0a6c4', { side: T.DoubleSide }), .28, 1.48, .06, g).rotation.z = .5; add(new T.SphereGeometry(.05, 10, 8), mint, .3, 1.43, .08, g);
    for (let i = 0; i < 4; i++) add(new T.BoxGeometry(.14, .05, .1), [steel, mint][i % 2], .65 + i * .17, .99, .05 * (i % 2), g);
    const s = sign(2.5, .5, (c, w, h) => { c.fillStyle = '#2b1d3a'; c.fillRect(0, 0, w, h); word(c, 'NIGHT REPAIR', w / 2, h * .36, 46, '#8dffd0'); word(c, 'upgrades · paid in teeth', w / 2, h * .76, 26, '#ffd6ee', 'system-ui,sans-serif', 500); }); s.mesh.position.set(0, .5, .41); g.add(s.mesh); solid(...REPAIR, 2.7, .9); }
  root.traverse(o => { o.raycast = () => {}; });

  // ---- counter chip: shows for a moment after a find, and at the two counters
  const css = document.createElement('style'); css.textContent = `#tooth-chip{position:fixed;z-index:7;right:max(12px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 104px);display:flex;align-items:center;gap:7px;padding:6px 13px 6px 10px;border-radius:99px;background:#17121fcc;color:#fff6ee;font:700 15px system-ui,sans-serif;pointer-events:none;transition:opacity .4s}#tooth-chip[data-on="0"]{opacity:0}
  #tooth-box{width:min(92vw,440px);max-height:86vh;max-height:86dvh;overflow:auto;box-sizing:border-box;border:0;border-radius:18px;padding:20px;color:#2f2838;font:16px/1.5 system-ui,sans-serif}#tooth-box::backdrop{background:#0b0814d0}#tooth-box.claims{background:#e3ebf0;border-radius:4px}#tooth-box.jar{background:#fff7e6}#tooth-box.repair{background:#f3ecff}#tooth-box .item{display:grid;grid-template-columns:1fr auto;gap:4px 12px;align-items:center;padding:12px 0;border-top:1px solid #0002}#tooth-box .item p{margin:0;font-size:15px}#tooth-box .item b{display:block}#tooth-chip i{display:inline-block;font-style:normal}
  #tooth-box h2{margin:0 0 6px;font:700 21px/1.25 Georgia,serif}#tooth-box.claims h2{font-family:system-ui,sans-serif}#tooth-box p{margin:8px 0}#tooth-box .out{padding:12px 14px;border-radius:10px;background:#fff;min-height:3em}#tooth-box.claims .out{border-left:4px solid #b3293f;border-radius:2px}#tooth-box .out b{display:block}
  #tooth-box .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}#tooth-box button{min-height:46px;padding:10px 16px;border:0;border-radius:99px;font:700 15px system-ui,sans-serif;background:#2f2838;color:#fff;cursor:pointer}#tooth-box button.alt{background:#0000;color:#2f2838;box-shadow:inset 0 0 0 2px #2f283855}#tooth-box button:disabled{background:#5d5768;color:#fff;cursor:default}#tooth-box button:focus-visible,#tooth-box a:focus-visible,#tooth-box summary:focus-visible{outline:3px solid #7b4bd8;outline-offset:2px}
  #tooth-box details{margin-top:12px;border-top:1px solid #0002;padding-top:6px}#tooth-box summary{cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center}#tooth-box ul{margin:4px 0;padding-left:20px}#tooth-box li{margin:6px 0}#tooth-box a{display:inline;min-height:0;padding:0;border:0;border-radius:2px;background:none;box-shadow:none;font:inherit;color:#5a2fb0;text-decoration:underline}`; document.head.append(css);
  const chip = document.createElement('div'); chip.id = 'tooth-chip'; chip.dataset.on = '0'; chip.setAttribute('aria-hidden', 'true'); document.body.append(chip);
  const box = document.createElement('dialog'); box.id = 'tooth-box'; box.setAttribute('aria-labelledby', 'tooth-h'); document.body.append(box); box.addEventListener('close', () => enter());
  const n = k => `${k} ${k === 1 ? 'tooth' : 'teeth'}`, carried = () => `<details><summary>What the tags say (${st.found.length} of ${TEETH.length})</summary><ul>${st.found.map(i => `<li>${TEETH[i][3]}</li>`).join('') || '<li>None yet.</li>'}</ul></details>`;
  const real = `<details open><summary>REAL · in the United States</summary><p><a href="${REAL.medicare}" target="_blank" rel="noopener">Original Medicare</a> doesn’t cover most dental care: cleanings, extractions, dentures. In a <a href="${REAL.survey}" target="_blank" rel="noopener">2025 survey</a>, 26% of adults, about 69 million people, had no dental insurance.</p><p>If you need care: <a href="${REAL.clinics}" target="_blank" rel="noopener">community health centers</a> set fees by income, or call 211.</p></details>`;
  function show(kind, out = '') {
    box.className = kind; const have = held(st);
    if (kind === 'repair') { box.innerHTML = `<h2 id="tooth-h">Night Repair</h2><p>You have ${n(have)}. Everything here is yours for good.</p>${out ? `<div class="out" role="status">${out}</div>` : ''}${UPGRADES.map(u => { const mine = st.up.includes(u.id), wait = u.reaper && !ally(); return `<div class="item"><p><b>${u.name}</b>${u.does}</p><button type="button" data-buy="${u.id}" ${mine || wait || have < u.cost ? 'disabled' : ''}>${mine ? 'Yours' : wait ? 'Needs the Reaper' : n(u.cost)}</button></div>`; }).join('')}<div class="row"><button type="button" class="alt" data-x>Back to the mall</button></div>`;
      for (const b of box.querySelectorAll('[data-buy]')) b.onclick = () => doBuy(b.dataset.buy); }
    else
    if (kind === 'claims') { const shut = st.claims >= CLAIMS; box.innerHTML = `<h2 id="tooth-h">W4TCHERS BENEFITS</h2><p>${shut ? 'The shutter is down. A recorded voice thanks you for your patience.' : 'Claims are one tooth each. Teeth are not returned.'}</p><div class="out" role="status">${out || 'Your pain is important to us.'}</div><div class="row"><button type="button" data-do ${shut || !have ? 'disabled' : ''}>${shut ? 'Window closed' : have ? 'File a claim · 1 tooth' : 'No teeth to file'}</button><button type="button" class="alt" data-x>Walk away</button></div>${carried()}`; }
    else { const done = st.visits >= VISITS; box.innerHTML = `<h2 id="tooth-h">The Tooth Jar</h2><p>${done ? 'The clinic is open. It was only ever neighbors.' : `Neighbors run this table. ${n(PER_VISIT)} in the jar and someone gets seen. ${st.visits} of ${VISITS} so far.`}</p><div class="out" role="status">${out || (done ? 'Nobody here asks who you’re with.' : 'Every one of these was somebody’s.')}</div><div class="row"><button type="button" data-do ${done || have < PER_VISIT ? 'disabled' : ''}>${done ? 'The light stays on' : have < PER_VISIT ? `You have ${n(have)}, it takes ${PER_VISIT}` : `Put in ${n(PER_VISIT)}`}</button><button type="button" class="alt" data-x>Back to the mall</button></div>${real}${carried()}`; }
    box.querySelector('[data-x]').onclick = () => box.close(); const act = box.querySelector('[data-do]'); if (act) act.onclick = () => kind === 'claims' ? doFile() : doVisit();
    if (!box.open) { pause(); document.getElementById('intro').hidden = true; box.showModal(); } box.querySelector('button:not(:disabled)').focus({ preventScroll: true });
  }
  function doFile() { const s = file(st); if (!s) return; st = s; save(); [330, 262, 196].forEach((f, i) => tone(f, i * .16, .3, .05, 'square')); const [h, p] = DENIALS[st.claims - 1]; show('claims', `<b>${h}</b>${p}`); }
  function doVisit() { const s = visit(st); if (!s) return; st = s; save(); heal(); [262, 330, 392, 523].forEach((f, i) => tone(f, i * .12, 1.4, .05)); show('jar', SEEN[st.visits - 1]); }
  function doBuy(id) { const s = buy(st, id); if (!s) return; st = s; save(); [392, 494, 587, 784].forEach((f, i) => tone(f, i * .07, .5, .05)); const u = UPGRADES.find(u => u.id === id); show('repair', `<b>${u.name}</b>Yours. No deductible.`); }   // [ph]
  function pay(k) { const s = spend(st, k); if (!s) return false; st = s; chipT = 5; save(); return true; }
  function dark(i, quiet = false) { const s = cameraDark(st, i); if (!s) return; st = s; chipT = 7; save(); if (!quiet) setTimeout(() => morning.say('Two teeth fall out of the camera. It was holding them.', 6), 5200); }   // [ph]
  addEventListener('mallworld:tag', e => dark(e.detail?.cam)); for (const i of blinded()) dark(i, true); chipT = 0;
  morning.hooks.push(({ dist }) => { if (!limbo()) return null; if (dist(...REPAIR) < 2.6) return { label: 'Night Repair', run: () => show('repair') }; if (dist(...WINDOW) < 2.6) return { label: 'Claims window', run: () => show('claims') }; if (dist(...JAR) < 2.6) return { label: 'The Tooth Jar', run: () => show('jar') }; return null; });

  function paint() { const have = held(st); chip.innerHTML = svg(17) + `<span>${have}</span><span data-way></span>`; inJar.forEach((o, i) => { o.visible = i < st.visits * PER_VISIT; }); board.paint(); open.paint(); for (const t of teeth) t.g.visible = limbo() && (!st.found.includes(t.i) || loose.has(t.i)); }
  // With Sore Tooth: which way the nearest one is, and how far.
  function ache(px, pz) { const el = chip.querySelector('[data-way]'); if (!el) return false; let best = null, d = 90; for (const t of teeth) if (t.g.visible) { const q = Math.hypot(t.x - px, t.z - pz); if (q < d) { d = q; best = t; } } if (!best) { el.textContent = ''; return false; } const a = Math.atan2(best.x - px, -(best.z - pz)) + player.yaw; el.innerHTML = `<i style="transform:rotate(${a.toFixed(2)}rad)">↑</i> ${Math.round(d)} m`; return true; }
  // Found ones are replaced over time by untagged ones, a few at once, well away from where you stand.
  function drop(px, pz) { if (loose.size >= LOOSE_MAX) return; const spots = teeth.filter(t => st.found.includes(t.i) && !loose.has(t.i) && Math.hypot(t.x - px, t.z - pz) > 9); if (!spots.length) return; loose.add(spots[Math.floor(Math.random() * spots.length)].i); paint(); }
  function pick(t) {
    if (loose.delete(t.i)) { st = { ...st, loose: st.loose + 1 }; chipT = 6; save(); tone(1319, 0, .5, .05); morning.say(LOOSE[st.loose % LOOSE.length], 5); return; }
    st = { ...st, found: [...st.found, t.i] }; chipT = 6; save(); tone(1319, 0, .5, .05); tone(1976, .09, .7, .035, 'sine'); morning.say((st.found.length === 1 ? 'A tooth with a tag on it. ' : '') + t.tag, 8); }
  paint(); let was = limbo();
  return {
    teeth, show, pay, drop, loose, has: id => st.up.includes(id), get held() { return held(st); }, get state() { return { ...st }; }, WINDOW, JAR, REPAIR,
    update(dt, time, quiet) {
      if (limbo() !== was) { was = limbo(); paint(); } if (!was) { chip.dataset.on = '0'; root.visible = false; return; }
      const px = player.pos.x, pz = player.pos.z; root.visible = Math.hypot(px, pz + 12) < 80; if (!root.visible) { chipT = Math.max(0, chipT - dt); chip.dataset.on = chipT > 0 ? '1' : '0'; return; }
      for (const t of teeth) { if (!t.g.visible) continue; const d = Math.hypot(px - t.x, pz - t.z); if (d < 1.15 && getActive()) { pick(t); continue; } t.t.rotation.y = quiet ? .4 : time * .9 + t.i; t.t.position.y = .55 + (quiet ? 0 : Math.sin(time * 1.7 + t.i) * .05); }
      chipT = Math.max(0, chipT - dt); near = Math.min(Math.hypot(px - WINDOW[0], pz - WINDOW[1]), Math.hypot(px - JAR[0], pz - JAR[1]), Math.hypot(px - REPAIR[0], pz - REPAIR[1]), ...machines().map(m => Math.hypot(px - m.x, pz - m.z) + 1.5)) < 5;
      if (getActive() && (looseT += dt) > LOOSE_EVERY) { looseT = 0; drop(px, pz); }
      const aching = st.up.includes('sense') && ache(px, pz); chip.dataset.on = chipT > 0 || near || aching ? '1' : '0';
    },
  };
}
