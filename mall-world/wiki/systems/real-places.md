---
title: Real places
type: system
updated: 2026-12-19
sources: [docs/progress.md, docs/decisions.md]
---

# Real places

One page, `district.html?a=<id>`, draws any of 23 real districts at night. The list, names and notes are in
`district-data.js`; the data files in `districts/` are made by `tools/osm_district.py` from OpenStreetMap pulls
(ODbL) and public-art lists (OpenStreetMap `tourism=artwork` and Wikidata), downloaded on KT's Mac.

- **What's real:** street and building footprints, building heights where OSM has them (otherwise a guess by building
  type), parks, water, rails, and every artwork's position, name, maker and source link. The US places have the real
  USGS aerial photo under the map.
- **What's made up:** the window patterns, the neon signs, the lamp positions, the car.
- **Play:** walk or drive; each artwork is a ring of light with a beam and its name; reading it counts it as found
  (saved per place in the browser). **M** shows the map from above.
- **In the main game:** every place is in the destination picker and the atlas as *Real · Region · Place*.
- The Receiving Level stays its own hand-built page and is listed as the Bay Area entry. See
  [receiving level](receiving-level.md).

Credits: Map data © OpenStreetMap contributors; aerials USGS (public domain); street lamps and other props Poly Haven
(CC0).
