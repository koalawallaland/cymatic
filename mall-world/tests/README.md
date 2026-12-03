# Mall World playthrough test

`playthrough.py` plays the game in a headless browser at phone size and checks each beat:
the normal morning through the event into limbo, then (from a saved "place has power" state)
the card, the four Spiritoscope parts, the tone-locked door, the workshop, the hailstone,
healing the atrium patch, the tooth key, the door marked 019, Chamber 019 and the receiver.

    pip install playwright && playwright install chromium
    python3 -m http.server 8769 -d <folder that contains mall-world/> &
    python3 playthrough.py http://localhost:8769/mall-world/

It uses the `?debug` flag, which exposes the running game as `window.__t`. It does **not**
play the radio séance, the capsule machines, driving, the coast or Catalina, and it moves
the player by setting their position rather than walking. It is a regression check, not a
substitute for playing on a real phone.
