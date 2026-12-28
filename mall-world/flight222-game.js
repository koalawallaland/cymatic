// flight222-game.js: the play on Flight 222. Gusts knock one wing or the other; you help the network catch that side.
// need: seconds of holding it takes. alone: how long the network takes with no help at all, so nobody can lose or get stuck.
// Each gust needs less of you than the last, and the final one needs nothing: by then it can fly.
// Side +1 is the pilot's left wing, which is also the left of the picture when you look from behind the plane.
export const GUSTS = [{ side: 1, need: 1.7, alone: 12 }, { side: -1, need: 1.2, alone: 9 }, { side: 1, need: .8, alone: 6 }, { side: -1, need: .45, alone: 4 }, { side: 1, need: 0, alone: 1.5 }];
export const REST = [1.2, 2.6, 2.6, 2.6, 2.4], TAP = .28;
export function makeCatch() {
  let i = 0, rest = REST[0], left = 0, up = false, extra = 0; const s = {
    done: false, caught: 0, wrong: 0,
    get i() { return i; }, get side() { return up ? GUSTS[i].side : 0; }, get left() { return up ? left : 0; }, get need() { return up ? GUSTS[i].need : 0; },
    tap(side) { if (!up) return false; if (side !== GUSTS[i].side) { s.wrong++; return false; } extra += TAP; return true; },
    step(dt, hold = 0) {
      const out = []; if (s.done) return out;
      if (!up) { if ((rest -= dt) <= 0) { up = true; left = 1; extra = 0; out.push('gust'); } return out; }
      const g = GUSTS[i], help = (hold === g.side ? dt : 0) + extra; extra = 0; left -= dt / g.alone + (g.need ? help / g.need : 0);
      if (left <= 0) { left = 0; up = false; s.caught++; out.push('caught'); if (++i >= GUSTS.length) { i = GUSTS.length - 1; s.done = true; out.push('done'); } else rest = REST[i]; }
      return out;
    } }; return s;
}
