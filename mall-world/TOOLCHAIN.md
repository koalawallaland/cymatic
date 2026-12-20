# Mall World toolchain

Seven open-source libraries, after thedudecommits' "how i make games #1" (Instagram, Dec 2026). KT asked on 5 Dec 2026 for all seven to be part of how After Closing is built. Each entry says where it lives and how to use it.

| Library | Repo | Where it lives here | Use it for |
|---|---|---|---|
| three.js 0.165 | [mrdoob/three.js](https://github.com/mrdoob/three.js) | import map `three`, `three/addons/` (jsDelivr) | the whole 3D world |
| postprocessing 6.38.2 | [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | import map `postprocessing`; `review-engine/dream-post.js` | bloom on paint, neon and W4TCHER lights; chromatic aberration and grain that grow with the Insanity meter. Off with `?fx=0`; switches itself off on slow devices |
| Rapier 0.21 (compat) | [dimforge/rapier](https://github.com/dimforge/rapier) | import map `@dimforge/rapier3d-compat`; `review-engine/dream-physics.js` | real rigid-body physics, loaded only when first needed (~4 MB). `physics().then(p => p.drop(mesh, scene, {y}))`. First use: a blinded camera's hood clatters to the sidewalk |
| transformers.js 4.3 | [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | import map `@huggingface/transformers`; `review-engine/dream-ai.js` | AI in the player's browser, nothing uploaded. First use: "+ Your photo" in the tag kit cuts a stencil from any photo (background removal with briaai/RMBG-1.4, falls back to a plain threshold) |
| meshoptimizer | [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | build time, via `npx @gltf-transform/cli@4 optimize … --simplify true` | shrinking Meshy/Tripo GLBs before they go in `models/props/` |
| Vite 8 | [vitejs/vite](https://github.com/vitejs/vite) | `vite.config.js`, `npm run dev` | instant-reload dev server only. GitHub Pages still serves the files with no build step; the config reads the import map from `mall-world/index.html`, so edit the map, not the config |
| Playwright | [microsoft/playwright](https://github.com/microsoft/playwright) | `mall-world/tests/*.py`, `mall-world/tools/film.py` | headless playtests and filming |

## Filming (the frame-stepping clock)

`review-engine/film-time.js` loads on every page but does nothing unless the URL has `?film`. Then game time stops until a script calls `__vclock.step(ms)`, which runs exactly one frame. `mall-world/tools/film.py` steps 1/30 s and screenshots each frame, so footage plays at real speed however slow the capture is: walk cycles animate, nothing glides, nothing stalls.

```
python3 -m http.server 8769 &                   # from the repo root
THREE_DIR=…/node_modules/three python3 mall-world/tools/film.py out.mp4
```

Two ready-made shoots sit beside it: `tools/film_flight.py` (the scout flight in the preview) and `tools/film_bench.py` (the ten-part workbench build). Each says how to run it at the top.

Shots are small async functions (`f.walk(3)`, `f.use()`, `f.frames(2)`). Copy `PREVIEW` for a new trailer. In film mode, Playwright's `wait_for_function` needs `polling=200`; the default waits on animation frames, which only come when you step.

## Offline tests

`quest_log.start()` serves `three@…` and any other jsDelivr package from `THREE_DIR`'s parent `node_modules` when installed there (`npm i postprocessing@6.38.2 @dimforge/rapier3d-compat@0.21.0`). transformers.js models come from the Hugging Face Hub, which the sandbox can't reach, so the AI stencil path is only tested through its fallback.
