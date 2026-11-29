# Mall World: design notes

Status of each system. "Built" means it is in this branch and was exercised in headless Chrome; nothing here has been played on a real iPad yet.

## Built

- **Pixel-dream look:** low-res dithered lavender render, iridescent sheen, visual-novel dialogue box (pocketkoala, guest_02, concierge, viewer_01), pixel hearts, dock, framed koala portraits.
- **Drones:**
  - *Enemy:* one patrol drone with a searchlight cone and line-of-sight check (walls, stalls and furniture block it). It drains hearts, stuns briefly after a hit, and "catches" you at 0 hearts (back to the Atrium, lose half your pack). Optional: untick "Drone nightmare" on the title card.
  - *Window scare:* first time you spend a few seconds in Tokyo, a drone hovers against the glass, the glass flashes, and it comes in and joins the patrol. (The Tokyo "window" is a painted wall, so the drone hovers at the glass rather than outside it.)
  - *Companions:* three strays (scout in the Atrium, hauler in the Hotel, jammer in Toilet World). Befriend with F or the on-screen button. Each adds pack space (+2 / +3 / +2 on a base of 3), and unlocks a skill: scout = drone cameras (C), hauler = auto-collects nearby parts, jammer = stuns the patrol drone (J, 10 s cooldown).
  - *Map access:* the dock Map ("relay") opens Hotel with 1 drone, Toilet World with 2, Tokyo with 3. The top dropdown is unchanged.
  - *Parts:* scrap always, resin once you have 2 drones, keycap blanks once you have 3.
- **Main mission, Dew Engine:** rebuild a countertop atmospheric water generator. Eight parts are scattered across the four zones; carry them to the bench in the Atrium and they install automatically. Each part has a short field note. Once complete, the machine runs and its tank fills (up to 5 L). Progress is saved in localStorage.
- **Mycelium network:** glowing root lines between 13 nodes. *Communication:* nodes speak the first time you approach and repeat a mission hint. *Health:* standing within 3 m of a node restores a heart every 6 s. *Danger sense:* nodes and pulses turn red near the patrol drone. *Foreshadowing:* the network warns you before the Tokyo scare.

## Real machine: what the Dew Engine copies

Spout is the countertop unit I used as the reference. These notes come from public descriptions only; nothing was opened up or measured.

- Roughly the size of a large coffee machine (about 38 cm tall), around 2 to 2.5 gal per day depending on the source.
- A honeycomb wheel traps water vapour; as it rotates into a heated section the vapour is released and condenses. Then the water is filtered and re-mineralised.
- Other designs: condenser or compressor units cool a coil below the dew point (Pure AirWater A10 also uses a UV-C LED to sterilise); Peltier units do the same with a solid-state cooler.
- Physics limit: energy per litre climbs steeply as the air gets drier, which is why desiccant designs exist.
- Water from air is only as clean as the air and the filters. Test any real unit's water before drinking it.

## Next (not built)

1. **Seeds and plants:** pickup, germination timers that need water from the Dew Engine, a planter bed, and a field journal. Rare and lost seeds hidden by the mycelium (nodes pulse toward them).
2. **Light alternatives:** grow lamp options (LED, reflective surfaces, bioluminescent moss) that change growth speed.
3. **Soil cleanup:** contaminated soil patches you can improve with plants (phytoremediation) and fungi (mycoremediation), with honest limits (see below).
4. **Geiger counter:** radiation hot-spots, click rate rising with dose, a dose meter, and the patrol drone avoiding or crossing them.
5. **Potions:** a brewing station that combines plants and water into short buffs (calm, glow, steadier hearts). Fictional effects; no real medical claims.
6. **Field skills:** short real-world guidance for fallout emergencies (see below).
7. **Mycelium purification:** the Dew Engine's output runs through a mycelium filter node (mycofiltration) as an optional upgrade.

## Real-world content to keep accurate

Sunflowers: planted after Chernobyl and Fukushima to pull cesium-137 and strontium-90 out of water and soil. They worked well in pond water at Chernobyl but poorly where cesium was locked to clay and mica in soil, as at Fukushima. The plants themselves become low-level radioactive waste. Treat results as mixed, not as a fix.

Fallout safety (from US government guidance): get inside the nearest sturdy building (brick or concrete is best) within minutes, stay in, and tune in for instructions. Fallout is most dangerous in the first hours and the levels drop quickly. Take off outer clothing and wash to remove fallout particles. Eat and drink only packaged or indoor-stored food and water, not food left uncovered outside. Official sources: ready.gov/nuclear-explosion and emergency.cdc.gov/radiation.

Do not present potions, plants or the game as medical treatment for radiation exposure.
