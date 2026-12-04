# Cymatic / KT live face — implementation and research

## Evidence this can run in a browser
- [Google MediaPipe Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker): 478 landmarks, 52 expression coefficients, canonical face transform; VIDEO-mode tracking with one face.
- [Web API](https://developers.google.com/edge/api/mediapipe/js/tasks-vision.facelandmarker): video inference and monotonic timestamps. Inference is synchronous, so this page prefers a single-frame worker with a GPU/CPU main-thread fallback.
- [Kalidoface 2D](https://github.com/yeemachine/kalidoface-2d) and [Kalidoface 3D](https://github.com/yeemachine/kalidoface-3d): examples of browser-native webcam VTubing with Live2D and VRM, respectively.
- [KalidoKit](https://github.com/yeemachine/kalidokit): former landmark-to-rig solver; developer marks it deprecated in favor of MediaPipe.
- [Browser VTuber](https://github.com/Galantryas/browser-vtuber): browser tracking, scene overlays, three.js avatars.
- [Three.js Matrix4](https://threejs.org/docs/#api/en/math/Matrix4): column-major element order; solver checks homogeneous matrix packing and strips scale.
- [Rigging tutorial by Punniz](https://www.youtube.com/watch?v=lEKzLs1ExpY): layered avatar art, mesh/deformer setup, eye and mouth parameters and physics. The creator links Instagram @punniz1; public Instagram reel contents could not be independently retrieved.
- [Live2D face-tracking test tutorial by MrAyeshen](https://www.youtube.com/watch?v=eRcAhpu4NWg): Live2D Cubism + VTube Studio tracking; useful reference for production rigging, not a web runtime.

## Applied to KT
A missing @mall/dream-glb import map entry was preventing the shared Mall World models from importing reliably. It is registered now. The 3D render loop drives the actual shared procedural KT / Koala geometry; no sample character, upload button, or simulated animation while tracking. Median neutral calibration, independent eyelids, landmark/blendshape fusion for mouth and blinks, head rotation, pupils, brows, cheek and lip shape, time-normalized smoothing, and stale-frame handling. If WebGL fails, the reference is explicitly labeled as art, not a live rig.

Camera-only HTTPS stage; no camera frames uploaded. Local model/runtime downloaded from cdn.jsdelivr.net and storage.googleapis.com. Camera permissions are required, and screen sharing / second camera support vary by browser. Game Night uses window sharing; Makerspace uses a separate camera; After Hours and Crynet have distinct stage presets with optional share feeds. Stage Only is intended for OBS/window capture; audio, encoding, and streaming destinations remain external. No automatic broadcasting. 

## Verification
Pure JavaScript tests covered both matrix layouts, neutral calibration, independent blinks, jaw, gaze, head orientation, filtering and direct KT / Koala geometry updates using the site's Three.js r170. Browser/camera testing on real hardware remains necessary.
