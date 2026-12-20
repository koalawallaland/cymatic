// Splat Test: can a 3D scan (Gaussian splats) run well on KT's phone and Coco's iPad?
// Shows the lantern gate (made in code, see lantern-gate.js) and lets you open your own .ply / .spz / .sog scan.
// Renderer: Gaussian Splat Lite by William Liu, Apache-2.0. Uses WebGPU where the browser has it, WebGL2 otherwise.
import * as THREE from 'three';
import { WebGPURenderer } from 'three/webgpu';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GaussianSplatRenderer, SplatMesh } from 'gaussian-splat-lite';
import { makeLanternGate } from './lantern-gate.js?v=1';

const $ = id => document.getElementById(id);
const canvas = $('c'), stats = $('stats'), note = $('note');
const say = (en, zh = '') => { note.textContent = en; if (zh) { const s = document.createElement('span'); s.className = 'zh'; s.lang = 'zh-Hant'; s.textContent = ' ' + zh; note.append(s); } };
const phone = matchMedia('(pointer:coarse)').matches;

let renderer, backend = 'WebGL2';
try {
  renderer = new WebGPURenderer({ canvas, antialias: false });
  await renderer.init();
  backend = renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2';
} catch (e) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
}
renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0d0616);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.05, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.maxDistance = 40; controls.minDistance = .4;
scene.add(new GaussianSplatRenderer({ renderer }));

let mesh = null;
const frame = box => {             // look at the whole model from a comfortable distance
  const c = box.getCenter(new THREE.Vector3()), r = Math.max(.5, box.getSize(new THREE.Vector3()).length() / 2);
  controls.target.copy(c); camera.position.copy(c).add(new THREE.Vector3(.25, .12, 1).normalize().multiplyScalar(r * 1.25)); controls.update();
};
async function show(options, label) {
  say('Loading…', '載入中');
  const next = new SplatMesh(options);
  scene.add(next);
  try { await next.initialized; }
  catch (e) { next.removeFromParent(); next.dispose?.(); say('That file did not open. Try a .ply, .spz or .sog scan.', '這個檔案打不開，請試試 .ply、.spz 或 .sog。'); return false; }
  if (mesh) { mesh.removeFromParent(); mesh.dispose(); }
  mesh = next;
  if (label === 'gate') { controls.target.set(0, 1.6, 0); camera.position.set(1.4, 1.9, camera.aspect > 1 ? 6.2 : 9.5); controls.update(); }
  else frame(mesh.getBoundingBox());
  note.textContent = '';
  return true;
}

const gate = () => show({ fileBytes: makeLanternGate({ count: phone ? 60000 : 90000 }), fileName: 'lantern-gate.ply', maxSh: 0 }, 'gate').then(() => { $('home').hidden = true; });
$('home').onclick = gate;
$('file').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  if (await show({ file }, 'scan')) $('home').hidden = false;
  e.target.value = '';
};

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight, false); });

let frames = 0, last = performance.now(), fps = 0;
const draw = () => {
  controls.update(); renderer.render(scene, camera);
  frames++; const now = performance.now();
  if (now - last >= 1000) { fps = Math.round(frames * 1000 / (now - last)); frames = 0; last = now;
    stats.textContent = `${mesh ? mesh.numSplats.toLocaleString() : 0} points · ${fps} fps · ${backend}`; }
};
if (new URLSearchParams(location.search).has('debug')) window.__splat = { renderer, scene, camera, controls, draw, get mesh() { return mesh; }, get fps() { return fps; }, backend };
await gate();
renderer.setAnimationLoop(draw);
