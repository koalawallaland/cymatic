// The real-map districts: which places there are, how a district file decodes, and what the player has found.
// No three.js here, so node tests can run it. The files themselves come from tools/osm_district.py (OpenStreetMap, ODbL)
// with USGS aerials (public domain) under the US places and public art from OSM and Wikidata.

export const REGIONS = {
  'Bay Area': ['hillsdale'],
  'Los Angeles': ['beverly-hills'],
  'Mojave': ['helendale', 'george-afb', 'edwards-afb', 'plant-42'],
  'San Diego': ['san-diego-downtown', 'mission-beach', 'poway', 'chula-vista', 'sweetwater', 'camp-pendleton'],
  'Tokyo': ['shibuya', 'harajuku', 'shimokitazawa', 'akihabara', 'roppongi-hills'],
  'Osaka': ['osaka-namba', 'osaka-umeda'],
  'Nagasaki': ['nagasaki-central', 'nagasaki-peace'],
  'Taiwan': ['ximending', 'taipei-101', 'jiufen'],
  'Elsewhere': ['backrooms'],
};
// Short notes shown on the district card. Facts only; the game's story stays out of them.
export const NOTES = {
  'hillsdale': 'The Receiving Level: a CIA STARGATE target under a San Mateo mall.',
  'beverly-hills': 'Rodeo Drive, the civic center and the sculpture along Santa Monica Boulevard.',
  'helendale': 'A Mojave Desert town on old Route 66.',
  'george-afb': 'Former George Air Force Base, Victorville, closed in 1992; now Southern California Logistics Airport.',
  'edwards-afb': 'Edwards Air Force Base, where the US Air Force flight-tests its aircraft.',
  'plant-42': 'Air Force Plant 42, Palmdale, where stealth aircraft were built.',
  'san-diego-downtown': 'The Gaslamp Quarter, the waterfront and downtown towers.',
  'mission-beach': 'The boardwalk between Mission Bay and the Pacific.',
  'poway': 'An inland San Diego County city in the hills.',
  'chula-vista': 'Chula Vista\'s bayfront, downtown and the Sweetwater Marsh.',
  'sweetwater': 'Sweetwater Reservoir and the town of Bonita, east of Chula Vista.',
  'camp-pendleton': 'Camp Pendleton\'s Mainside area and Oceanside harbor.',
  'shibuya': 'The Scramble crossing, Center Gai and the station.',
  'harajuku': 'Takeshita Street, Omotesando and the edge of Meiji Shrine.',
  'shimokitazawa': 'Small streets of vintage shops, live houses and cafés.',
  'akihabara': 'Electric Town: electronics, games and anime.',
  'roppongi-hills': 'Mori Tower and its public art, including Louise Bourgeois\'s Maman.',
  'osaka-namba': 'Dotonbori canal and Namba\'s lights.',
  'osaka-umeda': 'Umeda\'s stations, towers and the Umeda Sky Building.',
  'nagasaki-central': 'The harbour, Dejima and the city centre.',
  'nagasaki-peace': 'Peace Park and the hypocenter of the 9 August 1945 atomic bombing.',
  'ximending': 'Taipei\'s pedestrian shopping district and the Red House.',
  'taipei-101': 'Xinyi district around Taipei 101.',
  'jiufen': 'A hillside former gold-mining town of stairs and lanterns.',
  'backrooms': 'Not a real place: Mall World\'s take on an internet legend. Push into a wall anywhere long enough and you fall through.',
};
export const NAMES = { 'hillsdale': 'Hillsdale (Receiving Level)', 'beverly-hills': 'Beverly Hills', 'helendale': 'Helendale', 'george-afb': 'George AFB', 'edwards-afb': 'Edwards AFB',
  'plant-42': 'Plant 42', 'san-diego-downtown': 'Downtown San Diego', 'mission-beach': 'Mission Beach', 'poway': 'Poway', 'chula-vista': 'Chula Vista', 'sweetwater': 'Sweetwater',
  'camp-pendleton': 'Camp Pendleton', 'shibuya': 'Shibuya', 'harajuku': 'Harajuku', 'shimokitazawa': 'Shimokitazawa', 'akihabara': 'Akihabara', 'roppongi-hills': 'Roppongi Hills',
  'backrooms': 'The Backrooms', 'osaka-namba': 'Namba', 'osaka-umeda': 'Umeda', 'nagasaki-central': 'Nagasaki', 'nagasaki-peace': 'Nagasaki Peace Park', 'ximending': 'Ximending', 'taipei-101': 'Taipei 101', 'jiufen': 'Jiufen' };
export const PAGE = { hillsdale: 'hillsdale.html', backrooms: 'backrooms.html' }; // places with their own hand-built level

export function regionOf(id) { for (const [r, ids] of Object.entries(REGIONS)) if (ids.includes(id)) return r; return ''; }
export function allIds() { return Object.values(REGIONS).flat(); }
export function urlFor(id) { return PAGE[id] || `district.html?a=${encodeURIComponent(id)}`; }

// A district file stores decimetres as integers. Turn its lists into metres and point pairs.
export function decode(d) {
  const pts = (a, from) => { const out = []; for (let i = from; i + 1 < a.length; i += 2) out.push([a[i] / 10, a[i + 1] / 10]); return out; };
  return {
    id: d.id, name: d.name, origin: d.origin, size: d.size, attribution: d.attribution, aerial: d.aerial || null,
    buildings: d.b.map(b => ({ h: b[0] / 10, kind: b[1], name: b[2], pts: pts(b, 3) })),
    roads: d.r.map(r => ({ cls: r[0], w: r[1] / 10, pts: pts(r, 2) })),
    lines: d.l.map(l => ({ kind: l[0], pts: pts(l, 1) })),
    areas: d.p.map(p => ({ kind: p[0], pts: pts(p, 1) })),
    art: d.a.map(a => ({ x: a[0] / 10, z: a[1] / 10, name: a[2], note: a[3], link: a[4] })),
  };
}
// Local metres back to latitude and longitude (same projection the converter used).
export function toLatLon(origin, x, z) { const [lat0, lon0] = origin; return { lat: lat0 - z / 110574, lon: lon0 + x / (111320 * Math.cos(lat0 * Math.PI / 180)) }; }

// What the player has found: art seen per district, and the districts visited.
const KEY = 'mw-districts';
export function load(store) { try { const s = JSON.parse(store?.getItem(KEY) || '{}'); return { seen: s.seen || {}, visited: s.visited || [] }; } catch { return { seen: {}, visited: [] }; } }
export function save(store, st) { try { store?.setItem(KEY, JSON.stringify(st)); } catch {} }
export function visit(st, id) { if (!st.visited.includes(id)) st.visited.push(id); return st; }
export function see(st, id, i) { const a = st.seen[id] || (st.seen[id] = []); if (a.includes(i)) return false; a.push(i); return true; }
export function found(st, id) { return (st.seen[id] || []).length; }
