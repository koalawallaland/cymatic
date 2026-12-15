# Winged Innocence — KT's local portrait rig

The owner-supplied Meshy bust is a separate, original streaming sculpt. It is kept
outside this public repository. This stage accepts only the fitted, optimized,
self-contained GLB with the expected bone names and morph dictionary. Select
**Choose Winged KT GLB** and load the rigged export from the user's saved files.
The model is parsed locally, not uploaded. The existing local webcam solver and
mic-driven rehearsal mode drive the portrait; switching back to game KT, classic
KT or Koala still works. The 21.5 MB optimized GLB remains separate from the
shipped Mall World player asset.

The fitted mesh has 404,107 triangles before accessories (the source had 2,885,358),
15 facial targets, 10 portrait joints (root, chest, neck, head, four hair joints,
two wings), and two separately sculpted rotating narutomaki inserts. Eyes and
mouth are still contained in the generated textured sculpt, so the morphs deform
the existing painted surface rather than separate eyelids, globes or lips. Mouth
interior is a fitted surface. Hair and wing follow-through are provisional weighted
secondary motion, not cloth simulation or collision. Independent iris tracking is
not yet supported. The new portrait is not a replacement for the full-body game rig,
and is not a production-ready VRM or Live2D model.

Verified in Blender 4.3.2 and the Rig Lab's Chromium rehearsal controls: local
loading, neutral, wink, talk, turn, smile. Some side-angle hair and mouth artefacts
remain; real-device tracking, optimization and artist-authored topology need review.
No paid generation and no new model files in the repo.
