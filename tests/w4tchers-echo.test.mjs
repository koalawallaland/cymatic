import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aggregateSnapshot } from '../observatory/echo.js';

const NOW = Date.parse('2026-12-27T20:00:00Z');
const make = (ac, fetchedAt = '2026-12-27T19:45:00Z', source = 'ADSB.lol') =>
  ({ locations: { beverly: { fetchedAt, source, ac } } });
const returnWithPrivateFields = { lat: 34, lon: -118, seen_pos: 0, flight: 'TEST', hex: 'abcdef', r: 'N12345', t: 'DRON', track: 90 };
test('ECHO returns only broad region count and source/freshness metadata', () => {
  const result = aggregateSnapshot(make([returnWithPrivateFields]), NOW);
  assert.deepEqual(result, { count: 1, provider: 'ADSB.lol', snapshotAt: '2026-12-27T19:45:00.000Z', status: 'recent' });
  assert.equal(JSON.stringify(result).includes('TEST'), false);
});
test('ECHO ignores unrelated regions and validates position and position age', () => {
  const snapshot = make([
    returnWithPrivateFields, { lat: 91, lon: 0, seen_pos: 0 },
    { lat: 2, lon: -181, seen_pos: 0 }, { lat: '34', lon: -118, seen_pos: 0 },
    { lat: 34, lon: -118, seen_pos: 120 }, { lat: 34, lon: -118, seen_pos: -1 },
    { lat: 34, lon: -118 }, null,
  ]);
  snapshot.locations.sandiego = { ...snapshot.locations.beverly };
  assert.equal(aggregateSnapshot(snapshot, NOW).count, 1);
});
test('ECHO differentiates unavailable, invalid, empty, no positions and stale snapshots', () => {
  assert.equal(aggregateSnapshot({}, NOW).status, 'missing');
  assert.equal(aggregateSnapshot(make(null), NOW).status, 'invalid');
  assert.equal(aggregateSnapshot(make([], 'bad-date'), NOW).status, 'invalid');
  assert.equal(aggregateSnapshot(make([], '2026-12-27T20:06:00Z'), NOW).status, 'invalid');
  assert.equal(aggregateSnapshot(make([], '2026-02-30T20:00:00Z'), NOW).status, 'invalid');
  assert.equal(aggregateSnapshot(make([], undefined, 'Unknown feed'), NOW).status, 'invalid');
  assert.deepEqual(aggregateSnapshot(make([]), NOW), { count: 0, provider: 'ADSB.lol', snapshotAt: '2026-12-27T19:45:00.000Z', status: 'empty' });
  const noPositions = aggregateSnapshot(make([{}]), NOW);
  assert.equal(noPositions.status, 'no-positions');
  assert.equal(noPositions.count, null);
  const stale = aggregateSnapshot(make([returnWithPrivateFields], '2026-12-27T18:59:00Z'), NOW);
  assert.equal(stale.status, 'stale');
  assert.equal(stale.count, 1);
});
test('ECHO report inventory contains distinct official records for all cities', () => {
  const reports = JSON.parse(readFileSync(new URL('../observatory/echo-reports.json', import.meta.url)));
  assert.deepEqual(new Set(reports.map(r => r.city)), new Set(['Beverly Hills','West Hollywood','Los Angeles']));
  assert.equal(reports.length, 4);
  for (const r of reports) {
    const url = new URL(r.url);
    assert.equal(url.protocol, 'https:');
    assert.match(url.hostname, /^(beverlyhills\.granicus\.com|www\.beverlyhills\.org|www\.weho\.org|www\.lapdonline\.org)$/);
    assert.ok(r.limit.length && r.period.length);
  }
});
