// dream-modes.js — the game cycles between the 3D world and the 8-bit dream (KT, 2 Dec 2026).
// North-star rule: listening has a cost. 3D is the world as it appears; when you listen, tune, heal or are noticed,
// the picture collapses to 8-bit for a few seconds and then comes back. Healing the ground brings the 3D back at once.
// This module owns: the mode director (Cycle / 3D / 8-bit), the glitch between modes, the objective card, and the
// interaction polish (a keycap on the use prompt and a reticle that wakes when something can be used).
// Wording marked [ph] is Claude's placeholder for Astra.
const n = v => (v == null ? 0 : typeof v === 'object' ? (v.size ?? v.length ?? Object.keys(v).length) : +v || 0);
const MODES = ['cycle', '3d', '8bit'], LABEL = { cycle: 'Cycle', '3d': '3D', '8bit': '8-bit' };

export const OBJECTIVES = {   // Chapter I lines are Astra's final copy (3 Dec 2026); the rest are still [ph]
  day: 'Boba first. Then coffee. Then everything else.',
  event: 'Stay low. I can still hear something.',
  contact: 'Three notes. Find the one underneath them.',
  parts: 'The machines do not give you what you want first. Pull all three.',
  wire: 'Wire the car in through its small battery.',
  powered: 'One lamp is enough. Read the card on your Pomera.',
  ground: 'Play it back. Hold the ground steady.',
  tooth: 'The tooth is silent until the ground is healed. Fit the receiver to it.',
  door: 'Find the door that is not on the atlas. Play the tooth\'s signature.',
  chamber: 'Chamber 019. Read all five teeth.',
  done: 'Teeth do not grant access. Keep listening.',
  lift: "There's a second lift outside my building. It wasn't there this morning.",
  listen: 'Something under the pavement is humming.',
  answer: 'Answer the telephone.',
  familiar: 'Find a familiar place.',
};

// The morning after Astra's first line: what is left, in the order the place offers it. [ph] for Astra.
// drones (chapter-drones.js readDrones): with it, the Event comes as soon as the scout is built. Email, the news and the rest of the desk are there if she wants them.
export function dayObjective(done = [], drones = null, walking = 0) {   // walking: morning.walkStage, 1 on the way out, 2 on the way home
  // KT, 21 Dec: before Boba's walk, the four small things she does every morning. [ph] for Astra
  const wake = [['radio', 'radio on'], ['purifier', 'water'], ['garden', 'garden'], ['shoes', 'shoes']].filter(([id]) => !done.includes(id)).map(([, name]) => name);
  if (!done.includes('door') && wake.length) return 'Morning. ' + wake.join(', ').replace(/^./, c => c.toUpperCase()) + '. Then Boba.';
  if (!done.includes('door') && walking && drones) return +walking === 2 ? drones.trays < 3 ? `Take Boba home. The other trays are on the way (${drones.trays}/3).` : 'You have all three trays. Take Boba home.' : drones.trays < 3 ? `Follow Boba. He smells drone parts (${drones.trays}/3).` : 'Walk Boba. He has a hedge to check.';   // [ph] KT, 24 Dec: the walk is for the parts
  if (!done.includes('door') || !done.includes('kettle')) return done.includes('door') ? 'Coffee. Then everything else.' : OBJECTIVES.day;
  if (drones) {   // [ph] lines for Astra
    if (drones.trays < 3) return `Boba found drone parts by the kerb downstairs, in three trays. Bring them up and check the radars and flight logs (${drones.trays}/3).`;
    if (!drones.built) return 'Sit down at your desk, open Eyes Above and build the scout.';
    return 'It works. Every motor hums.';   // KT, 25 Dec: the drone is the last thing she finishes before the Event
  }
  const desk = [['pc', 'email'], ['speaker', 'a playlist'], ['news', 'the news'], ['sculpts', 'your sculpts']].filter(([id]) => !done.includes(id)).map(([, name]) => name);
  if (desk.length) return 'At your desk: ' + desk.join(', ') + '.';
  if (!done.includes('stove')) return 'Breakfast. Egg in a hole.';
  return done.includes('eat') ? '' : 'Eat at your desk.';
}

