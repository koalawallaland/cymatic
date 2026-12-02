// dream-dentition.js — Acoustic Dentition, Chamber 019 and the tooth receiver, as one progression (Astra, 2 Dec 2026).
//   1. Hare says: restore the ground before you restore the gate. Heal one patch.
//   2. The velvet case in the workshop holds a porcelain tooth blank. Fitted at the plate shelf, with ground that is
//      held, it becomes the first Tooth Key. (The 1-in-10,000 capsule tooth is a second way to the same thing.)
//   3. A key does not unlock anything. Carrying it lets you perceive an entrance that is not on the atlas: Chamber 019.
//      Playing the tooth's signature beside it lets you through.
//   4. Inside, the receiver shows what the teeth are: each carries a resonant signature, not a permission.
// HISTORICAL: Andrija Puharich and Joseph Lawrence patented a hearing aid built into a tooth (granted 1961): a small
// receiver whose signal reaches the nerve of the tooth. What it lets you hear in the game is story.
// Astra owns the wording; [ph] marks Claude's placeholders. Discoveries here are permanent and survive a restart.
import * as T from 'three';
import { EYE } from '@mall/world';
import { PADS } from '@mall/dream-keys';

export const DENTITION_COPY = {
  silent: 'The tooth is silent. "Restore the ground before you restore the gate."',
  caseOpen: 'Velvet, and one porcelain tooth with a silver thread through it. It is not from anyone.',                // [ph]
  fitted: 'The thread takes the note from the ground you healed. The tooth is a key now. It does not fit any lock.',   // [ph]
  perceive: 'There is a door here. There was not a door here.',                                                        // [ph]
  opened: 'It was never locked. It was listening.',                                                                    // [ph]
  plate: 'PLATE 02 · TOOTH RECEIVER', source: 'HISTORICAL · Puharich and Lawrence, patent granted 1961',
  plateBody: 'A hearing aid built into a tooth. A small receiver takes a signal from outside and passes it to the nerve, so the wearer hears with the jaw and not the ear.',
  story: 'STORY MODE · what the teeth carry is fiction',
  reveal: 'Teeth do not grant access. Each one carries a signature. The doors were only ever listening for one.',       // Astra's finding, Claude's sentence [ph]
  teeth: ['incisor · a child, a kitchen radio', 'canine · a switchboard operator', 'premolar · someone who hummed while soldering', 'molar · a night guard at the mall', 'wisdom · not yet erupted. yours'],   // [ph]
};
const CX = 870, WX = 960, WZ = 0, QX = 1040, QZ = 0, DOOR = [3, 23.3];

