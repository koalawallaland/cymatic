# KT's skeleton

One build makes both of KT's models: `mall-world/models/kt.glb` (the game) and `studio/rig-lab/models/kt-3d.glb` (KT Live, with Unreal's joint names). Same body, same 107 joints, same clips as before.

    git show 4aebffe7:mall-world/models/kt.glb > kt.glb                    # the originals this build starts from
    git show 4aebffe7:studio/rig-lab/models/kt-3d.glb > kt-3d.glb
    npm pack @webxr-input-profiles/assets@1.0.20 && tar xzf webxr-input-profiles-assets-1.0.20.tgz
    pip install numpy scipy trimesh networkx opencv-python embreex
    python3 build.py kt.glb kt-3d.glb package/dist/profiles/generic-hand/right.glb out-kt.glb out-kt-3d.glb
    python3 compare.py kt.glb out-kt.glb                                   # the old clips still look the same

| File | What |
|---|---|
| `build.py` | the whole build, start to finish; `HOST` is the list of Unreal names |
| `body.py` | tells jacket, hair, skirt, boots, hands and headphones apart in her one-piece sculpt |
| `jacket.py` | cuts the sleeves free of the jacket and gives both a wall under the arm |
| `hands.py` | her hands, from the MIT-licensed generic hand (Copyright (c) 2019 Amazon) |
| `rig.py` | the new joints, and how much each point follows each joint |
| `clips.py` | gives the hair and skirt channels in Idle, Fidget, Walk and Run |
| `compare.py` | measures the old and new model against each other through every clip |

## Joints

The 19 old joints keep their names, numbers, places and zero rest turns. New: `Clavicle`, `UpperTwist`, `ForeTwist`, `Toe`, `Ear`, five fingers of three (`Thumb`, `Index`, `Middle`, `Ring`, `Pinky`), eight hair chains and eight skirt chains of three. `Shoulder` now hangs from `Clavicle`, which hangs from `Chest`.

The armature's `extras.rig` says how to move them: what each chain follows, what it may not pass through, and the axis each finger bends on. `review-engine/kt-springs.js` reads it. A page that doesn't use that module still gets hair and skirt from the clips.

Sitting: once both thighs are up, the skirt is laid along a path (over the knees and down in front, beside the thighs, onto the seat behind). The distances are `SEAT` in `clips.py`; the page reads them from the model. Her legs are slimmer from the knee up, under the skirt, so they don't show between its pleats.

New clips: retarget to the old joints as in `../mocap/README.md`, bake them into the original models, then run this build. Do not quantize positions: the face shapes are lost.

Her two front locks were sculpted into her collar. They keep their old shares near it and only sway higher up: cutting them free tears their ends.
