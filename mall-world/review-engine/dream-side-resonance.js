// These two activities are optional. Their gains never affect objective completion.
export const SIDE_EFFECTS = Object.freeze({
  hhkb: Object.freeze({insanity: 6, resonance: 12}),
  angelcore: Object.freeze({insanity: 8, resonance: 16}),
});
const KEY = 'mw-side-resonance-v1';

export function createSideResonance({storage, affect = () => {}} = {}) {
  let prior;
  try { prior = JSON.parse(storage?.getItem(KEY) ?? '[]'); } catch {}
  const heard = new Set(Array.isArray(prior) ? prior.filter(id => Object.hasOwn(SIDE_EFFECTS, id)) : []);
  const bonus = () => [...heard].reduce((total, id) => total + SIDE_EFFECTS[id].resonance, 0);
  return {
    get bonus() { return bonus(); },
    has: id => heard.has(id),
    claim(id) {
      if (!Object.hasOwn(SIDE_EFFECTS, id) || heard.has(id)) return null;
      heard.add(id);
      try { storage?.setItem(KEY, JSON.stringify([...heard])); } catch {}
      affect(SIDE_EFFECTS[id]);
      return SIDE_EFFECTS[id];
    },
  };
}
