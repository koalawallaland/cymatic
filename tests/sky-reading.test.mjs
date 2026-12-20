import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as A from '../works/sky-reading/vendor/astronomy-2.1.19.min.js';
import { CITIES, angles, chart, moment, spread, written, zodiac } from '../works/sky-reading/sky.js';
const near = (a, b, e, m = '') => assert.ok(Math.abs(a - b) <= e, `${m} ${a} vs ${b}`), read = f => readFileSync(new URL(`../works/sky-reading/${f}`, import.meta.url), 'utf8');
const PUBLISHED = { Sun: 280.37, Moon: 223.32, Mercury: 271.89, Venus: 241.57, Mars: 327.96, Jupiter: 25.25, Saturn: 40.40, Uranus: 314.81, Neptune: 303.19, Pluto: 251.45 };

test('the planets are where the published tables put them at noon on 1 January 2000, and only Saturn looks backward', () => {
  const c = chart({ at: new Date('2000-01-01T12:00:00Z'), lat: 51.5, lon: -.13 });
  for (const b of c.list) near(b.lon, PUBLISHED[b.name], .02, b.name);
  assert.deepEqual(c.list.filter(b => b.back).map(b => b.name), ['Saturn']);
});

test('the rising point is on the eastern horizon and the top of the sky is on the north-south line, in five places in both hemispheres', () => {
  for (const [lat, lon, at] of [[51.5, -.13, '2000-01-01T12:00:00Z'], [-33.87, 151.21, '2026-06-21T00:00:00Z'], [64, -21, '2026-03-03T06:00:00Z'], [-40, -70, '2025-09-22T18:00:00Z'], [10, 20, '2026-12-19T12:00:00Z']]) {
    const d = new Date(at), a = angles(d, lat, lon), t = A.MakeTime(d);
    // independent path: ecliptic longitude -> equator of date -> horizon, straight from the vendored library
    const seen = l => { const e = A.EquatorFromVector(A.RotateVector(A.Rotation_ECT_EQD(t), new A.Vector(Math.cos(l * Math.PI / 180), Math.sin(l * Math.PI / 180), 0, t))); return A.Horizon(t, new A.Observer(lat, lon, 0), e.ra, e.dec); };
    const r = seen(a.asc), m = seen(a.mc), off = Math.min(...[0, 180, 360].map(x => Math.abs(m.azimuth - x)));
    near(r.altitude, 0, .01, `rising alt ${at}`); assert.ok(r.azimuth >= 0 && r.azimuth <= 180, `rising azimuth in the east ${r.azimuth} ${at}`);
    assert.ok(off <= .01, `mc azimuth ${m.azimuth} ${at}`);
  }
});

test('a clock time that happens twice or never is said so, and a real one becomes the right moment', () => {
  assert.equal(moment('2026-11-01', '01:30', 'America/Los_Angeles').note, 'twice');
  assert.equal(moment('2026-03-08', '02:30', 'America/Los_Angeles').note, 'never');
  assert.equal(moment('1990-07-01', '12:00', 'Asia/Taipei').at.toISOString(), '1990-07-01T04:00:00.000Z');
  assert.equal(moment('2026-02-31', '12:00', 'Asia/Taipei'), null);
});

test('degrees are written in signs with minutes from 00 to 59, and negative longitudes wrap into Pisces', () => {
  assert.equal(written(0), '0°00′ Aries'); assert.equal(written(29.9999), '29°59′ Aries'); assert.equal(written(359.999), '29°59′ Pisces'); assert.equal(written(-1), '29°00′ Pisces');
  assert.equal(zodiac(29.9999).i, 0); assert.ok(zodiac(29.9999).min < 60);
});

test('spread keeps every pair of planet marks at least a gap apart, even for a cluster across 0 degrees', () => {
  const out = spread([358, 359.5, .5, 2], 9.5);
  for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) { const d = Math.abs(out[i] - out[j]); assert.ok(Math.min(d, 360 - d) >= 9.5 - .05, `${i} ${j} ${out[i]} ${out[j]}`); }
});

test('with no birth time the Moon is a range and gets no aspects, and far north there is no rising point', () => {
  const c = chart({ at: new Date('2026-06-21T12:00:00Z'), lat: 34.05, lon: -118.24, timed: false, span: [new Date('2026-06-21T07:00:00Z'), new Date('2026-06-22T06:59:00Z')] });
  assert.ok(c.loose); assert.ok(c.aspects.every(a => a.a !== 'Moon' && a.b !== 'Moon'));
  assert.equal(chart({ at: new Date('2026-06-21T20:00:00Z'), lat: 70, lon: 0 }).ring, null);
});

test('every city has a real place and a time zone the browser knows, and no name is used twice', () => {
  for (const [name, lat, lon, zone] of CITIES) { assert.ok(Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180, name); assert.doesNotThrow(() => new Intl.DateTimeFormat('en-US', { timeZone: zone }), `${name} ${zone}`); }
  assert.equal(new Set(CITIES.map(c => c[0])).size, CITIES.length);
});

test('the page has every part reading.js asks for, and reading.js keeps nothing and sends nothing', () => {
  const js = read('reading.js'), page = read('index.html');
  for (const [, k] of js.matchAll(/\$\('(\w+)'\)/g)) assert.match(page, new RegExp(`data-el="${k}"`), k);
  for (const bad of ['localStorage', 'sessionStorage', 'fetch(', 'history.', 'location.hash']) assert.ok(!js.includes(bad), bad);
});

test('typed coordinates mean what they say, and anything unclear is refused', async () => { const { degrees } = await import('../works/sky-reading/sky.js'), lat = s => degrees(s, 90), lon = s => degrees(s, 180, 'E', 'W'); for (const s of ['33.87 S', '33.87S', '-33.87', '−33.87', '-33,87', '33.87 s']) assert.equal(lat(s), -33.87, s); assert.ok(Math.abs(lat('33°52′S') + 33.8667) < .001); assert.ok(Math.abs(lat('33°52′12″S') + 33.87) < .001); assert.equal(lon('118.24 W'), -118.24); assert.equal(lon('151.21'), 151.21); for (const s of ['', 'abc', '91', '33 X', '-33 S', '33 E', '1.2.3', '33°72′S']) assert.equal(lat(s), null, s); assert.equal(lon('33 N'), null); });
test('with no birth time, a Sun that changed signs that day is not given one', async () => { const { chart, moment, spot } = await import('../works/sky-reading/sky.js'), day = (d, z = 'America/Los_Angeles') => chart({ at: moment(d, '12:00', z).at, lat: 34.05, lon: -118.24, timed: false, span: [moment(d, '00:00', z).at, moment(d, '23:59', z).at] }); const a = day('1990-03-20').list[0], b = day('1990-03-25').list[0]; assert.equal(a.range.unsure, true); assert.match(spot(a), /Pisces and .*Aries/); assert.equal(b.range.unsure, false); assert.match(spot(b), /^about \d+° Aries$/); });
