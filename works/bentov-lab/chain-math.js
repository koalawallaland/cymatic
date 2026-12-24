// The Doubling Chain: chapter 30 of Cleary's Flower Ornament Scripture as a list of exponents, remainders, loops, peaks and beats. No DOM.
// Line n is the exponent after n squarings, starting from 10. The digits, commas and all, are as they stand in two web copies that share the same typos
// (universalbuddhism.com and neozen888.wordpress.com, read 24 Dec 2026). The printed book has not been checked.
export const PRINTED = `10 20 40 80 160 320 640 1,280 2,560 5,120 10,240 20,480 40,960 81,920 163,840 327,680 655,360 1,311,720 2,623,540 5,247,080 10,494,160 20,988,320 41,976,640 83,953,280 167,906,560 335,813,120 671,626,240 1,343,252,480 2,686,504,960 5,373,009,920 10,746,019,840 21,492,039,680 42,984,079,360 85,968,158,720 171,936,317,440 343,872,634,880 687,745,269,760 1,375,490,539,520 2,750,981,079,040 5,501,962,158,080 11,003,924,316,160 22,007,848,632,320 44,015,697,264,640 88,031,394,529,280 176,062,789,058,560 352,125,578,117,120 704,251,156,234,240 1,408,502,302,468,480 2,817,004,604,936,960 5,634,009,209,893,920 11,268,018,419,747,840 22,536,036,839,495,680 45,072,073,678,991,360 90,144,147,357,982,720 180,288,294,715,965,440 360,576,589,431,930,880 721,153,178,863,861,760 1,442,306,357,727,723,520 2,884,612,715,455,447,040 5,769,225,430,910,894,080 11,538,450,861,821,788,160 23,076,901,773,643,576,320 46,153,803,447,287,152,640 92,307,606,894,574,305,280 184,615,213,789,148,610,560 369,230,427,578,297,221,120 738,460,895,156,594,442,240 1,476,921,790,313,188,884,480 2,953,843,580,626,377,768,960 5,907,687,161,252,755,537,920 11,815,374,322,505,511,065,840 23,630,748,645,011,022,131,680 42,261,497,290,022,044,263,360 94,522,994,580,044,088,526,720 189,045,989,160,088,177,053,520 378,091,978,320,176,354,107,040 756,183,956,640,352,708,214,080 1,512,367,913,280,705,416,428,160 3,024,735,826,561,410,832,856,220 6,049,71,653,122,821,665,712,640 12,98,943,306,245,643,331,425,280 24,197,886,612,491,286,462,850,560 48,395,773,224,982,672,925,701,120 96,791,546,449,965,145,831,402,340 193,583,092,899,930,291,662,804,480 387,166,185,799,860,583,325,608,960 774,332,371,599,721,166,651,217,920 1,548,664,743,199,442,333,302,635,840 3,097,329,486,398,884,666,605,271,680 6,194,658,972,797,769,333,210,543,360 12,389,317,945,595,538,666,421,086,720 24,778,635,891,191,077,332,842,173,440 49,557,271,782,382,154,665,686,346,880 99,114,543,564,764,309,331,372,693,760 198,229,087,129,528,618,662,745,387,520 396,458,174,259,057,237,325,490,775,040 792,916,348,518,114,474,650,981,550,080 1,585,832,697,036,228,949,301,963,100,160 3,171,665,394,072,457,898,603,926,200,320 6,343,330,788,144,915,797,207,852,400,640 12,686,661,576,289,831,594,415,704,801,280 25,373,323,152,579,663,188,831,409,602,560 50,746,646,305,159,326,377,662,819,205,120 101,493,292,610,318,652,755,325,638,410,240`.split(' ');
export const LINES = PRINTED.length, MOD = 108;
const big = s => BigInt(String(s).replaceAll(',', ''));
export const commas = v => { const s = String(v), neg = s[0] === '-'; return (neg ? '−' : '') + s.slice(neg ? 1 : 0).replace(/\B(?=(\d{3})+$)/g, ','); };

// The four chains on offer. `mine` is {line, add, mend}: add a number at one line, and maybe put it right on the next.
export function chain(kind, mine = {}) {
  if (kind === 'printed') return PRINTED.map(big);
  const at = kind === 'one' ? 18 : kind === 'mine' ? mine.line : 0, add = BigInt(kind === 'one' ? 1000 : mine.add ?? 0), out = [10n];
  for (let n = 2; n <= LINES; n++) { let v = out[n - 2] * 2n; if (n === at) v += add; if (kind === 'mine' && mine.mend && n === at + 1) v -= add * 2n; out.push(v); }
  return out;
}
export const rest = (v, m = MOD) => Number(((v % BigInt(m)) + BigInt(m)) % BigInt(m));
export const rootOf = v => Number(v % 9n) || 9; // add the digits until one is left
// How many doublings until a remainder comes round again, once it has settled.
export function loop(v, m = MOD) { const seen = new Map(); let x = rest(BigInt(v), m), i = 0; while (!seen.has(x)) { seen.set(x, i++); x = x * 2 % m; } return i - seen.get(x); }

// Lines that aren't twice the line before, sorted by what the next line did with them. `base` is the number the writer was really doubling:
// the printed one, unless the line after shows the right one was used. Lines 79 to 81 and 84 are corrupted next to each other, so they are restored by hand.
const RESTORED = new Map([[79, '3024735826561410832856320'], [80, '6049471653122821665712640'], [81, '12098943306245643331425280'], [84, '96791546449965145831402240']].map(([l, v]) => [l, BigInt(v)]));
export function slips(c) {
  const known = c ? new Map() : RESTORED, out = []; c ??= PRINTED.map(big); let base = c[0];
  for (let i = 1; i < c.length; i++) {
    const line = i + 1, want = base * 2n, got = c[i], next = known.get(line) ?? (got !== want && i + 1 < c.length && c[i + 1] === want * 2n ? want : got);
    if (got !== want) out.push({ line, got, want, off: got - want, kind: next === want ? String(got).length < String(want).length || PRINTED[i].split(',').slice(1).some(g => g.length < 3) && known.has(line) ? 'lost digit' : 'one line' : next === got ? 'carried' : 'both' });
    else if (got !== c[i - 1] * 2n) out.push({ line, got, want, off: 0n, kind: 'mended' });
    base = next;
  }
  return out;
}

/* the prism ---------------------------------------------------------------- */
// Strength of each repeat rate in a loop of numbers, strongest = 1. Index k is k cycles per loop; the average is left out.
export function peaks(a) { const n = a.length, p = Array.from({ length: n - 1 }, (_, j) => { let re = 0, im = 0; a.forEach((v, i) => { const t = 2 * Math.PI * (j + 1) * i / n; re += v * Math.cos(t); im -= v * Math.sin(t); }); return re * re + im * im; }), m = Math.max(...p); return p.map(v => m > 1e-9 ? v / m : 0); }
export const SIX = [60, 12, 24, 48, 96, 84], DRAWN = [1, .72, .48, .72, 1]; // DRAWN: read off the chart in the slides

/* the breath --------------------------------------------------------------- */
export const breath = gap => ({ swell: 1 / gap, first: 1 / (2 * gap), between: 1 / gap });
export const loudness = (gap, t) => Math.abs(Math.cos(Math.PI * gap * t));
