# Motion capture for Mall World's people

KT's walk, run and standing, and the mall guards' moves, are real people's movement, put onto our own characters.

**Source:** the Carnegie Mellon University Graphics Lab Motion Capture Database, [mocap.cs.cmu.edu](http://mocap.cs.cmu.edu)
(created with funding from NSF EIA-0196217), free to use. BVH conversion by Bruce Hahne (cgspeed.com), from the
[una-dinosauria/cmu-mocap](https://github.com/una-dinosauria/cmu-mocap) copy. The BVH files are not kept here.

| File | What |
|---|---|
| `retarget.py` | reads a BVH, finds the cleanest loop, straightens it, starts it on the left heel, and works out our bones' turns |
| `rigjson.mjs` | writes a model's skeleton as JSON (`guard.rig.json`) |
| `bake.mjs` | writes the clips into the .glb, replacing what was there |
| `kt_lining.mjs` | fills the gap in KT's jacket under her arms, where she was sculpted with no jacket |
| `*.clips.json` | which capture became which clip |

    python3 retarget.py kt.rig.json kt.clips.json kt.out.json      # BVH files in /tmp/mocap
    node bake.mjs in.glb kt.out.json x out.glb Pelvis .781         # hip bone, leg length in metres

The guard (`models/guard.glb`) is a Meshy model made for this game from a text prompt on KT's account, rigged by Meshy; hip bone `Hips`, leg .814, and `100` as the last argument (his bones are in centimetres).

## KT's model

`kt_model.mjs` turns the Talk to KT model (`studio/rig-lab/models/kt-3d.glb`) into the game's: `node kt_model.mjs kt-3d.glb base.glb kt.rig.json`, then `retarget.py` and `bake.mjs` as above. It keeps the 58 face shapes, renames the bones and makes every rest turn zero. Do not quantize positions: the face shapes are lost.

KT's arms in Walk and Run are shaped by hand (`swing` in `kt.clips.json`, `swung` in `retarget.py`); her legs, hips and back are the capture. The performer's arms sat inside KT's big jacket. Run `node kt_lining.mjs in.glb out.glb` before `bake.mjs`; it leaves a lined model alone.

Since 26 December her skeleton and jacket come from `../rig/`, which starts from the models this folder made. The lining is gone (she has real sleeves). To change her clips, bake them here into the original model, then run `../rig/build.py`.
