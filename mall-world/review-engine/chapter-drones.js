// Chapter I, drones first (Astra's order, KT's yes 7 Dec and 18 Dec): where the player is with the scout, read from the saves
// the drone modules already keep. Nothing here writes; the trays, the bench, the first flight and the relay own their saves.
import { DRONE_BENCH_KEY, createDroneBenchState } from './drone-bench.js?v=autobuild1';
import { FLIGHT_KEY, readSurvey } from './dream-first-flight.js?v=block1';
import { LANTERN_KEY, lanternSaved } from './dream-lantern-lane.js?v=block1';

export const TRAYS_KEY = 'mw-morning-sidequests-v1', TRAY_COUNT = 3;
const read = (storage, key) => { try { return JSON.parse(storage?.getItem(key) || 'null'); } catch { return null; } };

export function readDrones(storage = globalThis.localStorage) {
  const caches = read(storage, TRAYS_KEY)?.caches;
  const trays = Array.isArray(caches) ? new Set(caches.filter(i => Number.isInteger(i) && i >= 0 && i < TRAY_COUNT)).size : 0;
  return { trays, built: createDroneBenchState(read(storage, DRONE_BENCH_KEY) ?? {}).checked, flown: readSurvey(storage), relay: lanternSaved(storage) };
}
export { FLIGHT_KEY, LANTERN_KEY, DRONE_BENCH_KEY };
