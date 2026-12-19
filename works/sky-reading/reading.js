// Sky Reading: the form, the wheel you can touch, and the two sheets. Nothing typed here is saved or sent.
import { CITIES, chart, degrees, moment, offset, spot, written, zodiac } from './sky.js?v=1';
import { angle, cover, inside, meaning, wheel } from './wheel.js?v=1';
import { svg } from './glyphs.js?v=1';
import { download, fonts, look, picker, ready } from '../../kwl-assets/print-looks.js?v=1';
const $ = k => document.querySelector(`[data-el="${k}"]`), el = (t, o = {}) => Object.assign(document.createElement(t), o), pad = n => String(n).padStart(2, '0');
let paperId = 'night', page = 'cover', picked = null, ch = null, text = null, spots = [], live = true, timer = 0;
CITIES.map(c => c[0]).sort((a, b) => a.localeCompare(b)).forEach(n => $('city').append(el('option', { value: n, textContent: n }))); $('city').append(el('option', { value: '', textContent: 'Somewhere else…' }));
let zones = []; try { zones = Intl.supportedValuesOf('timeZone'); } catch {} (zones.length ? zones : [...new Set(CITIES.map(c => c[3]))]).forEach(z => $('zones').append(el('option', { value: z })));
function setNow() { const c = CITIES.find(x => x[0] === $('city').value) ?? CITIES[0], now = Date.now(), d = new Date(now + offset(now, c[3])); $('date').value = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; $('time').value = `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`; }
$('city').value = 'Los Angeles'; setNow();
function where() { const c = CITIES.find(x => x[0] === $('city').value); if (c) return { name: c[0], lat: c[1], lon: c[2], zone: c[3] }; const lat = degrees($('lat').value, 90), lon = degrees($('lon').value, 180, 'E', 'W'), zone = $('zone').value.trim(); if (lat === null || lon === null) return { bad: 'Type a latitude and longitude, like 33.87 S and 151.21 E, or -33.87 and 151.21.' }; try { offset(0, zone || 'nope'); } catch { return { bad: 'Pick a time zone from the list, like Asia/Taipei.' }; } return { name: $('place').value.trim() || `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, zone }; }
function work() {
  const p = where(), known = !$('unknown').checked, date = $('date').value, time = known ? $('time').value : '12:00', fail = s => { $('problem').textContent = s; $('note').textContent = ''; return false; };
  $('time').disabled = !known; $('else').hidden = $('city').value !== ''; if (p.bad) return fail(p.bad); const m = moment(date, time, p.zone); if (!m) return fail(known ? 'Fill in the date and the time.' : 'Fill in the date.'); const y = +date.slice(0, 4); if (y < 1800 || y > 2200) return fail('This works from 1800 to 2200.');
  $('problem').textContent = ''; const span = known ? null : [moment(date, '00:00', p.zone).at, moment(date, '23:59', p.zone).at]; ch = chart({ at: m.at, lat: p.lat, lon: p.lon, timed: known, span });
  $('note').textContent = m.note === 'twice' ? 'The clocks went back that night, so this time happened twice. This uses the first one.' : m.note === 'never' ? 'The clocks jumped forward and skipped this time. This uses the moment an hour later.' : known && y < 1970 ? 'Clock rules before 1970 are patchy in some places. If you know the local time was unusual, check it.' : '';
  const nice = new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }), [h, mi] = time.split(':').map(Number);
  text = { when: nice + (known ? `, ${h % 12 || 12}:${pad(mi)} ${h < 12 ? 'am' : 'pm'}` : ', time unknown'), where: p.name }; label(); return true;
}
function label() { $('title').placeholder = live ? 'The sky right now' : 'Sky Reading'; Object.assign(text, { title: $('title').value.trim() || $('title').placeholder, who: $('who').value.trim(), words: $('words').value }); }
const cv = $('wheel'), g = cv.getContext('2d');
function draw() { const w = cv.clientWidth, d = Math.min(2, devicePixelRatio || 1); if (!w || !ch) return; if (cv.width !== Math.round(w * d)) cv.width = cv.height = Math.round(w * d); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, w); spots = wheel(g, ch, w / 2, w / 2, w * .445, look('night'), fonts(), picked); }
function tell() {
  const b = ch.list.find(x => x.name === picked), box = $('about'); box.replaceChildren(); if (!b) { box.append(el('p', { textContent: `${text.when}, ${text.where}. ${ch.phaseName}, ${Math.round(ch.lit * 100)}% lit. Tap a planet.` })); return; }
  const wide = b.range && (b.name === 'Moon' || b.range.unsure), near = ch.aspects.filter(a => a.a === b.name || a.b === b.name).slice(0, 4); box.append(el('h3', { textContent: `${b.name}, ${spot(b)}` }));
  box.append(el('p', { innerHTML: `<b>Measured.</b> ${wide ? 'Without a birth time, this is as close as it gets.' : `In the real sky it was in front of the stars of ${b.stars}${b.up === null ? '' : b.up ? ', above the horizon' : ', below the horizon'}.${b.back ? ' It looked like it was moving backward, which is us passing it, or it passing us.' : ''}`}` }));
  box.append(el('p', { innerHTML: `<b>Tradition.</b> ${meaning(b)}` })); if (near.length) box.append(el('p', { textContent: near.map(angle).join('. ') + '.' }));
}
function table() { $('rows').replaceChildren(...ch.list.map(b => { const bt = el('button', { type: 'button', innerHTML: `${svg(b.name)}<span><strong>${b.name}</strong><small>${b.range?.unsure ? `${zodiac(b.range.from).sign} or ${zodiac(b.range.to).sign}` : b.range ? b.name === 'Moon' ? b.sign : `about ${b.deg}° ${b.sign}` : written(b.lon)}${b.back ? ' ℞' : ''}</small></span>` }); bt.dataset.planet = b.name; bt.setAttribute('aria-pressed', picked === b.name); bt.onclick = () => pick(b.name); return bt; })); $('edge').textContent = ch.ring ? `Rising ${written(ch.ring.asc)}. Top of the sky ${written(ch.ring.mc)}. Houses are whole signs, counted from the rising one.` : ch.timed ? 'This close to a pole the rising point stops making sense, so there are no houses.' : 'Without a birth time this is the sky at noon, with no rising point and no houses.'; }
function pick(n) { picked = picked === n ? null : n; draw(); tell(); for (const x of $('rows').children) x.setAttribute('aria-pressed', x.dataset.planet === picked); }
const proof = $('proof'), PK = .5; proof.width = 1600 * PK; proof.height = 2000 * PK;
const sheet = (k = 1) => (page === 'cover' ? cover : inside)(ch, text, paperId, k);
function reproof() { if (!ch) return; const s = sheet(PK); proof.getContext('2d').drawImage(s, 0, 0); $('cut').textContent = s.cut ? 'Your words run past the end of the sheet. Trim them, or they’ll stop at the dots.' : ''; }
function all() { if (!work()) { $('save').disabled = true; return; } $('save').disabled = false; draw(); tell(); table(); clearTimeout(timer); timer = setTimeout(reproof, 250); }
for (const k of ['date', 'time', 'city', 'unknown', 'lat', 'lon', 'zone', 'place']) $(k).addEventListener('input', () => { if (k !== 'city') live = false; else if (live && $('city').value) setNow(); all(); });
for (const k of ['title', 'who', 'words']) $(k).addEventListener('input', () => { if (!text) return; label(); clearTimeout(timer); timer = setTimeout(reproof, 250); });
$('now').onclick = () => { if (!$('city').value) $('city').value = 'Los Angeles'; $('unknown').checked = false; live = true; setNow(); all(); };
$('start').onclick = () => { $('words').value = ch.list.slice(0, 5).map(meaning).join('\n'); label(); reproof(); $('words').focus(); };
cv.onclick = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = spots.map(p => ({ ...p, d: Math.hypot(p.x - x, p.y - y) })).sort((a, b) => a.d - b.d)[0]; if (s && s.d < 30) pick(s.name); else if (picked) pick(picked); };
for (const b of $('pages').children) b.onclick = () => { page = b.dataset.page; for (const x of $('pages').children) x.setAttribute('aria-pressed', x === b); reproof(); };
picker($('looks'), () => paperId, id => { paperId = id; reproof(); });
$('save').onclick = async () => { try { await ready(); await download(sheet(), `sky-reading-${page}-${paperId}.png`); $('said').textContent = page === 'cover' ? 'Saved the wheel.' : 'Saved the reading.'; } catch { $('said').textContent = 'This browser couldn’t make the picture.'; } };
all(); ready().then(all); new ResizeObserver(draw).observe(cv);
if (new URLSearchParams(location.search).has('test')) window.__sky = { get chart() { return ch; }, get text() { return text; }, get spots() { return spots; }, get picked() { return picked; }, cover, inside };