// null leaves the current quest objective alone; an empty string deliberately hides it.
// `far` is true when the player is a long way from KT's street (a reload in the atrium, say), where both lines below point.
// route: the Chapter I car route (chapter-demo.js) — 'none' before the drive, 'complete' once the atrium return is saved; undefined (tests, preview) keeps the elevator-only order.
export function descentObjective({ phase, preview, room, falling, arrived, next, quiet, step, healed, ringing, far = false, touch = false, route, atrium = false, drones = null }) {
  if (preview || phase !== 'limbo') return null;
  if (room === 'cab') return falling ? '' : 'Take your hands off the controls. Stand still for five seconds. Don’t press a floor button.';
  if (room === 'lower' && ringing) return OBJECTIVES.answer;
  if (room && room !== 'cab' && next) return OBJECTIVES.familiar;   // Continue leaves you on the lower floor (Astra's line, 6 Dec)
  if (drones && step === 'contact' && quiet && !room && !next && !arrived) return `${OBJECTIVES.contact} The radio on your desk is still on.`;   // [ph] the line said what, not where
  if (room || !quiet || next || arrived || step === 'contact') return null;
  if (route === 'complete' && atrium) return 'At the back of the atrium an elevator shows ▼ 1. Call it, then ride down.';   // [ph]
  const map = touch ? 'Tap ☰, then Map' : 'Press M for the map';
  if (drones && step === 'parts') return `${OBJECTIVES.parts} The capsule machines are in Tokyo, the Hotel and Sunset Terminal. ${map}.`;   // [ph]
  if (far) return `Home is a long way from here. ${touch ? 'Tap ☰, then Map,' : 'Press M for the map'} and choose Koalawallaland · My place.`;   // [ph]
  if (drones && step === 'wire') return `${OBJECTIVES.wire} It is parked on Wilshire, beside your building.`;   // [ph]
  if (drones && route === 'none' && step === 'powered' && !healed) {   // [ph] the scout finds the way before you drive it
    if (!drones.flown) return 'The lights are holding. From the west window, fly the scout.';
    if (!drones.relay) return 'The lights are holding. From the west window, send the scout over the dark street.';
    return 'The scout found something at the mall before its feed went black. Sonny is waiting by the car on Wilshire. Drive there together.';
  }
  if (route === 'none' && (healed || step === 'powered')) return 'The lights are holding. Take the car parked on Wilshire, beside your building, and drive to the mall.';   // [ph]
  if (healed) return 'Go back to your front door. Use the elevator beside it with the amber arrow.';
  return 'Outside your building, find the glowing patch by the kerb. Use it, then open the ♪ instrument and tune the ground.';
}

// Chapter I is still being played: side-quest counters stay folded away so the one objective has the screen (release gate item 3).
// Nothing is removed: the quest log (Q) and ☰ still show them, and they come back once Continue has led you up off the lower floor.
export const chapterOne = ({ phase, quiet, next, room = '', preview = false, away = false }) => phase === 'limbo' && !!quiet && (!next || !!room) && !preview && !away;

