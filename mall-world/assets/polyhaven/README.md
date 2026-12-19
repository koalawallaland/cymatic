# Poly Haven assets (CC0)

Scanned materials and models from [Poly Haven](https://polyhaven.com), released under CC0 (public domain). Credit is
not required; it is given anyway. Used by the Receiving Level (`hillsdale.html`) and the real-map districts
(`district.html`).

- `tex/<name>/` — colour (`diff.jpg`, 1k), OpenGL normal (`nor.jpg`, 1k) and roughness (`rough.jpg`, 512 px), resized
  from the 2k downloads: garage_floor, concrete_wall_008, precast_concrete_wall, painted_metal_shutter, asphalt_02,
  concrete_pavement, white_plaster_02, marble_01, herringbone_parquet, velour_velvet.
- `props/<name>.glb` — the 1k glTF models, converted to GLB with 512 px WebP textures (gltf-transform `optimize`), and
  the heavy ones cut down with meshoptimizer's sloppy simplifier so a phone can draw a few hundred copies.

Downloaded on KT's Mac (polyhaven.com was allowed for this on 2026-12-19); the scripts are in
`~/Documents/mall-world-tools/polyhaven/`.
