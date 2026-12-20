---
title: Drones, salvage and power
type: system
updated: 2026-12-09
sources: [STATUS.md, CONTEXT.md, issues.md]
---

# Drones, salvage and power

Building things from parts: the Eyes Above drone, restoring power, and the draft missions.

## Eyes Above (live engine)

- Three salvage trays along the morning street hold ten module types for the Eyes Above drone; inventory saves locally (STATUS, 3 Dec). The trays are now Meshy models, made on KT's go-ahead (STATUS, 5 Dec).
- Uncollected salvage stays available after Boba's walk and in resumed limbo saves (STATUS, 4 Dec).
- Back from the walk, sit at the condo desk, choose Eyes Above, and open the salvage on the 3D bench. The bench teaches each part's role by inspection, keyed placement and a guided screw step, and ends on an unpowered fit check. No first flight yet (STATUS, 4 Dec).
- Once the fit check passes, the scout drone appears on the desk (STATUS, 5 Dec). It does not fly yet, and the launch pad sits on the sidewalk because the condo has no balcony yet (STATUS, 5 Dec).
- Recovered modules can be stowed in the Zeptoverse vault; mounted parts can't be stored at the same time (STATUS, 3–4 Dec).
- Companion drones are small in footage and read mostly through their dialogue boxes (issues, 5 Dec).

## Power

- Three capsule-machine parts (inverter, cable, fuse) power the condo from the Model Y's low-voltage system, under 2 kW (CONTEXT, Roblox; draft PR #113 on the web).
- KT wants a Satisfactory-style energy grid for Craft Anything: generators, poles and wires, capacity against demand, a fuse that trips when you overdraw, batteries for the gaps. Borrow the mechanics as ideas only (STATUS, 4 Dec, KT's reference). See [ideas](../ideas.md).

## Draft missions (PR #95, old engine)

- **Dew Engine:** rebuild a countertop atmospheric water generator from eight parts, each with a real-machine note (CONTEXT). The quest journal tracks limbo Dew Engine progress (STATUS, 4 Dec).
- **Mycelium network:** 13 nodes that talk, heal and warn (CONTEXT). Each node holds one note and glows its colour on the circle of fifths; root lines join notes a fifth apart, and red is kept for danger (progress, 9 Dec). **KT decided** the mushrooms match their note's colour and are grouped by it; playable sound is not built (decisions, 9 Dec).
- **The wider mushroom network:** **KT decided** that following the Mushroom Trail's caps and playing the right notes unlocks a network seen all over the map, joining every scene, with live maps and porting to wherever the mushrooms are unlocked (decisions, 17 Dec). It covers 31 places (30 at first, then the Pendulum Room, STATUS, 17 Dec) and keeps the circle-of-fifths colours, with red for danger. **Claude's choices**: two rounds of notes; the trail, Tokyo and home unlock first; one touch unlocks any other place (decisions, 17 Dec).
- **Drones:** a patrol drone, a window scare, and three befriendable companions (scout, hauler, jammer) that add pack space, skills and map relay (CONTEXT).
- PR #95 is built on the old `engine/`: port it to `review-engine/`, do not merge it as is (STATUS).