const quietPath = () => document.body.classList.contains('mw-quiet');
// Where the player is on the Chapter I car route; read straight from its save so this module needs no import of the route page.
const routeBeat = () => { try { const v = JSON.parse(localStorage.getItem('mw-chapter-demo-v1')); return v?.v === 1 ? (v.beat === 'complete' ? 'complete' : 'going') : 'none'; } catch { return 'none'; } };
// The lobby and the roof are their own scenes far off in the world, but they are KT's building: she is home already.
export const sameBuilding = p => (Math.abs(p.x - 1300) < 6 && Math.abs(p.z - 40) < 8) || (Math.abs(p.x - 1460) < 11 && Math.abs(p.z - 320) < 13);
export function mountModes({ port, morning, field, bloom, dentition, workshop, mobile, depths = null, player = null, drones = null, family = () => null, signal = () => null }) {
  const $ = id => document.getElementById(id);
  const css = document.createElement('style');
  css.textContent = `#objective{position:fixed;z-index:4;top:62px;left:50%;transform:translateX(-50%);width:min(400px,44vw);text-align:center;padding:8px 11px;border-radius:8px;background:#14101cd9;border:1px solid #d9bfe6aa;color:#f4ecfb;font:13px/1.4 Georgia,serif;pointer-events:none}
  #objective small{display:flex;justify-content:center;gap:12px;font:10px ui-monospace,Menlo,monospace;letter-spacing:.14em;color:#eba9d0;margin-bottom:3px}#objective[hidden]{display:none}
  #reticle{position:fixed;z-index:5;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#f4ecfb99;pointer-events:none;transition:transform .15s,background .15s,box-shadow .15s}
  #reticle.live{transform:scale(2.6);background:#eba9d0;box-shadow:0 0 0 2px #f4ecfb,0 0 14px #eba9d0}
  body.third-person #reticle{display:none}
  #use kbd{display:inline-block;min-width:22px;margin-right:9px;padding:2px 5px;border-radius:5px;background:#f4ecfb;color:#241c2e;font:700 12px ui-monospace,Menlo,monospace;text-align:center;box-shadow:0 2px 0 #b9a6d6}
  @media (pointer:coarse){#use kbd{display:none}}
  #use:not([hidden]){border-color:#eba9d0;box-shadow:0 0 18px #eba9d066}
  body.mode-glitch #view canvas{animation:modeglitch .5s steps(5) 1}
  @keyframes modeglitch{0%{filter:contrast(1.7) hue-rotate(40deg);transform:translateX(-6px)}25%{filter:invert(.18) saturate(2.4);transform:translateX(7px) scaleY(1.02)}50%{filter:contrast(2) hue-rotate(-60deg);transform:translateX(-3px)}75%{filter:saturate(0);transform:translateX(4px)}100%{filter:none;transform:none}}
  @media (prefers-reduced-motion:reduce){body.mode-glitch #view canvas{animation:none}#use kbd{animation:none}}
  @media (pointer:coarse){#objective{top:104px;width:min(210px,42vw);font-size:11px}}`;
  document.head.append(css);

  const card = document.createElement('div'); card.id = 'objective'; card.setAttribute('role', 'status'); card.innerHTML = '<small><span>NEXT</span><span id="obj-mode"></span></small><span id="obj-text"></span>'; document.body.append(card);
  const reticle = document.createElement('div'); reticle.id = 'reticle'; reticle.setAttribute('aria-hidden', 'true'); document.body.append(reticle);
  const objText = $('obj-text'), objMode = $('obj-mode');

  // ---- Setting: Cycle / 3D / 8-bit, on the intro card and on P ----
  const pixelBox = $('pixel'); pixelBox?.closest('label')?.setAttribute('hidden', '');
  let setting = 'cycle'; try { const s = localStorage.getItem('mw-mode'); if (MODES.includes(s)) setting = s; } catch {}
  const label = document.createElement('label'), select = document.createElement('select'); select.id = 'mode-setting'; select.setAttribute('aria-label', 'Look');
  for (const m of MODES) select.add(new Option(LABEL[m], m)); select.value = setting; label.append('Look ', select); ($('drones')?.closest('label') ?? $('dream-quiet')?.closest('label'))?.after(label);
  const save = () => { try { localStorage.setItem('mw-mode', setting); } catch {} };
  select.onchange = () => { setting = select.value; save(); };
  addEventListener('keydown', e => {
    if (e.code !== 'KeyP' || e.repeat || e.target.matches?.('input,textarea,select') || document.querySelector('dialog[open]')) return;
    e.stopImmediatePropagation(); setting = MODES[(MODES.indexOf(setting) + 1) % MODES.length]; select.value = setting; save(); morning.say('Look · ' + LABEL[setting], 2.5);
  }, true);

  // ---- The director ----
  const reduced = () => $('dream-quiet')?.checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pixelOn = !!pixelBox?.checked, holdUntil = 0, restoreUntil = 0;
  const seen = { phase: morning.phase, step: morning.step, healed: n(bloom.healed), key: n(dentition.key), door: n(dentition.door), heard: n(dentition.heard), built: n(workshop.built), slipping: !!field.slipping };
  const hold = (secs, why) => { if (performance.now() < restoreUntil) return; holdUntil = Math.max(holdUntil, performance.now() + secs * 1000); };
  addEventListener('mallworld:note', () => hold(5));
  const apply = on => {
    if (on === pixelOn) return; pixelOn = on;
    if (pixelBox) { pixelBox.checked = on; pixelBox.dispatchEvent(new Event('change')); }
    if (!reduced()&&!document.body.classList.contains('mw-refuge')) { document.body.classList.add('mode-glitch'); setTimeout(() => document.body.classList.remove('mode-glitch'), 520); }
    try { if(document.body.classList.contains('mw-refuge'))return;const s = morning.sound; s.tone(on ? 439 : 110, s.now + .001, .22, .05, 'square'); s.tone(on ? 110 : 439, s.now + .08, .22, .04, 'square'); } catch {}
  };

  const where = () => ($('zone')?.textContent || '');
  const objective = () => {
    const ph = morning.phase, st = morning.step;
    if(document.body.classList.contains('mw-refuge'))return 'Rest. Store what you found. Return when you are ready.';
    if (ph === 'day') return dayObjective(morning.done, drones?.(), morning.walkStage); if (ph === 'event') return OBJECTIVES.event;
    const together = ph === 'limbo' && !window.MallWorldPreview && family()?.objective(); if (together) return together;   // Sonny, breakfast and the decks, before the radio
    const below = ph === 'limbo' && !window.MallWorldPreview && !depths?.where?.() && signal()?.objective(); if (below) return below;   // Chapter I, under the mall
    const use = $('use');
    if (use && !use.hidden && use.dataset.action === 'Drive to the mall') return 'Sonny’s ready. Take the car to the mall.';
    const descent = depths && descentObjective({ phase: ph, preview: !!window.MallWorldPreview, room: depths.where(), falling: depths.falling,
      arrived: depths.arrived, next: depths.next, quiet: quietPath(), step: st, healed: n(bloom.healed), ringing: !!depths.heard,
      far: !!player && !sameBuilding(player.pos) && player.pos.x > -8000 && Math.hypot(player.pos.x - 870, player.pos.z - 6) > 90, touch: !!mobile,
      route: routeBeat(), drones: drones?.(), atrium: !!player && Math.hypot(player.pos.x + 3, player.pos.z - 23.3) < 32 });
    if (descent != null) return descent;
    if (n(dentition.heard) >= 5) return OBJECTIVES.done; if (/019/.test(where())) return OBJECTIVES.chamber;
    if (n(dentition.door)) return OBJECTIVES.chamber; if (n(dentition.key)) return OBJECTIVES.door;
    if (quietPath()) { const w = depths?.where?.() ?? ''; if (w) return '';                                   // down there, nothing tells you what to do
      if (ph === 'limbo' && st !== 'contact' && !depths?.next) return depths?.arrived ? '' : n(bloom.healed) ? OBJECTIVES.lift : OBJECTIVES.listen; }   // capsules, the car, the workshop and Chamber 019 are later chapters
    if (n(workshop.built)) return n(bloom.healed) ? OBJECTIVES.tooth : OBJECTIVES.ground;
    return OBJECTIVES[st] ?? OBJECTIVES.contact;
  };

  return {
    get setting() { return setting; }, get pixel() { return pixelOn; }, get amount() { return port.pixel?.amount ?? (pixelOn ? 1 : 0); }, hold, objective,
    update(active) {
      if (!active) return;
      const now = performance.now(), ph = morning.phase;
      // Beats: each one is a listening moment, so the picture collapses for a while.
      if (ph !== seen.phase) { if (ph === 'limbo') hold(18); seen.phase = ph; }
      if (morning.step !== seen.step) { hold(6); seen.step = morning.step; }
      const heard = n(dentition.heard), door = n(dentition.door), key = n(dentition.key), built = n(workshop.built), healed = n(bloom.healed), slipping = !!field.slipping;
      if (heard !== seen.heard || door !== seen.door || key !== seen.key || built !== seen.built) { hold(9); Object.assign(seen, { heard, door, key, built }); }
      if (slipping) hold(1);
      if (healed > seen.healed) { restoreUntil = now + 20000; holdUntil = 0; }   // healed ground can be seen again, properly
      seen.healed = healed; seen.slipping = slipping;
      const inChamber = /019/.test(where());
      let want = setting === '8bit' ? true : setting === '3d' ? false : (now < holdUntil || inChamber), amt = want ? 1 : 0;
      // Chapter I (Astra, 2 Dec 2026): "3D is the world as it exists. 8-bit is the world as it is remembered. Sometimes,
      // memory contains places that reality doesn't." Story events decide the look here, not elapsed seconds.
      if (setting === 'cycle' && depths && quietPath() && !depths.next) {
        const w = depths.where();
        if (ph === 'day') amt = 0;                                                                   // the ordinary morning
        else if (ph === 'event') amt = reduced() ? 0 : (Math.sin(Math.floor(now / 90) * 12.9898) * 43758.5453 % 1 + 1) % 1 < .16 ? 1 : 0;   // the picture breaks up in flashes
        else if (inChamber) amt = 1;
        else if (w === 'cab') amt = depths.falling ? Math.min(1, depths.falling / 5.5) : 0;          // the loops are real; the descent is where it gives way
        else if (w === 'top') amt = 0;                                                               // the exit hall: abrupt, too crisp
        else if (w === 'lower') amt = 1;                                                             // the floor between floors is a remembered place
        else if (healed >= 1) amt = 0;                                                               // held ground can be seen properly
        else amt = 1 - Math.max(0, ...(bloom.patches ?? []).map(q => q.p || 0));                     // limbo is remembered until the ground resolves it
        want = amt >= .5;
      }
      if(document.body.classList.contains('mw-refuge')&&setting==='cycle'){want=false;amt=0;}
      apply(want);
      if (port.pixel) { port.pixel.amount = amt; port.pixel.enabled = amt > 0; document.body.classList.toggle('pixel-dream', amt > 0); }
      const cl = document.body.classList;
      cl.toggle('mw-chapter', !!depths && chapterOne({ phase: ph, quiet: quietPath(), next: depths.next, room: depths.where(), preview: !!window.MallWorldPreview, away: cl.contains('mw-refuge') || cl.contains('mw-aquarium') }));
      if (depths?.heard && $('vn')) $('vn').hidden = true;   // a leftover dialogue box never covers the ringing telephone
      const text = objective(); if (objText.textContent !== text) objText.textContent = text; card.hidden = !text;
      const m = setting === 'cycle' ? (pixelOn ? 'CYCLE · 8-BIT' : 'CYCLE · 3D') : LABEL[setting].toUpperCase(); if (objMode.textContent !== m) objMode.textContent = m;
      const use = $('use'); reticle.classList.toggle('live', !!use && !use.hidden);
    },
  };
}
