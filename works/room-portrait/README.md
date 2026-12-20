# Room Portrait

Type in a room's size; its lowest ten tones move a pearl, and the pearl draws. Inspired by Filip Borelli's Unity Point; nothing of his is copied. No accounts, microphone or uploads.

- `room.js` is the arithmetic, `portrait.js` the drawing, sound and controls.
- **The model:** an empty rectangular box with perfectly hard walls, air at 20 °C. Tone (nx, ny, nz) is c/2 · √((nx/L)² + (ny/W)² + (nz/H)²). Every tone has the same pressure. The pearl weighs nothing and goes exactly where the air goes, so its swing is pressure slope / frequency².
- **Our choices:** which ten tones (the lowest), the starting phase of each (golden angle steps), and the magnification. Real air at these levels moves by thousandths of an inch or less.
- **Sound:** each tone is as loud as it would be where the pearl hangs. It is raised by whole octaves unless "True pitch" is on.
- **Left out:** furniture, openings, soft walls, how quickly each tone dies away, and where the speaker stands.
- **The print** comes on five papers (`kwl-assets/print-looks.js`, shared with Sky Reading and Mall World's keepsake). Blueprint adds dimension lines. Star map puts its dots at equal ticks of time, so they crowd where the pearl lingers.
- Links like `#13x10.5x8ft` open on a room.

Tests: `node --test tests/room-portrait.test.mjs`, `python3 mall-world/tests/room_portrait.py`.