export function mountDentition({ scene, world, player, morning, keys, bloom, workshop, field = null, pause, enter }) {
  const mat = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: .5, ...extra });
  const add = (geo, m, x, y, z, parent = scene) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const st = { blank: false, key: false, sig: [3, 1, 4], door: false, read: [], heard: false };
  try { Object.assign(st, JSON.parse(localStorage.getItem('mw-teeth') ?? '{}')); } catch {}
  const save = () => { try { localStorage.setItem('mw-teeth', JSON.stringify(st)); } catch {} };
  const tone = (...a) => morning.sound.tone(...a), now = () => morning.sound.now;
  const playSig = (sig, at = .05, vol = .05) => sig.forEach((p, i) => tone(PADS[p].hz, now() + at + i * .42, .9, vol, 'triangle'));
  const sigOf = i => [(i * 2 + 1) % 6, (i * 3 + 2) % 6, (i + 4) % 6];
  const porcelain = mat('#fbf7ee', { roughness: .25, emissive: '#bfe6ff', emissiveIntensity: .12 }), silver = mat('#cfd6e2', { metalness: .9, roughness: .25 }), velvet = mat('#6d2748', { roughness: 1 }), brass = mat('#c9a45a', { metalness: .7, roughness: .3 });
  const toothGeo = (() => { const g = new T.CapsuleGeometry(.5, .5, 4, 10); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) { const k = 1 + y * .35; p.setX(i, p.getX(i) * k + Math.sign(p.getX(i)) * -y * .18); p.setZ(i, p.getZ(i) * k); } } g.computeVertexNormals(); return g; })();
  const tooth = (s, parent, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); add(toothGeo, porcelain, 0, 0, 0, g); const ring = add(new T.TorusGeometry(.52, .035, 6, 20), silver, 0, .1, 0, g); ring.rotation.x = Math.PI / 2;
    const fork = add(new T.BoxGeometry(.05, .5, .05), silver, 0, .95, 0, g); add(new T.BoxGeometry(.05, .3, .05), silver, -.1, 1.3, 0, g); add(new T.BoxGeometry(.05, .3, .05), silver, .1, 1.3, 0, g); add(new T.BoxGeometry(.25, .05, .05), silver, 0, 1.17, 0, g); return g; };

  // ---- the tooth in the workshop's velvet case ----
  const blank = tooth(.07, scene, WX + 3.6, .93, WZ - 3.3);
  // ---- the door that is not on the atlas ----
  const doorG = new T.Group(); doorG.position.set(DOOR[0], 0, DOOR[1] + .42); scene.add(doorG);
  const doorM = new T.MeshStandardMaterial({ color: '#f3e9ff', emissive: '#d9c8ff', emissiveIntensity: .6, transparent: true, opacity: 0, roughness: .3, depthWrite: false });
  add(new T.BoxGeometry(1.15, 2.3, .06), doorM, 0, 1.15, 0, doorG); const arch = add(new T.TorusGeometry(.575, .05, 8, 24, Math.PI), doorM, 0, 2.3, 0, doorG);
  const plateC = document.createElement('canvas'); plateC.width = 128; plateC.height = 64; { const g = plateC.getContext('2d'); g.fillStyle = '#2b2440'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#f3e9ff'; g.font = '700 40px Georgia,serif'; g.textAlign = 'center'; g.fillText('019', 64, 46); }
  const plateM = new T.MeshBasicMaterial({ map: new T.CanvasTexture(plateC), transparent: true, opacity: 0 }); const plate = add(new T.PlaneGeometry(.5, .25), plateM, 0, 1.75, -.04, doorG); plate.rotation.y = Math.PI;
  // ---- Chamber 019 ----
  const wall = mat('#efe6f7', { roughness: .6 }), floor = mat('#3a2a44', { roughness: .35, metalness: .2 });
  world.box(QX, -.12, QZ, 9, .24, 9, floor); world.box(QX, 3.4, QZ, 9, .2, 9, wall);
  for (const [x, z, w, d] of [[0, -4.5, 9, .2], [0, 4.5, 9, .2], [-4.5, 0, .2, 9], [4.5, 0, .2, 9]]) world.box(QX + x, 1.7, QZ + z, w, 3.4, d, wall, true);
  world.box(QX, 1.05, QZ + 4.42, 1, 2.1, .08, mat('#d9c8ff'));                                         // the way back
  for (const sx of [-1, 1]) { world.box(QX + sx * 3.4, .45, QZ - 1, 1.2, .9, 3.2, mat('#4a3328'), true); world.box(QX + sx * 3.4, .92, QZ - 1, 1.1, .05, 3.1, velvet); for (let i = 0; i < 7; i++) tooth(.1, scene, QX + sx * 3.4 + ((i % 2) - .5) * .5, 1.0, QZ - 2.3 + i * .43); }
  for (let i = 0; i < 44; i++) { const col = i % 11, row = Math.floor(i / 11); tooth(.09, scene, QX - 2.5 + col * .5, .9 + row * .55, QZ - 4.3).rotation.x = .2; }      // the wall of teeth
  world.box(QX, .5, QZ - 1.2, .7, 1, .7, mat('#4a3328'), true); world.box(QX, 1.02, QZ - 1.2, .8, .04, .8, velvet);
  const rec = new T.Group(); rec.position.set(QX, 1.04, QZ - 1.2); scene.add(rec);                       // the receiver: a jaw-sized cradle, coil and horn
  add(new T.TorusGeometry(.16, .025, 8, 20, Math.PI), brass, 0, .12, 0, rec); add(new T.CylinderGeometry(.05, .05, .2, 12), mat('#d98a4a', { metalness: .6 }), .22, .1, 0, rec).rotation.z = Math.PI / 2;
  const horn = add(new T.ConeGeometry(.14, .3, 16, 1, true), brass, -.26, .22, 0, rec); horn.rotation.z = -Math.PI / 2.4; const held = tooth(.05, rec, 0, .08, 0);
  const lamp = new T.PointLight('#f3d9ff', 0, 12); lamp.position.set(QX, 2.6, QZ); scene.add(lamp); const lampB = add(new T.SphereGeometry(.16, 14, 10), mat('#fff', { emissive: '#f3d9ff', emissiveIntensity: 1.5 }), QX, 3.05, QZ);

  // ---- the receiver's dialog ----
  const dlg = document.createElement('dialog'); dlg.id = 'teeth';
  dlg.innerHTML = `<style>#teeth{width:min(94vw,430px);color:#3b2f4a;background:linear-gradient(160deg,#fff8fd,#f1ecff 50%,#e6f6ff);border:2px solid #f3c56b;border-radius:16px;padding:14px;font:12px/1.5 ui-monospace,Menlo,monospace;box-shadow:0 0 40px #ffc2e088}#teeth::backdrop{background:#0b0814d9}
    #teeth h2{font:700 14px ui-monospace,Menlo,monospace;letter-spacing:.1em;margin:0}#teeth small{display:block;color:#8a7a98;letter-spacing:.06em;margin-bottom:6px}#teeth .tray{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin:10px 0}
    #teeth .tray button{aspect-ratio:.8;border:2px solid #d9c8ff;border-radius:12px;background:#fff;padding:4px}#teeth .tray button.read{border-color:#f3c56b;background:#fff8e6}#teeth .tray svg{width:100%}#teeth .out{min-height:3.2em;padding:8px;border-radius:10px;background:#2b2440;color:#ffe9a8}
    #teeth .reveal{margin-top:8px;font:italic 14px Georgia,serif;color:#8a2a5c}#teeth .close{margin-top:10px;font:inherit;padding:8px 12px;border-radius:9px;border:0;background:#b79be0;color:#fff}</style>
    <h2>${DENTITION_COPY.plate}</h2><small>${DENTITION_COPY.source}</small><p>${DENTITION_COPY.plateBody}</p><small>${DENTITION_COPY.story}</small>
    <div class="tray">${DENTITION_COPY.teeth.map((_, i) => `<button type="button" data-i="${i}" aria-label="tooth ${i + 1}"><svg viewBox="0 0 100 120"><path d="M28 18q22-14 44 0q9 16 2 34l-9 46q-4 8-9-2l-6-26l-6 26q-5 10-9 2l-9-46q-7-18 2-34z" fill="#fbf7ee" stroke="#c9c2b2" stroke-width="2"/><g stroke="#9fb7c9" stroke-width="2" fill="none"><path d="M38 34h24M42 34v14h16V34M50 48v12"/><circle cx="50" cy="64" r="3"/></g></svg></button>`).join('')}</div>
    <div class="out" aria-live="polite">Hold a tooth to the cradle.</div><p class="reveal"></p><button class="close" type="button">Step back</button>`;
  document.body.append(dlg);
  const close = () => { if (dlg.open) { dlg.close(); enter?.(); } }; dlg.addEventListener('cancel', e => { e.preventDefault(); close(); }); dlg.querySelector('.close').onclick = close;
  const refresh = () => { for (const b of dlg.querySelectorAll('.tray button')) b.classList.toggle('read', st.read.includes(+b.dataset.i)); dlg.querySelector('.reveal').textContent = st.heard ? DENTITION_COPY.reveal : ''; };
  for (const b of dlg.querySelectorAll('.tray button')) b.onclick = () => { const i = +b.dataset.i, sig = sigOf(i); playSig(sig, .02, .06); dlg.querySelector('.out').textContent = `${DENTITION_COPY.teeth[i]} · ${sig.map(p => p + 1).join(' – ')}`;
    if (!st.read.includes(i)) st.read.push(i); if (st.read.length === DENTITION_COPY.teeth.length && !st.heard) { st.heard = true; field?.calm(); field?.post('h.', 'now you know what a key is'); } save(); refresh(); };
  const listen = () => { refresh(); pause?.(); dlg.showModal(); };
  const go = (x, z, yaw) => { player.pos.set(x, EYE, z); player.vel.set(0, 0, 0); player.yaw = yaw; player.pitch = 0; };
  const grant = how => { if (st.key) return; st.key = true; st.blank = true; save(); morning.say(DENTITION_COPY.fitted, 8); playSig(st.sig, .4); field?.post('h.', how === 'pull' ? 'the machine gave you a tooth. it did not mean to' : 'carry it. listen for what was not there'); };
  addEventListener('mallworld:charm', e => { if (e.detail.icon === 'tooth') grant('pull'); });

  keys.addLock({ at: DOOR, range: 3.2, seq: st.sig.map(p => PADS[p].n), hint: 'the tooth wants its three notes', open: () => !st.key || st.door || morning.phase !== 'limbo', onOpen: () => { st.door = true; save(); morning.say(DENTITION_COPY.opened, 6); } });
  let wasQ = false, perceived = false, humAt = 0;
  morning.hooks.push(({ dist }) => {
    if (morning.phase !== 'limbo') return null;
    const inShop = Math.abs(player.pos.x - WX) < 5.2 && Math.abs(player.pos.z - WZ) < 4.2, inQ = Math.abs(player.pos.x - QX) < 4.6 && Math.abs(player.pos.z - QZ) < 4.6;
    if (inShop && workshop.built && !st.key) {
      if (!st.blank && dist(WX + 3.6, WZ - 2.6) < 1.5) return { label: 'Open the velvet case', run: () => { st.blank = true; save(); morning.say(DENTITION_COPY.caseOpen, 7); } };
      if (st.blank && dist(WX - 3.9, WZ - 2.9) < 1.6) return bloom.healed >= 1 ? { label: 'Fit the receiver to the tooth', run: () => grant('made') } : { label: 'The tooth is silent', run: () => morning.say(DENTITION_COPY.silent, 7) };
    }
    if (st.key && !inQ && dist(DOOR[0], DOOR[1] - .6) < 2.4) return st.door ? { label: 'Enter Chamber 019', run: () => go(QX, QZ + 3.3, 0) } : { label: 'Play the tooth’s signature · ' + st.sig.map(p => p + 1).join(' – '), run: () => { keys.show(); playSig(st.sig, .05, .03); } };
    if (inQ && dist(QX, QZ + 3.9) < 1.3) return { label: 'Back to the atrium', run: () => go(DOOR[0], DOOR[1] - 1.6, 0) };
    if (inQ && dist(QX, QZ - .2) < 1.7) return { label: 'Listen through the tooth', run: listen };
    return null;
  });

  return {
    get key() { return st.key; }, get door() { return st.door; }, get heard() { return st.heard; }, state: st, listen, close, grant,
    update(dt, time, quiet) {
      const limbo = morning.phase === 'limbo', inQ = Math.abs(player.pos.x - QX) < 4.6 && Math.abs(player.pos.z - QZ) < 4.6;
      blank.visible = limbo && workshop.built && !st.key; if (blank.visible && !quiet) blank.rotation.y = time * .5;
      const d = Math.hypot(player.pos.x - DOOR[0], player.pos.z - DOOR[1]), see = limbo && st.key ? Math.max(0, Math.min(1, (10 * ((window.MallWorldState?.gear ?? {}).perceive ?? 1) - d) / 7)) : 0;
      doorG.visible = see > 0; doorM.opacity = see * (st.door ? .95 : .55 + (quiet ? 0 : Math.sin(time * 3) * .12)); plateM.opacity = see;
      if (see > .3 && !perceived) { perceived = true; morning.say(DENTITION_COPY.perceive, 6); } if (see === 0) perceived = false;
      if (see > 0 && !st.door && !quiet && (humAt -= dt) < 0) { humAt = 2.5 + (1 - see) * 4; tone(PADS[st.sig[0]].hz, now() + .02, 1.2, .012 + see * .03, 'sine'); }   // the body is the receiver: the nearer, the clearer
      lamp.intensity = inQ ? 10 : 0; lamp.visible = inQ; if (!quiet) { lampB.material.emissiveIntensity = 1.5 + Math.sin(time * 1.1) * .15; held.rotation.y = time * .4; }
      { const z = document.getElementById('zone'); if (z && inQ) { z.textContent = 'CHAMBER 019'; z.dataset.over = '1'; wasQ = true; } else if (z && wasQ) { z.dataset.over = '0'; wasQ = false; } }           // not a place the atlas knows
    },
  };
}
