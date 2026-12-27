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
