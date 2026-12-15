# Detailed KT — unified rig prototype

The original `mall-world/models/kt.glb` is the deployed Dec 2 revision, SHA-256
`b4d139e0377b58dc41e1a9da3ec2d02a5861f900adacc8fe1db7678c1dfce2dc`.
The face patch is fitted only to those exact bytes. Do not apply it blindly to another revision.

## What is real

The stage loads the actual textured player mesh with its original 17-joint skeleton,
weights, geometry, material and Idle/Walk/Run clips. Before Three.js parses the GLB,
the browser appends nine sparse POSITION morph targets, all zero at rest, and a
head-parented mouth-interior insert. No game file, game runtime or manifest is changed.
The export button makes a real GLB with those morphs and the original locomotion clips,
suitable for Blender import and further authoring. The existing face solver drives
independent eyelids, corner smiles, brows, pucker/stretch, jaw and the original Head bone.
Classic procedural KT and Koala are still selectable. Mic mode requests audio only on
click, uses local volume for jaw movement, and does not record, upload or broadcast audio.

## Known limitations and next authoring step

This is a fitted prototype, not an ARKit-certified or VRM/Live2D rig. The original
eyes and lips are baked into a continuous face texture: the blink deforms that
surface and the mouth insert is a curved approximation, not a modeled oral cavity.
Independent pupil gaze, lower brows, articulate teeth/tongue, hair/wing physics,
rotating narutomaki, correctives, finger rig and VRM/FBX exports are not complete.
Full-quality rigging needs the latest editable head and separated eyelid/eye/mouth
topology. Keep the original body weights, joint names, and animations. Refit this patch
or replace it with artist-authored morphs after receiving the updated model; do not
swap the shipped game asset without regression tests and KT's approval.

## Verification

Run `node --test tests/kt-detailed-rig.test.mjs` from the repo root. The checksum and
byte-for-byte original BIN/skin/clip comparison are intentional guards. Camera
tracking on a real Mac/iPhone and expressions at nonfrontal angles require user
playtest. No paid generation or credits were used.
