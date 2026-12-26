// dream-crystals.js — crystals and geodes as the working parts of the instruments. Crack a geode and what is inside
// has rolled properties; seat it in a device and the device's capacities change. A few properties are rare.
//   REAL  — quartz is piezoelectric: squeeze it and it makes a voltage, drive it and it rings at one exact pitch, which
//           is how watches keep time. Rochelle salt does the same far more strongly and falls apart in damp air.
//           Tourmaline is pyroelectric: warm it and it charges. Galena was the detector in crystal radios, which
//           play with no battery at all. Fluorite glows under ultraviolet. Pyrite was used as a detector too.
//   STORY — the numbers, and what the instruments in this mall do with them.
// The odds printed on the cards are the odds in the code. Wording marked [ph] is Claude's placeholder for Astra.
import * as T from 'three';
import {normalizeStowed,moveOwned} from '../../zeptoverse/sanctuary.js?v=refuge1';

export const SPECIES = [
  { id: 'quartz', name: 'QUARTZ', oneIn: 0, colour: '#eaf6ff', lean: 'q', real: 'Piezoelectric. Squeeze it and it makes a voltage; drive it and it rings at one exact pitch. This is how a watch keeps time.' },
  { id: 'pyrite', name: 'PYRITE', oneIn: 0, colour: '#e6c86a', lean: 'piezo', real: 'A semiconductor. Early radios used it as a detector. It sparks against steel.' },
  { id: 'fluorite', name: 'FLUORITE', oneIn: 5, colour: '#b9a8ff', lean: 'clarity', real: 'Glows under ultraviolet light. The word fluorescence is named after it.' },
  { id: 'tourmaline', name: 'TOURMALINE', oneIn: 8, colour: '#ff9ec7', lean: 'charge', real: 'Pyroelectric. Warm it and one end charges positive, the other negative.' },
  { id: 'galena', name: 'GALENA', oneIn: 30, colour: '#aab4c4', lean: 'q', real: 'The detector in a crystal radio: a receiver that plays with no battery, powered by the signal itself.' },
  { id: 'rochelle', name: 'ROCHELLE SALT', oneIn: 60, colour: '#fff3a8', lean: 'piezo', real: 'Far more piezoelectric than quartz, and you can grow it in a kitchen. It dissolves in damp air.' },
];
export const TRAITS = [
  { id: 'twinned', name: 'TWINNED', oneIn: 30, note: 'two crystals grown through each other. It answers in two voices.' },
  { id: 'phantom', name: 'PHANTOM', oneIn: 120, note: 'a second crystal is visible inside the first. Every property counts half again.' },
  { id: 'enhydro', name: 'ENHYDRO', oneIn: 400, note: 'a bubble of ancient water is sealed inside. What it holds, it keeps.' },
  { id: 'schumann', name: '7.83-CUT', oneIn: 2000, note: 'nobody cut it. It rings at the planet anyway.' },
];
export const STATS = { q: ['Q', 'how sharply it rings'], piezo: ['PIEZO', 'how much it gives when pressed'], clarity: ['CLARITY', 'how little it muddies a signal'], charge: ['CHARGE', 'how long it holds'] };
export const DEVICES = { instrument: 'Pocket instrument', scope: 'Spiritoscope', receiver: 'Tooth receiver' };
const grade = v => v >= 95 ? ['PRISTINE', '#ff4d6d'] : v >= 80 ? ['FINE', '#c77dff'] : v >= 55 ? ['GOOD', '#4cc9f0'] : ['ROUGH', '#b8b8c4'];

