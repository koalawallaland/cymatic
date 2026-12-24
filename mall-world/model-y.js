// model-y.js — KT's Model Y. Shape made with Meshy from a description (KT's credits, 23 Dec 2026); parts, paint, glass, lamps and door
// are ours (tools/car/model_y.mjs). Charcoal with a pearl that turns as the light moves (KT).
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
let file = null;
// KT's plate: SM00TH and a brain (KT, 23 Dec). The brain is the phone's or computer's own emoji.
function plateTexture() {
  const c = document.createElement('canvas'), w = c.width = 512, h = c.height = 256, g = c.getContext('2d'); g.fillStyle = '#f4eef8'; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#8f7fc4'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#6a58a8'; g.font = 'italic 34px Georgia,serif'; g.textAlign = 'center'; g.fillText('Mission Beach', w / 2, 50); g.fillStyle = '#2a2050'; g.textAlign = 'left'; g.textBaseline = 'middle';
  const brain = '88px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif', y = h / 2 + 22; let px = 140; g.font = brain; const b = g.measureText('🧠').width;
  do g.font = `800 ${--px}px "Arial Narrow","Helvetica Neue",Arial,sans-serif`; while (g.measureText('SM00TH').width + b + 14 > w - 52);
  const t = g.measureText('SM00TH').width, x = (w - t - b - 14) / 2; g.fillText('SM00TH', x, y); g.strokeStyle = '#2a2050'; g.lineWidth = px * .07;
  for (const k of ['SM', 'SM0']) { const z = x + g.measureText(k).width, q = g.measureText('0').width; g.beginPath(); g.moveTo(z + q * .36, y + px * .2); g.lineTo(z + q * .64, y - px * .16); g.stroke(); }
  g.font = brain; g.fillText('🧠', x + t + 14, y + 1); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8; return m;
}
export async function loadModelY({ env = null, envMapIntensity = 1, plate = true } = {}) {
  const g = (await (file ??= new GLTFLoader().loadAsync(new URL('./models/model-y.glb?v=1', import.meta.url).href))).scene.clone(true);
  const S = (color, roughness, metalness, more) => new T.MeshStandardMaterial({ color, roughness, metalness, envMap: env, envMapIntensity, ...more });
  const paint = new T.MeshPhysicalMaterial({ color: '#2a2b34', roughness: .38, metalness: .42, clearcoat: 1, clearcoatRoughness: .04, iridescence: .5, iridescenceIOR: 1.5, iridescenceThicknessRange: [300, 460], envMap: env, envMapIntensity: envMapIntensity * .72, side: T.DoubleSide });
  const M = { paint, glass: S('#06070b', .05, .55, { envMapIntensity: envMapIntensity * 1.25, side: T.DoubleSide }), trim: S('#0c0d10', .82, 0, { side: T.DoubleSide }), head: S('#e6ecf6', .12, .2, { emissive: '#fff3dc', emissiveIntensity: .7 }), tail: S('#7a0c18', .3, 0, { emissive: '#ff1e3c', emissiveIntensity: 1 }), lens: S('#3a0610', .14, .2, { emissive: '#ff1e3c', emissiveIntensity: .06 }), tyre: S('#0f0f12', .92, 0), rim: S('#7d8089', .34, .9), disc: S('#2c2d33', .5, .8) };
  g.traverse(o => { if (o.isMesh) { o.material = M[o.material.name] ?? M.trim; o.castShadow = true; } });
  const root = new T.Group(), shell = new T.Group(), hubs = [], wheels = [], one = g.getObjectByName('WheelFrontL'); root.name = 'model-y'; root.add(shell);
  for (const n of ['WheelFrontL', 'WheelFrontR', 'WheelRearL', 'WheelRearR']) { const at = g.getObjectByName(n), hub = new T.Group(), w = one.clone(true); hub.position.copy(at.position); w.position.set(0, 0, 0); const spin = new T.Group(); if (n.endsWith('R')) w.rotation.y = Math.PI; spin.add(w); hub.add(spin); root.add(hub); hubs.push(hub); wheels.push(spin); }
  const body = g.getObjectByName('body'), door = g.getObjectByName('driver-door'); shell.add(body, door);
  // what an open door shows: a seat, a floor and a dark cabin
  const seat = S('#e9e4dc', .7, 0), dark = M.trim, box = (m, x, y, z, w, h, d) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); shell.add(o); return o; };
  box(dark, 0, .4, -.2, 1.55, .06, 1.9); box(seat, -.42, .6, -.2, .52, .16, .55); box(seat, -.42, .92, .08, .5, .6, .14).rotation.x = .18; box(dark, .1, .75, .2, .9, .9, .05);
  if (plate) {   // set on the tailgate, tipped to lie on it
    root.updateMatrixWorld(true); const ray = new T.Raycaster(), touch = y => { ray.set(new T.Vector3(0, y, 6), new T.Vector3(0, 0, -1)); return ray.intersectObject(body, true)[0]?.point.z; }, a = touch(.76), b = touch(.9);
    if (a && b) { const p = new T.Mesh(new T.PlaneGeometry(.34, .17), new T.MeshStandardMaterial({ map: plateTexture(), color: '#b9b4c4', roughness: .6, emissive: '#fff', emissiveIntensity: .16 })); p.material.emissiveMap = p.material.map; p.name = 'plate'; p.position.set(0, .83, Math.max(a, b, (a + b) / 2) + .012); p.rotation.x = -Math.atan2(a - b, .14); shell.add(p); }
  }
  const handle = new T.Object3D(); handle.name = 'driver-handle'; handle.position.set(-.955 - door.position.x, .9, -.05 - door.position.z); door.add(handle);
  return { root, shell, door, hubs, wheels, paint, mats: M };
}
