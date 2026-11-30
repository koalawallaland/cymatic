# KT · Opal spiral ears

User-approved visual revision: smaller metallic spiral pseudo-koala ears, subtle opalescent silver highlights, slightly elongated wing tips. Both art frames are versioned and leave the classic design untouched. The transparent WebP frames are 900 × 660, with the subject centered near x=0.66, compatible with the existing room sprite layout.

- `art/kt-opal-open.webp`: default open-eye sprite.
- `art/kt-opal-blink.webp`: matching closed-eye sprite.
- `../koe/art/singer-open.png`: classic artwork, still selectable in Studio.

Studio uses its own simple 2D blink loop; `studio-room/index.html` passes the pair through the room's existing `art` option. `studio-room/room3d.js` and motion-capture implementation ownership remain unchanged. No 3D rig is claimed for this artwork. The native room can import existing VRM models. Keep both textures aligned for motion capture; no Steam/Hyper dependency.
