// Only scene callbacks write memory. Questions are never part of the saved data.
const key = 'watch-kt-play.roam.v1';
const maxPlaces = 128, maxDetails = 6;
const clean = (value, limit) => typeof value === 'string'
  ? value.trim().replace(/\s+/g, ' ').slice(0, limit).replace(/[\uD800-\uDBFF]$/, '').trim() : '';
const note = value => clean(value, 76).replace(/[.!?]+$/u, '').replace(/[.!?]+\s+/gu, ', ');
const words = value => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const times = n => n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times';

function restore(storage) {
  try {
    const raw = storage?.getItem(key);
    if (!raw || raw.length > 150000) return [];
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const result = [];
    for (const item of data.slice(0, maxPlaces)) {
      const id = clean(item?.id, 100), label = clean(item?.label, 28);
      if (!id || !label || !Number.isSafeInteger(item.count) || item.count < 1 ||
          !Array.isArray(item.details) || result.some(p => p.id === id)) continue;
      const details = item.details.slice(0, maxDetails).map(note).filter(Boolean);
      result.push({id, label, count: item.count, details});
    }
    return result;
  } catch { return []; }
}

export function createMemory(storage) {
  let places = restore(storage), active = false;
  let first = null;
  function save() {
    try { storage?.setItem(key, JSON.stringify(places)); } catch { /* Session only. */ }
  }
  function remember(place, detail) {
    if (!detail || place.details.some(d => d.toLowerCase() === detail.toLowerCase())) return false;
    place.details.unshift(detail);
    place.details.length = Math.min(maxDetails, place.details.length);
    return true;
  }
  function visit(id, label, detail = '') {
    id = clean(id, 100);
    label = clean(label, 28);
    if (!id || !label) return '';
    first ||= label;
    const place = places.find(p => p.id === id) || {id, count: 0, details: []};
    place.label = label;
    place.count = Math.min(Number.MAX_SAFE_INTEGER, place.count + 1);
    places = [place, ...places.filter(p => p !== place)].slice(0, maxPlaces);
    active = true;
    detail = note(detail);
    remember(place, detail);
    save();
    if(place.count>1&&place.details[1]&&place.details[1]!==detail)return "I’m back at "+label+". I remember "+place.details[1]+".";
    const greeting = place.count > 1 ? `I’m back at ${label}!` : `I made it to ${label}!`;
    return detail ? greeting + ' ' + detail + '.' : greeting;
  }
  function encounter(text) {
    const detail = note(text);
    if (!active || !remember(places[0], detail)) return '';
    save();
    return `Ooh! ${detail}.`;
  }
  function answer(question) {
    const q = words(clean(question, 512));
    const [here, previous] = places;
    if (!here) return 'My travel log is empty. Pick my first stop!';
    if (/where.*(start|begin)|first stop/.test(q)) return first ? "I started at " + first + "." : "I only have my recent stops here.";
    const matches = value => words(value) && (' ' + q + ' ').includes(' ' + words(value) + ' ');
    const named = places.filter(p => matches(p.label) || matches(p.id));
    const past = /\b(previous|before|earlier|last stop|last place|last time|just visited|came from|come from)\b/.test(q);
    const spot = named[0] || (past && !/\b(here|this place)\b/.test(q) ? previous : here);
    if (/\b(next|suggest|recommend|should we go)\b/.test(q))
      return previous ? `One more lap around ${previous.label}?` : 'Pick a new spot! I’m ready to wander.';
    if (/\b(compare|difference|versus|vs|more often)\b/.test(q) || named.length > 1) {
      const a = named[0] || here, b = named[1] || (a === here ? previous : here);
      return b ? `I’ve visited ${a.label} ${times(a.count)} and ${b.label} ${times(b.count)}.`
        : 'I need another stop to compare!';
    }
    if (/\b(how many|number of) (different |distinct )?(places|locations|spots|stops)\b/.test(q))
      return `I remember ${places.length} ${places.length === 1 ? 'place' : 'places'}.`;
    if (!named.length && !past && !/what do you remember/.test(q) && /\b(remember|recall|been to|visited|tell me about) (?!here\b|this\b|lately\b|before\b|so far\b|today\b)\w+/.test(q))
      return 'I don’t recognize that stop in my travel log.';
    if (!named.length && /\b(where have|where else|been to lately|places|history|travels|been so far)\b/.test(q)) {
      const list = places.slice(/\belse\b/.test(q) ? 1 : 0, 3).map(p => p.label);
      return list.length ? 'My recent stops include ' + list.join(', ') + '.' : 'I only remember this stop so far.';
    }
    if (!spot) return 'I don’t remember another stop yet.';
    if (/\b(how many|how often|times|visits|count|revisit|again|before here|here before)\b/.test(q))
      return `I’ve visited ${spot.label} ${times(spot.count)}.`;
    if (/\b(see|saw|meet|met|encounter\w*|found|find|notice\w*|happen\w*|observ\w*|who|look like)\b/.test(q))
      return spot.details.length ? `At ${spot.label}? ${spot.details[0]}.` : `I haven’t logged any sightings at ${spot.label}.`;
    if (named.length || past || /\b(remember|recall)\b/.test(q) && /\b(here|this|what)\b/.test(q))
      return `I remember ${spot.label}! ${spot.details[0] || 'I’ve been there ' + times(spot.count)}.`;
    if (/\b(where|current|here|right now)\b/.test(q))
      return active ? `I’m at ${here.label}!` : `My last stop was ${here.label}.`;
    return 'Try me on my travels! Ask where I’ve been or what I saw.';
  }
  return {
    visit, encounter, answer,
    leave() { active = false; }, end() { active=false;first=null; },
    history: () => places.map(p => ({...p, details: [...p.details]})),
    clear() {
      first = null;
      places = [];
      active = false;
      try { storage?.removeItem(key); } catch { save(); }
    }
  };
}
