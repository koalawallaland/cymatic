// Three pixel-art koala portraits in ornate frames, hung on the atrium's back wall.
// Drawn in code on small canvases and shown with nearest-neighbour filtering.
import * as THREE from 'three';
import { KOALA_CROWN, PAL, paint } from './pd-sprites.js';

const LOOKS = [
  {}, // lavender
  { g: '#f0b9d8', w: '#fff3fa', p: '#fff3fa' }, // pink
  { g: '#c3e3d4', w: '#f3fff9', p: '#f6b6d6' }, // mint
];

function portraitTexture(swap) {
  const W = 44, H = 52;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#241c2e'; ctx.fillRect(0, 0, W, H);
  // diamond-lattice wallpaper inside the frame
  ctx.fillStyle = '#3a2d4b';
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    if ((x + y) % 8 === 0 || (x - y + 64) % 8 === 0) ctx.fillRect(x, y, 1, 1);
  }
  paint(ctx, KOALA_CROWN, PAL, 6, 14, 2, swap);
  // frame: pale outer ring, dark gap, lavender inner ring, pink studs at the corners
  const ring = (inset, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(inset, inset, W - inset * 2, 1);
    ctx.fillRect(inset, H - inset - 1, W - inset * 2, 1);
    ctx.fillRect(inset, inset, 1, H - inset * 2);
    ctx.fillRect(W - inset - 1, inset, 1, H - inset * 2);
  };
  ring(0, '#f4ecfb'); ring(1, '#f4ecfb'); ring(2, '#2a2233'); ring(3, '#b9a6d6');
  ctx.fillStyle = '#eba9d0';
  for (const [x, y] of [[1, 1], [W - 3, 1], [1, H - 3], [W - 3, H - 3]]) ctx.fillRect(x, y, 2, 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

export function mountPortraits(scene) {
  const geometry = new THREE.PlaneGeometry(2.6, 2.6 * 52 / 44);
  const group = new THREE.Group();
  [-6, 0, 6].forEach((x, i) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: portraitTexture(LOOKS[i]) }));
    mesh.position.set(x, 2.5, 23.78); // just in front of the atrium's back wall
    mesh.rotation.y = Math.PI;         // face into the atrium
    group.add(mesh);
  });
  scene.add(group);
  return group;
}
