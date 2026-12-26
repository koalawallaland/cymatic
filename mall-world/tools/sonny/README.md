# Sonny's 3D model

`build.py` makes `mall-world/models/sonny.glb`: the body and face of **Vivi** and the pigtails and shoes of **HairSample_Female**,
two sample models by the VRoid Project (pixiv), released as CC0 (public domain), repainted from Coco's drawing of Sonny.

    git clone --depth 1 https://github.com/madjin/vrm-samples /tmp/vrm-samples
    python3 build.py        # needs numpy, scipy, opencv-python-headless, pillow

Bones use the same names as KT's (Pelvis, ShoulderL, KneeR, Head ...), plus TailL0-2 and TailR0-2 for the pigtails.
Face shapes: blink, blinkLeft, blinkRight, joy, wide, smile, grin, sad, aa, ih, ou, ee, oh, browUp, browSad, browHappy, browAngry.
She stands on y=0, faces +z, arms straight out at rest.
