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
| `*.clips.json` | which capture became which clip |

    python3 retarget.py kt.rig.json kt.clips.json kt.out.json      # BVH files in /tmp/mocap
    node bake.mjs in.glb kt.out.json x out.glb Pelvis .781         # hip bone, leg length in metres

The guard (`models/guard.glb`) is a Meshy model made for this game from a text prompt on KT's account, rigged by Meshy; hip bone `Hips`, leg .814, and `100` as the last argument (his bones are in centimetres).

## KT's model

`kt_model.mjs` turns the Talk to KT model (`studio/rig-lab/models/kt-3d.glb`) into the game's: `node kt_model.mjs kt-3d.glb base.glb kt.rig.json`, then `retarget.py` and `bake.mjs` as above. It keeps the 58 face shapes, renames the bones and makes every rest turn zero. Do not quantize positions: the face shapes are lost.
