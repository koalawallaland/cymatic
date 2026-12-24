# The loaner car

`models/loaner.glb` is made from **Car Concept** by Eric Chadwick, © 2024 Darmstadt Graphics Group GmbH, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), from the [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept). It started from Unity Fan's public-domain concept car.

Changed here: logos, licence plate, wipers, brake calipers and small inside parts removed; repainted; joined into a body and four wheels; slimmed.

    node bake.mjs CarConcept.glb loaner.glb .4     # needs @gltf-transform/core, extensions, functions and meshoptimizer

# KT's Model Y

`models/model-y.glb` starts as one grey shape made with [Meshy](https://www.meshy.ai) from a description. `model_y.mjs` cuts it along traced lines into paint, glass, lamps, trim, one wheel (used four times) and the driver's door. `model-y.js` adds the paint, the seats and the SM00TH🧠 plate; `review-engine/dream-model-y.js` puts it in the walking game.

    node model_y.mjs model.glb model-y.glb .55
