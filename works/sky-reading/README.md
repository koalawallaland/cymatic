# Sky Reading

Work out where the planets were, write a reading, and print it on one page. KT asked for it on 19 Dec 2026 after seeing an astrology app that puts the sums and the page design in one place; nothing of that app is copied.

- `sky.js` is the arithmetic and the place list, `glyphs.js` the signs (drawn here, so phones don't swap in emoji), `wheel.js` the wheel and both sheets, `reading.js` the form. Papers are in `kwl-assets/print-looks.js`.
- **Measured:** apparent geocentric positions on the ecliptic of date, from Astronomy Engine 2.1.19 (Don Cross, MIT; `vendor/`, minified with esbuild, licence kept). Moon phase, constellations (IAU boundaries), rising point, top of the sky.
- **Tradition:** tropical signs, whole-sign houses, five angles (8° for conjunction and opposition, 6° for square and trine, 4° for sextile), and every meaning. The page and the printed sheet both say so.
- **Time zones:** the browser's own database. A clock time that happened twice or never is pointed out. Rules before 1970 can be patchy.
- **No birth time:** everything is for noon and says so. The Moon, and any planet that changed signs that day, is shown as a range. The Moon is left out of the angles; no rising point or houses.
- **Private:** nothing typed is saved, sent or put in the address bar.

Tests: `node --test tests/sky-reading.test.mjs`, `python3 mall-world/tests/print_pages.py`.
