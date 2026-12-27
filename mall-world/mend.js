// mend.js — a vertex whose normal has no length lights as "not a number", and the glow then spreads that over the whole
// picture: a black screen at some angles (found on VenusFort's canal, 26 Dec 2026). Give those vertices a plain "up".
export function mend(g) {
  const n = g?.attributes?.normal; if (!n) return g;
  for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 1e-4)) n.setXYZ(i, 0, 1, 0);
  return g;
}
