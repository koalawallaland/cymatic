# Fungal Computing Hand

A concept sculpture (issue #578). It reads no sensor and shows no experimental result.

- `index.html`, `style.css`, `page.js`: the page and its controls. If WebGL fails, `hand-still.webp` stays.
- `hand.js`: three.js scene and materials. `pose.js`: finger poses, camera stops and unpacking, with no browser code.
- `hand.bin`, `hand.json`: built by `python3 tools/fungal-hand/build.py` (numpy, scipy). Bump `?v=` after a rebuild.

## Where things come from

| Part | Source |
|---|---|
| Hand mesh and joints | `generic-hand/right.glb`, `@webxr-input-profiles/assets` 1.0.20, MIT, Amazon. Licence beside the file in `tools/fungal-hand/`. Lengthened, subdivided and given a forearm. |
| Mycelium, gold, pads, moss, cuff, materials, pictures | Made here by code. |
| three.js 0.165 | jsDelivr, same version as Mall World. |

With reduced motion on, the hand holds still and views change at once. Motion can be turned on by hand.
