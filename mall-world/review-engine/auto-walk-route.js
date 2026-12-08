// Where guided Auto-walk takes KT next, as a pure function of the game's state (so node can test it).
// It only ever walks to a spot: every choice is still a Use press. It knows the morning (Boba's walk included) and the
// quiet path through limbo. It says nothing below the street elevator: down there, nothing tells you what to do.
// The condo, the lobby and the street are separate places joined by doors, so a goal in another place routes to its door.
const CX = 870;
export const SPOTS = Object.freeze({
  doorIn: [CX - 4, 4.3], doorOut: [CX - 4, 6.1], lobbyOut: [1300, 45.1], lobbyUp: [1300, 35.3], turn: [CX + 16, 7.5],
  kettle: [CX - 1.5, -3.9], desk: [CX + 4.6, 3.0], stove: [CX - 4, -3.9], radio: [CX + 3.6, 3.0], lift: [870.5, 6.35],
});
const DESK = new Set(['pc', 'speaker', 'news', 'sculpts', 'eat']);
const spot = (p, label, r = .6) => ({ x: p[0], z: p[1], r, label });

export function placeOf({ x, z, home, lobby }) {
  if (lobby) return 'lobby'; if (home) return 'home';
  return x > CX - 80 && x < CX + 80 && z > -40 && z < 60 ? 'street' : '';
}
// A goal in place `want`, reached from wherever KT is now.
function via(where, want, goal) {
  if (!where) return null; if (where === want) return goal;
  if (where === 'lobby') return want === 'home' ? spot(SPOTS.lobbyUp, 'the lift') : spot(SPOTS.lobbyOut, 'the glass doors');
  if (where === 'home') return spot(SPOTS.doorIn, 'the front door');
  return spot(SPOTS.doorOut, 'the front door');                                     // street → lobby → home
}
export function nextSpot(s) {
  const where = placeOf(s);
  if (s.phase === 'day') {
    if (s.walk === 1) return via(where, 'street', spot(SPOTS.turn, 'the end of the block', .9));   // past the hedge: Boba leads
    if (s.walk === 2) return via(where, 'street', spot(SPOTS.doorOut, 'home'));
    const open = (s.tasks || []).filter(t => !t.done && t.ready).map(t => t.id);
    if (open.includes('door')) return via(where, 'home', spot(SPOTS.doorIn, 'Boba, by the door'));
    if (open.includes('kettle')) return via(where, 'home', spot(SPOTS.kettle, 'the kettle'));
    if (open.some(id => DESK.has(id) && id !== 'eat')) return s.seated ? null : via(where, 'home', spot(SPOTS.desk, 'the desk'));
    if (open.includes('stove')) return via(where, 'home', spot(SPOTS.stove, 'the stove'));
    if (open.includes('eat')) return s.seated ? null : via(where, 'home', spot(SPOTS.desk, 'the desk'));
    return null;
  }
  if (s.phase !== 'limbo' || s.alertOpen || s.depth || s.next || s.arrived) return null;
  if (s.step === 'contact') return via(where, 'home', spot(SPOTS.radio, 'the radio'));
  if (!s.quiet) return null;                                                            // the full-controls path keeps plain Auto-walk
  if (s.healed) return s.doorShown ? via(where, 'street', spot(SPOTS.lift, 'the amber elevator')) : null;
  return s.patch ? via(where, 'street', spot(s.patch, 'the glowing patch', 1.6)) : null;
}
