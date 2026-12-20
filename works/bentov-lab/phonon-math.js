// The Phonon Lattice: a row of atoms, its patterns of motion, and the whole packets they hold. No DOM, no audio.
// README.md says what this leaves out.
const h = 6.62607015e-34, kB = 1.380649e-23, c = 299792458, eV = 1.602176634e-19;
// The fastest shared motion of each crystal, where neighbouring layers of atoms move opposite ways, as Raman experiments
// read it at room temperature, in waves per centimetre. Si and Ge: Parker, Feldman & Ashkin 1967. Diamond: Prawer & Nemanich 2004.
export const CRYSTALS = { diamond: { name: 'Diamond', cm: 1332 }, silicon: { name: 'Silicon', cm: 520.2 }, germanium: { name: 'Germanium', cm: 300.7 } };
export const topHz = id => CRYSTALS[id].cm * 100 * c;

/* a row of N equal atoms on equal springs, held at both ends */
export const shape = (N, k, j) => Math.sqrt(2 / (N + 1)) * Math.sin(Math.PI * k * j / (N + 1)); // pattern k = 1…N at atom j = 1…N
export const pace = (N, k) => Math.sin(Math.PI * k / (2 * (N + 1)));                            // against the crystal's fastest motion
export const pulled = (N, j, d) => Array.from({ length: N }, (_, i) => d * (i + 1 <= j ? (i + 1) / j : (N - i) / (N + 1 - j))); // one atom held aside, the rest at rest
export const split = u => u.map((_, k) => u.reduce((a, v, j) => a + v * shape(u.length, k + 1, j + 1), 0));
export const rebuild = a => a.map((_, j) => a.reduce((s, v, k) => s + v * shape(a.length, k + 1, j + 1), 0));

/* packets */
export const packetMeV = hz => h * hz / eV * 1000;
const ratio = (hz, K) => K > 0 ? h * hz / (kB * K) : Infinity;
export const packetsFromHeat = (hz, K) => { const x = ratio(hz, K); return x > 700 ? 0 : 1 / Math.expm1(x); };
// Energy a pattern takes from heat, against the equal share (kT) it would get without packets. Einstein's 1907 step.
export const heatShare = (hz, K) => { const x = ratio(hz, K); return x > 700 ? 0 : x < 1e-9 ? 1 : x / Math.expm1(x); };

/* hearing it: the true pitch, lowered by whole octaves so the crystal's fastest motion lands from 900 to 1,800 Hz */
export const octavesDown = hz => Math.floor(Math.log2(hz / 900));

/* light that leaves a packet behind, or picks one up */
export const LASER = 532; // nm
export const colorAfter = (cm, nm = LASER) => 1e7 / (1e7 / nm - cm);   // negative cm: the light gains a packet
export const shiftFrom = (seen, nm = LASER) => 1e7 / nm - 1e7 / seen;  // waves per centimetre
export const gainShare = (hz, K) => { const x = ratio(hz, K); return x > 700 ? 0 : Math.exp(-x); }; // gained against lost
export const nearest = cm => Object.keys(CRYSTALS).reduce((a, b) => Math.abs(CRYSTALS[b].cm - cm) < Math.abs(CRYSTALS[a].cm - cm) ? b : a);