const onePath = () => document.body.classList.contains('mw-quiet') && !document.body.classList.contains('mw-extras');   // parked while the one path is being played
export function mountCrystals({ scene, player, morning, bloom, field = null, mobile }) {
  let st = { items: [], seated: {}, taken: {}, n: 0, stored: [] }; try { Object.assign(st, JSON.parse(localStorage.getItem('mw-crystals') ?? '{}')); } catch {}
  const owned=()=>st.items.map(c=>c.id), equipped=id=>Object.values(st.seated).includes(id);
  st.stored=normalizeStowed(owned(),st.stored).filter(id=>!equipped(id));
  const carried=()=>st.items.filter(c=>!st.stored.includes(c.id));
  const save = () => { try { localStorage.setItem('mw-crystals', JSON.stringify(st)); return true; } catch { return false; } };
  const archiveItems=()=>st.items.map(c=>({id:'crystal:'+c.id,name:SPECIES.find(s=>s.id===c.sp)?.name??'Crystal',kind:'material',symbol:'◇',locked:equipped(c.id),description:'Q '+c.q+' · Piezo '+c.piezo+' · Clarity '+c.clarity+' · Charge '+c.charge,location:st.stored.includes(c.id)?'01':'satchel'}));
  function moveArchive(id,dest){if(!id.startsWith('crystal:'))return false;const n=Number(id.slice(8));if(equipped(n)||dest==='satchel'&&st.stored.includes(n)&&carried().length>=40)return false;const next=moveOwned(owned(),st.stored,n,dest);if(!next)return false;const old=st.stored;st.stored=next;if(!save()){st.stored=old;return false;}label();publish();return true;}

  function roll(forced = {}) {
    let sp = SPECIES[Math.random() < .5 ? 0 : 1]; for (const s of [...SPECIES].reverse()) if (s.oneIn && Math.random() < 1 / s.oneIn) { sp = s; break; }
    if (forced.species) sp = SPECIES.find(s => s.id === forced.species);
    const stat = k => Math.min(100, Math.round(Math.pow(Math.random(), 2.4) * 100 + (sp.lean === k ? 22 : 0)) + 1);            // most are rough; a pristine roll is rare
    const c = { id: ++st.n, sp: sp.id, q: stat('q'), piezo: stat('piezo'), clarity: stat('clarity'), charge: stat('charge'), traits: TRAITS.filter(t => Math.random() < 1 / t.oneIn).map(t => t.id) };
    if (forced.traits) c.traits = forced.traits; Object.assign(c, forced.stats ?? {}); return c;
  }
  // What the seated crystals do. Read by the other modules through MallWorldState.gear.
  const eff = (c, k) => c ? c[k] * (c.traits.includes('phantom') ? 1.5 : 1) : 0, seated = d => carried().find(c => c.id === st.seated[d]);
  function gear() { const i = seated('instrument'), s = seated('scope'), r = seated('receiver');
    return { reach: Math.min(2.5, 1 + eff(i, 'q') / 60), feed: Math.min(4, (1 + eff(i, 'piezo') / 70) * (i?.traits.includes('twinned') ? 2 : 1)), clarity: eff(s, 'clarity') * .45 + (s?.traits.includes('twinned') ? 10 : 0),
      perceive: Math.min(2.5, 1 + eff(r, 'q') / 50), sight: Math.min(4, (1 + eff(r, 'charge') / 50) * (r?.traits.includes('enhydro') ? 3 : 1)), resonance: [i, s, r].some(c => c?.traits.includes('schumann')) ? 20 : 0 }; }
  const publish = () => { if (window.MallWorldState) window.MallWorldState.gear = gear(); }; publish();

  // ---- geodes in the world: a few that regrow, and one where each patch of ground has been healed ----
  const rock = new T.IcosahedronGeometry(.2, 1), pos = rock.attributes.position; for (let i = 0; i < pos.count; i++) { const k = 1 + .22 * Math.sin(pos.getX(i) * 29 + pos.getY(i) * 13) * Math.cos(pos.getZ(i) * 19); pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * k * .8, pos.getZ(i) * k); } rock.computeVertexNormals();
  const rockM = new T.MeshStandardMaterial({ color: '#6e6470', roughness: 1, flatShading: true }), glintM = new T.MeshBasicMaterial({ color: '#f3d9ff' });
  const spots = [['shop', 961.8, 1.2], ['chamber', 1038, 2], ['street', 887.5, 13], ['atrium', -4, 12], ...bloom.patches.map(p => ['ground:' + p.def.id, p.x + 1.1, p.z - .9, p])];
  const geodes = spots.map(([key, x, z, patch]) => { const m = new T.Mesh(rock, rockM); m.position.set(x, .14, z); m.rotation.set(x, z, 0); scene.add(m); const g = new T.Mesh(new T.OctahedronGeometry(.045), glintM); g.position.set(x, .34, z); scene.add(g); return { key, x, z, patch, m, g }; });
  const ready = g => (g.patch ? g.patch.p >= 1 && !st.taken[g.key] : Date.now() - (st.taken[g.key] ?? 0) > 8 * 60000);

  // ---- the reveal, and the bench where crystals are seated ----
  const css = document.createElement('style');
  css.textContent = `#geode,#crystals{color:#3b2f4a;font:12px/1.45 ui-monospace,Menlo,monospace}#geode{position:fixed;z-index:20;inset:0;display:grid;place-items:center;background:#0b0814e6}#geode[hidden]{display:none}
  #geode div{width:min(92vw,340px);text-align:center;color:#f4ecff}#geode canvas{position:static;inset:auto;width:100%;aspect-ratio:1.25;display:block}#geode h3{margin:0;font:800 22px system-ui;letter-spacing:.05em;color:var(--c);text-shadow:0 0 16px var(--c)}
  #geode ul,#crystals ul{list-style:none;margin:8px 0;padding:0;text-align:left}#geode li{display:grid;grid-template-columns:64px 1fr 74px;gap:8px;align-items:center;opacity:0;transition:opacity .3s}#geode li.on{opacity:1}
  #geode li i,#crystals li i{display:block;height:7px;border-radius:5px;background:#ffffff22;overflow:hidden}#geode li i b,#crystals li i b{display:block;height:100%;background:var(--g)}#geode li em,#crystals em{font-style:normal;color:var(--g);font-size:10px;letter-spacing:.08em}
  #geode .trait{margin-top:6px;padding:4px 8px;border-radius:8px;background:#1b2be0;color:#fff;text-shadow:1px 0 #ff2d6f,-1px 0 #36e0ff;opacity:0;transition:opacity .4s}#geode .trait.on{opacity:1}#geode p{margin:8px 0 0;color:#cfc4dc;font-size:11px}
  #geode button,#crystals button{font:inherit;padding:7px 12px;border-radius:99px;border:2px solid #f3c56b;background:#fff8fd;color:#5a3f86;margin:6px 3px 0}
  #crystals{width:min(94vw,440px);background:linear-gradient(160deg,#fff8fd,#f1ecff 50%,#e6f6ff);border:2px solid #f3c56b;border-radius:16px;padding:14px;max-height:86vh;overflow:auto}#crystals::backdrop{background:#0b0814d9}
  #crystals h2{font:700 14px ui-monospace,Menlo,monospace;letter-spacing:.1em;margin:0 0 6px}#crystals .dev{border:2px solid #d9c8ff;border-radius:12px;padding:8px;margin:6px 0;background:#fff}#crystals .dev b{display:block}#crystals .dev small{color:#8a7a98}
  #crystals li.c{border:2px solid var(--c);border-radius:12px;padding:8px;margin:6px 0;background:#fff}#crystals li.c .row{display:grid;grid-template-columns:54px 1fr 30px;gap:6px;align-items:center;--g:#b79be0}#crystals li.c button{padding:3px 8px;font-size:10px;margin:4px 3px 0 0}#crystals li.c button.on{background:#f3c56b;color:#fff}
  #crystals .tr{display:inline-block;margin:2px 4px 0 0;padding:1px 6px;border-radius:6px;background:#1b2be0;color:#fff;font-size:10px}`;
  document.head.append(css);
  const el = document.createElement('section'); el.id = 'geode'; el.hidden = true; el.setAttribute('aria-live', 'polite'); el.innerHTML = '<div><canvas width="340" height="272" aria-hidden="true"></canvas><h3></h3><ul></ul><div class="traits"></div><p></p><button type="button">keep it</button></div>'; document.body.append(el);
  const g2 = el.querySelector('canvas').getContext('2d'); let showing = null, t = 0;
  el.querySelector('button').onclick = () => { showing = null; el.hidden = true; };
  const oddsOf = n => n ? ' · 1 in ' + n.toLocaleString('en-US') : '';
  function reveal(c) { const sp = SPECIES.find(s => s.id === c.sp); showing = c; t = 0; el.hidden = false; el.style.setProperty('--c', sp.colour);
    el.querySelector('h3').textContent = sp.name; el.querySelector('p').textContent = 'REAL · ' + sp.real;
    el.querySelector('ul').innerHTML = Object.entries(STATS).map(([k, [name]]) => { const [gname, gc] = grade(c[k]); return `<li style="--g:${gc}"><span>${name}</span><i><b style="width:${c[k]}%"></b></i><em>${c[k]} ${gname}</em></li>`; }).join('');
    el.querySelector('.traits').innerHTML = c.traits.map(id => { const tr = TRAITS.find(x => x.id === id); return `<div class="trait">${tr.name}${oddsOf(tr.oneIn)} · ${tr.note}</div>`; }).join('');
    morning.sound.tone(180, morning.sound.now + .05, .12, .05, 'square'); const best = Math.max(c.q, c.piezo, c.clarity, c.charge);
    [...el.querySelectorAll('li')].forEach((li, i) => setTimeout(() => { li.classList.add('on'); morning.sound.tone(330 + i * 110, morning.sound.now + .01, .25, .03, 'triangle'); }, 1300 + i * 320));
    [...el.querySelectorAll('.trait')].forEach((d, i) => setTimeout(() => { d.classList.add('on'); for (let k = 0; k < 4; k++) morning.sound.tone(660 * (1 + k * .25), morning.sound.now + k * .08, 1.2, .05, 'sine'); }, 2800 + i * 600));
    if (best >= 95 || c.traits.length) field?.post('FIELD', c.traits.length ? 'THE STONE HAD SOMETHING IN IT.' : 'THAT ONE RINGS TRUE.'); }
  function drawGeode(c) { const sp = SPECIES.find(s => s.id === c.sp), e = 1 - Math.pow(1 - Math.min(1, t / 1.2), 3), gap = e * 74; g2.clearRect(0, 0, 340, 272);
    for (const side of [-1, 1]) { const cx = 170 + side * gap, cy = 136; g2.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, r = 84 * (1 + .09 * Math.sin(a * 6 + side) + .05 * Math.sin(a * 11)); g2[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r); } g2.closePath(); g2.fillStyle = '#5a505e'; g2.fill(); g2.strokeStyle = '#8b7f90'; g2.lineWidth = 3; g2.stroke();
      if (e > .2) { g2.save(); g2.clip(); g2.globalAlpha = Math.min(1, (e - .2) * 2); const gr = g2.createRadialGradient(cx, cy, 4, cx, cy, 70); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, sp.colour); gr.addColorStop(1, '#2a2233'); g2.fillStyle = gr; g2.beginPath(); g2.ellipse(cx, cy, 40, 66, 0, 0, 7); g2.fill();
        for (let k = 0; k < 26; k++) { const a = k * 2.4 + side, r = 20 + (k * 37 % 44), x = cx + Math.cos(a) * r * .6, y = cy + Math.sin(a) * r, h = 8 + (k % 5) * 3 + c.clarity / 14; g2.fillStyle = k % 3 ? sp.colour : '#ffffff'; g2.globalAlpha = .5 + .5 * Math.abs(Math.sin(t * 2 + k)); g2.beginPath(); g2.moveTo(x, y - h); g2.lineTo(x + 4, y); g2.lineTo(x, y + 4); g2.lineTo(x - 4, y); g2.fill(); } g2.restore(); } } }
  const dlg = document.createElement('dialog'); dlg.id = 'crystals'; document.body.append(dlg);
  function bench() { const G = gear();
    const dev = { instrument: `reach ×${G.reach.toFixed(2)} · feeds cultures ×${G.feed.toFixed(2)}`, scope: `letters +${Math.round(G.clarity)}% clearer`, receiver: `hears doors ×${G.perceive.toFixed(2)} farther · field sight ×${G.sight.toFixed(2)}` };
    dlg.innerHTML = `<h2>CRYSTALS · ${carried().length}</h2><p>${st.stored.length} stored in Zeptoverse</p>${Object.entries(DEVICES).map(([d, name]) => { const c = seated(d); return `<div class="dev"><b>${name}</b><small>${c ? SPECIES.find(s => s.id === c.sp).name + ' seated · ' : 'empty socket · '}${dev[d]}</small></div>`; }).join('')}
      <ul>${carried().length ? '' : '<li>No crystals yet. Geodes turn up where ground has been healed, and in a few other corners.</li>'}${[...carried()].reverse().map(c => { const sp = SPECIES.find(s => s.id === c.sp);
        return `<li class="c" style="--c:${sp.colour}"><b>${sp.name}${oddsOf(sp.oneIn)}</b> ${c.traits.map(id => `<span class="tr">${TRAITS.find(x => x.id === id).name}</span>`).join('')}${Object.entries(STATS).map(([k, [n]]) => `<div class="row" style="--g:${grade(c[k])[1]}"><span>${n}</span><i><b style="width:${c[k]}%"></b></i><em>${c[k]}</em></div>`).join('')}
          ${Object.entries(DEVICES).map(([d, name]) => `<button type="button" data-c="${c.id}" data-d="${d}" class="${st.seated[d] === c.id ? 'on' : ''}">${st.seated[d] === c.id ? '■' : '□'} ${name}</button>`).join('')}</li>`; }).join('')}</ul><button type="button" class="x">Close</button>`;
    dlg.querySelector('.x').onclick = () => dlg.close();
    for (const b of dlg.querySelectorAll('button[data-c]')) b.onclick = () => { const id = +b.dataset.c, d = b.dataset.d; if(!carried().some(c=>c.id===id))return; for (const k of Object.keys(st.seated)) if (st.seated[k] === id) delete st.seated[k]; if (b.classList.contains('on')) delete st.seated[d]; else st.seated[d] = id; save(); publish(); morning.sound.tone(880, morning.sound.now + .01, .2, .04, 'triangle'); bench(); };
    if (!dlg.open) dlg.showModal(); }
  const btn = document.createElement('button'); btn.id = 'crystals-btn'; btn.type = 'button'; btn.onclick = bench; const label = () => { btn.textContent = `◇ ${carried().length}`; btn.setAttribute('aria-label', `Crystals: ${carried().length}`); }; label();
  (document.getElementById('dex-btn') ?? document.getElementById('characters'))?.after(btn);
  const crack = (g, forced) => { st.taken[g.key] = g.patch ? 1 : Date.now(); const c = roll(forced); st.items.push(c); if (carried().length > 40) {const i=st.items.findIndex(x=>!st.stored.includes(x.id)&&!equipped(x.id));if(i>=0)st.items.splice(i,1);} save(); label(); reveal(c); return c; };
  morning.hooks.push(({ dist }) => { if (morning.phase !== 'limbo' || onePath()) return null; for (const g of geodes) if (ready(g) && dist(g.x, g.z) < 1.7) return { label: 'Crack the geode', run: () => crack(g) }; return null; });

  return { geodes, roll, crack, bench, gear, get items() { return st.items; }, get archiveItems(){return archiveItems();},moveArchive,state: st,
    seat(id, d) { if(!carried().some(c=>c.id===id))return; st.seated[d] = id; save(); publish(); },
    update(dt, time, quiet) { const limbo = morning.phase === 'limbo'; btn.hidden = !limbo && !st.items.length;
      for (const g of geodes) { const on = limbo && ready(g) && !onePath(); g.m.visible = g.g.visible = on; if (on && !quiet) { g.g.position.y = .36 + Math.sin(time * 2 + g.x) * .04; g.g.rotation.y = time; } }
      if (showing) { t += dt; drawGeode(showing); } if (window.MallWorldState && !window.MallWorldState.gear) publish(); } };
}
