# Build-out: driving and buildings (alongside Chapter I)

KT, 10 Dec 2026: "proceed building it out. driving, building, etc", on all three builds, in parallel with the Chapter I release gate (see `docs/decisions.md`). This file is the plan. Chapter I's one path (`CHAPTER-ONE.md`) does not change.

## Where things stand
- **Web game:** the Model Y drives only on the Mission Beach coast (`dream-coast.js`: physics, chase camera, keyboard, touch and DualSense). KT's own Model Y sits parked on her street (`dream-street.js`, `STREET.carSpot`) and can't be driven. Her street is one block plus 90 m of plain houses each way.
- **Unreal (Astra):** `Mall World - Unreal`, a balcony scene over 107 real Wilshire building footprints from OpenStreetMap, with a walk and an independent scout patrol. No car.
- **Splat page:** `lab/splat/`, an orbit-only lantern gate.

## Order of work (web game)
1. **Drive KT's car on her own street.** Move the driving out of `dream-coast.js` into a shared `dream-drive.js` (same feel, same controls, covered by a new headless test and the existing coast behaviour), then make the street car drivable along the road. The car driven is a hacked neighbour's car (KT, 11 Dec).
2. **A real block to drive around.** Use the Wilshire-area footprints and road lines Astra pulled from OpenStreetMap (ODbL: credit "© OpenStreetMap contributors" in the game's credits) to lay out a few real blocks around KT's street as simple massing with the street's existing facade materials. Fictional home address stays fictional.
3. **Somewhere to drive to.** Join the street to the Mission Beach coast so the drive between them is one trip, not a jump from the place picker.
4. **Buildings you can enter.** One at a time, starting with the ones Chapter II needs.

## Story question for KT (answered 11 Dec)
In Chapter I the parked car is what powers her place ("Wire the car to your place" happens at the car's spot). If the car can drive away, that step and the power it gives need a rule. Options: (a) the car drives only in the ordinary morning, before the Event; (b) it drives after the Event too, and driving off cuts the power until she parks and re-wires; (c) it drives only once Chapter I is finished.

**KT's answer (11 Dec):** none of these. She hacks one of the neighbours' cars and drives that, so she doesn't lose her house battery. Her Model Y stays parked and wired. Step 1 now makes a neighbour's car (invented, no real make or badge) drivable on her street after a hack; how the hack plays is not decided yet.

## Unreal
Astra owns it. Ask: a drivable car on the street below the balcony, using the same OSM roads; Claude reviews read-only as before. Needs KT's real walk of the current scene first.

## Splat page
Add walking (WASD and a touch stick) through the gate once KT has tried the orbit version on her phone and iPad. Portals and per-splat physics wait for Gaussian Splat Lite 2.0.

## Rules that still apply
Nothing merges without KT's "merge". Every game change gets a headless test and a playtester run. Original art only; OSM data credited.
