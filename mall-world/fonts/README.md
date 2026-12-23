# Shrine fonts

Self-hosted fonts for `angel-machine.html` and `moon-relay.html`, so the shrines make no requests to Google Fonts (a visitor's IP address no longer goes to Google, and the fonts work offline).

- Michroma, Inter Tight (400, 600, 700), DotGothic16, Noto Serif TC (700)
- Source: the @fontsource npm packages (michroma 5.3.1, inter-tight 5.3.1, dotgothic16 5.3.2, noto-serif-tc 5.3.2)
- License: SIL Open Font License 1.1, copies in `licenses/`
- Only the subsets whose characters appear in the two pages are kept. A browser downloads only the subsets it needs for the text on screen.

## Rebuild after adding new Chinese or Japanese text

New characters may fall in a subset that isn't here. From the repo root:

```
npm i --no-save @fontsource/michroma @fontsource/inter-tight @fontsource/dotgothic16 @fontsource/noto-serif-tc
python3 mall-world/fonts/build-fonts.py mall-world/ node_modules
```

Then bump the `?v=` on `fonts/shrines.css` in both pages.

## Fraunces (cutscene cards and the film tool)

Fraunces italic 500, latin only (`fraunces-latin-500-italic.woff2` for the pages, `.woff` for `tools/film.py`, which draws video captions with Pillow). From `@fontsource/fraunces` 5.3.2, SIL Open Font License 1.1 (`licenses/fraunces-OFL.txt`). Used by `review-engine/dream-cutscene.js` and the Reaper's card in `reaper-chase.html` (KT, 22 Dec: softer and dreamier).
