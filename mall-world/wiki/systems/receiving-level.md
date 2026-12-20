# The Receiving Level (Hillsdale)

**Page:** `mall-world/hillsdale.html` · rules `hillsdale-game.js` · world `hillsdale-world.js` · textures `hillsdale-tex.js` · map data `hillsdale-osm.js` · screen `hillsdale.js` · tests `tests/mall-world-hillsdale.test.mjs`, `mall-world/tests/hillsdale.py`.

## What's real
- **REAL:** CIA reading room, STARGATE collection, CIA-RDP96-00789R000500020001-4. It's a remote-viewing target sheet: directions to Hillsdale, and the target, the underground shipping and receiving area under Hillsdale Shopping Mall, entered from a parking lot, a long drive lined on both sides with lighted loading docks.
- **REAL:** the outside, from OpenStreetMap at real positions (credited on screen).
- **STORY:** the loop, the stair, the mall interior and its stores.

## How it plays
1. You start in the south lot by your car. Walk or drive down the truck ramp (`F` for the car, `H` horn, `L` lights).
2. In the drive, look steadily at each of the sheet's seven descriptions until it lands (the ring at the centre fills). The seven are long, lit docks, pipes, gray (painted curbs), pillars, trucks, and cooler (look down at the floor).
3. If you reach the far end before all seven land, the drive loops and the dock numbers keep counting up.
4. Once all seven land, a stair opens at the far end and takes you into the mall after closing. It has two levels, a court with working escalators, a fountain that takes coins, and a directory with the real footprint. Reading the directory is the feedback.

## Additions (19 Dec)
- **OCULUS** (club): through the doorway at the far end of the concourse. Light panels pulse to the beat; the DJ booth changes the record; you can sit in a booth.
- **YOZAKURA 夜桜** (sushi bar): a ground-floor shop with etched glass, a lit floor and falling petals. Sit at the counter to be served.
- **The vision:** plays when the drive opens (rows of seated, glowing figures). Skip with the button, Space, E or Esc.
- Code: `hillsdale-extra.js`. The references (Duro, Milan; Omakase, Shanghai) set the mood only.

## Notes
- The drive's content repeats every 12 docks, so the loop is seamless (`DRIVE.len` 144 m in the rules; 240 m is built).
- Lights: about 10 real point lights follow you to the nearest fixtures; everything else glows by emission and bloom.
- See [places](../world/places.md).

## Refinement (19 Dec)
Scanned Poly Haven surfaces (CC0) replace most procedural ones; 20 scanned props are placed by `hillsdale-props.js` as instanced batches (dock clutter, hanging lamps, bins, seating, hydrants, street lamps, a covered car, bar chairs and stools); the real USGS aerial lies under the OpenStreetMap layer. The menu links to the [real places](real-places.md).
