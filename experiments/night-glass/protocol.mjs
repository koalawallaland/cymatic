// Public design constants. The player chooses a fixed number of blocks up front.
export const arms = {
  intention: 'Water + intention',
  neutral: 'Plain water',
  sound: 'Sound cue',
  image: 'Visualization',
  rest: 'Usual routine'
};
export const plans = {
  glass: { label: 'Blind water pair', helper: true, arms: ['intention', 'neutral'] },
  five: { label: 'Five with a helper', helper: true, arms: Object.keys(arms) },
  solo: { label: 'Five on your own', helper: false, arms: Object.keys(arms) }
};

// Discard the short final interval so each index has the same probability.
function draw(size) {
  const range = 2 ** 32;
  const limit = range - range % size;
  const word = new Uint32Array(1);
  do { globalThis.crypto.getRandomValues(word); } while (word[0] >= limit);
  return word[0] % size;
}

export function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = draw(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const water = arm => arm === 'intention' || arm === 'neutral';

export function allocate(planKey, blocks) {
  if (!Object.hasOwn(plans, planKey) || !Number.isSafeInteger(blocks) || blocks < 1) {
    throw new RangeError('Choose an available plan and a positive whole number of blocks.');
  }
  const plan = plans[planKey];
  const trials = [];
  for (let block = 1; block <= blocks; block++) {
    for (const arm of shuffle(plan.arms)) {
      // The helper sees only the target. The participant sees only the cup.
      let target = null, cup = null;
      if (plan.helper && water(arm)) {
        target = draw(2) ? 'A' : 'B';
        cup = arm === 'intention' ? target : (target === 'A' ? 'B' : 'A');
      }
      trials.push({ block, arm, target, cup });
    }
  }
  return trials;
}

// Sum both tails of Binomial(wins + losses, 1/2). Scale by the middle
// coefficient to avoid huge factorials and count the midpoint only once.
function signTest(wins, losses) {
  const n = wins + losses;
  const edge = Math.min(wins, losses);
  let weight = 1, total = 0, tail = 0;
  for (let k = Math.floor(n / 2); k >= 0; k--) {
    const mass = k * 2 === n ? weight : 2 * weight;
    total += mass;
    if (k <= edge) tail += mass;
    weight *= k / (n - k + 1);
  }
  return tail / total;
}

export function analyze(trials) {
  const byArm = {};
  const blocks = new Map();
  let guesses = 0, correct = 0;
  for (const { block, arm, score, target, cup, guess } of trials) {
    if (!Object.hasOwn(arms, arm) || (score != null && score !== 0 && score !== 1)) {
      throw new RangeError('Invalid routine or result.');
    }
    const counts = byArm[arm] ??= { n: 0, hits: 0, missing: 0 };
    if (score == null) {
      counts.missing++;
      continue;
    }
    counts.n++;
    counts.hits += score;
    if (!water(arm)) continue;
    if (target && cup && water(guess)) {
      guesses++;
      if (arm === guess) correct++;
    }
    if (!blocks.has(block)) blocks.set(block, {});
    const pair = blocks.get(block);
    if (arm in pair) throw new RangeError('Repeated water result in one block.');
    pair[arm] = score;
  }

  let wins = 0, losses = 0, ties = 0;
  for (const { intention, neutral } of blocks.values()) {
    if (intention == null || neutral == null) continue;
    if (intention > neutral) wins++;
    else if (intention < neutral) losses++;
    else ties++;
  }
  const pairs = wins + losses + ties;
  return {
    byArm, pairs, wins, losses, ties, guesses, correct,
    delta: pairs ? (wins - losses) / pairs : null,
    p: pairs ? signTest(wins, losses) : null
  };
}
