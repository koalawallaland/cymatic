/* 3D VTuber studio room (three.js + three-vrm). Needs an import map for "three" and "three/addons/".
 *   import { mountStudioRoom3D } from "./room3d.js";
 *   const room = await mountStudioRoom3D(canvas, { theme: "bedroom", vrmUrl: "avatar.vrm" });
 *   room.setTheme("bedroom" | "sakura"), room.loadVRM(fileOrUrl), room.useMic(), room.stopMic(), room.destroy()
 *   room.useCamera(stream?) / room.stopCamera() / room.calibrate(): webcam face mocap (see mocap.js)
 *   room.setPose(pose | null): drive the avatar from any other tracker using the same pose shape
 * By default KT's own avatar art (kt-open.webp / kt-blink.webp) stands in front of the room, which is
 * rendered soft-focus behind her. Drop a .vrm file on the canvas to switch to a full 3D avatar.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { VRMLoaderPlugin, VRMUtils } from "./vendor/three-vrm.module.min.js";
import { createMocap } from "./mocap.js";

export const THEMES = { bedroom: "Purple bedroom studio", sakura: "Sakura train track" };

const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.02 }, o || {}));
const glow = (color, k) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: k || 1.6 });

function box(w, h, d, mat, x, y, z, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); if (parent) parent.add(m); return m;
}

/* ---------- screens drawn to canvas textures ---------- */
function makeScreen(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"), tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { c, g, tex, draw: (t, lv) => { draw(g, w, h, t, lv); tex.needsUpdate = true; } };
}

function buildBedroom() {
  const R = new THREE.Group();
  const W = 7, D = 6, H = 3.3, zb = -2.6; // back wall z
  // shell
  const wallMat = std(0x6a3dbb, { roughness: 0.95 }), floorMat = std(0xb89ae0, { roughness: 0.6 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); back.position.set(0, H / 2, zb); R.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(D, H), std(0x5f35a8, { roughness: 0.9 })); left.rotation.y = Math.PI / 2; left.position.set(-W / 2, H / 2, zb + D / 2); R.add(left);
  const right = new THREE.Mesh(new THREE.PlaneGeometry(D, H), std(0x5f35a8, { roughness: 0.9 })); right.rotation.y = -Math.PI / 2; right.position.set(W / 2, H / 2, zb + D / 2); R.add(right);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, zb + D / 2); R.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), std(0x2e1a5c)); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, zb + D / 2); R.add(ceil);
  // baseboard + wainscot stripe
  box(W, 0.12, 0.04, std(0xf3eaff), 0, 0.06, zb + 0.02, R);
  // neon strip around ceiling edge
  const neon = glow(0xff3fa8, 2.2);
  box(W, 0.05, 0.05, neon, 0, H - 0.18, zb + 0.05, R);
  box(0.05, 0.05, D, neon, -W / 2 + 0.05, H - 0.18, zb + D / 2, R);
  box(0.05, 0.05, D, neon, W / 2 - 0.05, H - 0.18, zb + D / 2, R);
  // diagonal accent lines on back wall (like the reference)

  // hex wall lights
  const hexes = [];
  const hg = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 6); hg.rotateX(Math.PI / 2); hg.rotateZ(Math.PI / 6);
  const cells = [[0, 0], [1, 0], [-0.5, 0.87], [0.5, 0.87], [1.5, 0.87], [0, 1.74], [1, 1.74], [0.5, 2.6], [2.5, 0.87], [2, 0]];
  cells.forEach((c, i) => {
    const m = new THREE.Mesh(hg, new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 1.8 }));
    m.position.set(1.4 + c[0] * 0.37, 0.8 + c[1] * 0.37, zb + 0.04); R.add(m); hexes.push(m);
  });
  // bookshelf (left of back wall)
  const wood = std(0xf3eaff, { roughness: 0.5 });
  for (let s = 0; s < 3; s++) box(1.9, 0.05, 0.3, wood, -1.7, 1.55 + s * 0.45, zb + 0.18, R);
  const bookCols = [0xff8fc8, 0x81d8d0, 0xffd36e, 0xc9a6ff, 0xff9a9a, 0xa5d6ff, 0xffffff];
  for (let s = 0; s < 3; s++) for (let b = 0; b < 12; b++) {
    const bh = 0.26 + ((b * 7 + s * 3) % 5) * 0.025;
    box(0.1, bh, 0.22, std(bookCols[(b + s) % bookCols.length], { roughness: 0.6 }), -2.55 + b * 0.145, 1.575 + s * 0.45 + bh / 2, zb + 0.18, R);
  }
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), std(0x4aa3d8)); globe.position.set(-0.95, 2.52, zb + 0.18); R.add(globe);
  // desk with two monitors
  const desk = new THREE.Group(); desk.position.set(-1.7, 0, zb + 0.5); R.add(desk);
  box(2.4, 0.06, 0.8, std(0xfaf5ff, { roughness: 0.35 }), 0, 0.75, 0, desk);
  [[-1.1, -0.3], [1.1, -0.3], [-1.1, 0.3], [1.1, 0.3]].forEach(p => box(0.05, 0.75, 0.05, std(0xe5d8f6), p[0], 0.375, p[1], desk));
  const scrMain = makeScreen(640, 360, (g, w, h, t, lv) => {
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#7a2fc9"); gr.addColorStop(1, "#ff5fb0");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff"; g.font = "700 22px sans-serif"; g.fillText("AVATAR BUILDER", 22, 36);
    g.fillStyle = "#ffffff55"; g.fillRect(0, 50, w, 2);
    g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath();
    for (let x = 0; x <= 60; x++) { const px = 30 + x * (w - 60) / 60, py = h * 0.62 + Math.sin(x * 0.45 + t * 6) * (10 + lv * 90) * Math.sin(x / 60 * Math.PI); x ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke();
  });
  const scrSide = makeScreen(320, 400, (g, w, h, t) => {
    g.fillStyle = "#1c1030"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) { const x = 16 + (i % 4) * 76, y = 20 + Math.floor(i / 4) * 74; g.fillStyle = `hsl(${(i * 47 + t * 20) % 360},70%,65%)`; g.fillRect(x, y, 64, 64); }
  });
  const mon = (sx, w, h, scr, rotY) => {
    const grp = new THREE.Group(); grp.position.set(sx, 0.78 + h / 2 + 0.12, -0.15); grp.rotation.y = rotY; desk.add(grp);
    box(w + 0.06, h + 0.06, 0.04, std(0x120a22), 0, 0, 0, grp);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: scr.tex })); sc.position.z = 0.025; grp.add(sc);
    box(0.05, 0.14, 0.04, std(0xd9c8f2), 0, -h / 2 - 0.07, -0.02, grp);
    box(0.3, 0.015, 0.16, std(0xd9c8f2), 0, -h / 2 - 0.14, 0.02, grp);
  };
  mon(-0.1, 0.9, 0.5, scrMain, 0.08);
  mon(0.65, 0.4, 0.5, scrSide, -0.2);
  box(0.6, 0.02, 0.2, std(0xffffff), -0.3, 0.79, 0.25, desk); // keyboard
  const tk = box(0.55, 0.02, 0.18, glow(0xff8fd0, 0.6), -0.3, 0.8, 0.25, desk); tk.scale.set(0.02, 1, 0.02); tk.visible = false;
  // chair
  const chair = new THREE.Group(); chair.position.set(-2.55, 0, zb + 1.3); R.add(chair);
  box(0.5, 0.08, 0.5, std(0xe0b9ff), 0, 0.5, 0, chair); box(0.5, 0.55, 0.06, std(0xe0b9ff), 0, 0.82, -0.23, chair); box(0.06, 0.5, 0.06, std(0x888099), 0, 0.25, 0, chair);
  // bed (right)
  const bed = new THREE.Group(); bed.position.set(2.25, 0, zb + 1.25); R.add(bed);
  box(2.0, 0.3, 2.3, std(0xefe4ff), 0, 0.15, 0, bed);
  box(1.95, 0.22, 2.2, std(0x8a5bd9, { roughness: 0.95 }), 0, 0.41, 0.05, bed);
  box(1.95, 0.9, 0.1, std(0xefe4ff), 0, 0.6, -1.1, bed);
  box(0.8, 0.14, 0.4, std(0xffd6ec, { roughness: 1 }), -0.45, 0.58, -0.8, bed);
  box(0.8, 0.14, 0.4, std(0xfff1f8, { roughness: 1 }), 0.45, 0.58, -0.8, bed);
  box(1.95, 0.05, 0.9, std(0xb892ff, { roughness: 1 }), 0, 0.54, 0.4, bed);
  // plush: cinnamoroll-ish cloud
  const plush = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), std(0xffffff, { roughness: 1 })); plush.position.set(0.55, 0.72, -0.55); bed.add(plush);
  // rug + plant + floor lamp glow
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), std(0xffb3dc, { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, 0.4); R.add(rug);
  const plant = new THREE.Group(); plant.position.set(-3.0, 0, zb + 0.35); R.add(plant);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.28, 16), std(0xffffff)); pot.position.y = 0.14; plant.add(pot);
  for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), std(0x6fcf97)); lf.scale.y = 1.8; lf.position.set(Math.sin(i * 1.2) * 0.14, 0.5 + (i % 3) * 0.14, Math.cos(i * 1.2) * 0.14); lf.rotation.set(Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4); plant.add(lf); }
  // lights
  const lights = new THREE.Group(); R.add(lights);
  lights.add(new THREE.HemisphereLight(0xe6ccff, 0x4a2c86, 0.5));
  const p1 = new THREE.PointLight(0xff4fae, 5, 9, 1.8); p1.position.set(0, 3.0, 0.5); lights.add(p1);
  const p2 = new THREE.PointLight(0x8fb4ff, 4, 8, 1.8); p2.position.set(2.2, 1.6, zb + 0.6); lights.add(p2);
  const p3 = new THREE.PointLight(0xffd6f0, 3, 6, 1.8); p3.position.set(-1.7, 1.5, zb + 1.2); lights.add(p3);
  const key = new THREE.DirectionalLight(0xffffff, 0.8); key.position.set(1.5, 2.8, 4); lights.add(key);

  return {
    group: R,
    cam: { pos: [0, 1.45, 4.0], look: [0, 1.15, -1.5] },
    camBust: { pos: [0.15, 1.4, 2.3], look: [0.25, 1.3, -2.6] },
    update(t, lv) {
      hexes.forEach((m, i) => { const c = new THREE.Color().setHSL(((t * 0.06 + i * 0.07) % 1), 0.85, 0.6); m.material.emissive.copy(c); m.material.emissiveIntensity = 1.1 + 0.4 * Math.sin(t * 1.6 + i) + lv * 1.6; });
      neon.emissiveIntensity = 1.5 + 0.3 * Math.sin(t * 2) + lv * 0.6;
      p1.intensity = 5 + lv * 6;
      scrMain.draw(t, lv); scrSide.draw(t, lv);
    }
  };
}

function buildSakura() {
  const R = new THREE.Group();
  // sky
  const sc = document.createElement("canvas"); sc.width = 4; sc.height = 256;
  const sg = sc.getContext("2d"), gr = sg.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "#f4b9dd"); gr.addColorStop(0.55, "#f7d9ee"); gr.addColorStop(1, "#d9c3ef");
  sg.fillStyle = gr; sg.fillRect(0, 0, 4, 256);
  const sky = new THREE.CanvasTexture(sc); sky.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 24, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false })); R.add(dome);
  // ground
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 120), std(0xb9a3c9, { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, -30); R.add(ground);
  // track bed
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 120), std(0x6e5a79, { roughness: 1 })); bed.rotation.x = -Math.PI / 2; bed.position.set(0, 0, -30); R.add(bed);
  for (let i = 0; i < 90; i++) box(1.9, 0.06, 0.22, std(0x4e3d57), 0, 0.04, 4 - i * 0.7, R);
  [-0.38, 0.38].forEach(x => box(0.07, 0.1, 120, std(0xe6dcf0, { metalness: 0.6, roughness: 0.35 }), x, 0.1, -30, R));
  // platform edge (like the reference's wooden platform)
  box(3, 0.25, 40, std(0xc9b49a, { roughness: 0.9 }), -3.1, 0.12, -10, R);
  box(0.12, 1.5, 0.12, std(0x6a4f66), -4.2, 0.9, -1.5, R);
  const sign = box(0.9, 0.35, 0.05, std(0xffffff), -4.2, 1.75, -1.5, R);
  // trees
  const blossom = [0xffb3d9, 0xffc9e3, 0xff9ccb, 0xffdcee];
  const rnd = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1, z = 3 - (i >> 1) * 4.2, x = side * (4.2 + rnd(i) * 2.4);
    const tree = new THREE.Group(); tree.position.set(x, 0, z); R.add(tree);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.4, 8), std(0x4a3548)); trunk.position.y = 1.2; tree.add(trunk);
    for (let k = 0; k < 7; k++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.9 + rnd(i * 9 + k) * 0.6, 14, 10), std(blossom[k % 4], { roughness: 1, emissive: 0xff7fbf, emissiveIntensity: 0.12 }));
      b.position.set((rnd(i + k * 3) - 0.5) * 2.2, 2.8 + rnd(i * 5 + k) * 1.2, (rnd(i * 2 + k) - 0.5) * 2.2); tree.add(b);
    }
  }
  // petals
  const N = 260, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) { pos.set([(Math.random() - 0.5) * 14, Math.random() * 6, 5 - Math.random() * 22], i * 3); vel.push([Math.random() * 6.28, 0.15 + Math.random() * 0.25]); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const petals = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffb7dc, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })); R.add(petals);
  // lights
  R.add(new THREE.HemisphereLight(0xfff0fa, 0xb89ad6, 1.25));
  const sun = new THREE.DirectionalLight(0xfff2e6, 2.0); sun.position.set(-3, 5, 4); R.add(sun);
  const rim = new THREE.PointLight(0xff9fd2, 8, 8, 1.6); rim.position.set(1.5, 2.2, -1.5); R.add(rim);

  return {
    group: R,
    fog: new THREE.Fog(0xf1d3ec, 10, 46),
    cam: { pos: [0, 1.4, 3.6], look: [0, 1.2, -6] },
    camBust: { pos: [0, 1.55, 3.4], look: [0, 1.7, -6] },
    update(t) {
      const p = pg.attributes.position;
      for (let i = 0; i < N; i++) {
        let y = p.getY(i) - vel[i][1] * 0.016;
        p.setX(i, p.getX(i) + Math.sin(t + vel[i][0]) * 0.004);
        if (y < 0) y = 6; p.setY(i, y);
      }
      p.needsUpdate = true;
    }
  };
}

const BlurShader = {
  uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2() } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv) * 0.227027;
      c += (texture2D(tDiffuse, vUv + dir * 1.3846) + texture2D(tDiffuse, vUv - dir * 1.3846)) * 0.316216;
      c += (texture2D(tDiffuse, vUv + dir * 3.2308) + texture2D(tDiffuse, vUv - dir * 3.2308)) * 0.070270;
      gl_FragColor = c; }`
};

export async function mountStudioRoom3D(canvas, opts) {
  opts = opts || {};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 150);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.6, 0.82);
  composer.addPass(bloom);
  const blurs = [1.2, 1.2, 2.6, 2.6].map((r, i) => { const p = new ShaderPass(BlurShader); p.userData = { r, horiz: i % 2 === 0 }; composer.addPass(p); return p; });
  composer.addPass(new OutputPass());

  const worlds = { bedroom: buildBedroom(), sakura: buildSakura() };
  Object.values(worlds).forEach(w => { w.group.visible = false; scene.add(w.group); });
  let theme = opts.theme in THEMES ? opts.theme : "bedroom";

  // foreground layer (drawn sharp over the soft-focus room)
  const fg = new THREE.Scene();
  fg.add(new THREE.HemisphereLight(0xffffff, 0xcdb6ff, 1.3));
  const fgKey = new THREE.DirectionalLight(0xffffff, 1.4); fgKey.position.set(1, 2.5, 3); fg.add(fgKey);
  const avatarRoot = new THREE.Group(); fg.add(avatarRoot);

  // KT's own avatar art, anchored to the bottom of the frame
  const ui = new THREE.Scene(), ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const artBase = new URL("./", import.meta.url);
  const texLoader = new THREE.TextureLoader();
  const loadTex = u => texLoader.loadAsync(u).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.premultiplyAlpha = true; t.needsUpdate = true; return t; });
  const art = opts.art || { open: new URL("kt-open.webp", artBase).href, blink: new URL("kt-blink.webp", artBase).href };
  const ART = { w: 900, h: 660, cx: 0.66 }; // character centre sits right of the image centre
  const artGeo = new THREE.PlaneGeometry(1, 1); artGeo.translate(0, 0.5, 0);
  const artMat = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthTest: false, premultipliedAlpha: true });
  const artMesh = new THREE.Mesh(artGeo, artMat); artMesh.visible = false;
  const artPivot = new THREE.Group(); artPivot.add(artMesh); ui.add(artPivot); // pivot sits under the character, not the image centre
  // soft coloured glow behind her so she sits in the room's light
  const gc = document.createElement("canvas"); gc.width = gc.height = 128;
  const gg = gc.getContext("2d"), rg = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,255,255,.55)"); rg.addColorStop(1, "rgba(255,255,255,0)"); gg.fillStyle = rg; gg.fillRect(0, 0, 128, 128);
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, toneMapped: false, depthTest: false, blending: THREE.AdditiveBlending }));
  halo.renderOrder = -1; ui.add(halo);
  let texOpen = null, texBlink = null;
  Promise.all([loadTex(art.open), loadTex(art.blink).catch(() => null)]).then(([a, b]) => { texOpen = a; texBlink = b; artMat.map = a; artMat.needsUpdate = true; artMesh.visible = !vrm; }).catch(() => {});

  let vrm = null;
  const loader = new GLTFLoader(); loader.register(p => new VRMLoaderPlugin(p));
  async function loadVRM(src) {
    const url = typeof src === "string" ? src : URL.createObjectURL(src);
    let gltf; try { gltf = await loader.loadAsync(url); } finally { if (typeof src !== "string") URL.revokeObjectURL(url); }
    const v = gltf.userData.vrm; if (!v) throw new Error("not a VRM file");
    VRMUtils.removeUnnecessaryVertices(gltf.scene);
    VRMUtils.rotateVRM0 && VRMUtils.rotateVRM0(v);
    if (vrm) avatarRoot.remove(vrm.scene);
    vrm = v; avatarRoot.add(vrm.scene); artMesh.visible = false; halo.visible = false;
    vrm.scene.traverse(o => { o.frustumCulled = false; });
    const L = vrm.humanoid.getNormalizedBoneNode("leftUpperArm"), Rr = vrm.humanoid.getNormalizedBoneNode("rightUpperArm");
    if (L) L.rotation.z = -1.15; if (Rr) Rr.rotation.z = 1.15;
    if (vrm.lookAt) vrm.lookAt.target = camera;
    applyTheme();
    return v;
  }
  if (opts.vrmUrl) fetch(opts.vrmUrl, { method: "HEAD" }).then(r => { if (r.ok) return loadVRM(opts.vrmUrl); }).catch(() => {});

  canvas.addEventListener("dragover", e => e.preventDefault());
  canvas.addEventListener("drop", e => {
    e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files[0];
    if (f && /\.vrm$/i.test(f.name)) loadVRM(f).catch(() => {});
  });

  // mic
  let analyser = null, buf = null, micCtx = null, micStream = null, smooth = 0;
  function useMic() {
    if (analyser) return Promise.resolve(true);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error("no mic API"));
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
      micStream = s; micCtx = new (window.AudioContext || window.webkitAudioContext)();
      analyser = micCtx.createAnalyser(); analyser.fftSize = 512; buf = new Uint8Array(analyser.fftSize);
      micCtx.createMediaStreamSource(s).connect(analyser); return true;
    });
  }
  function stopMic() { if (micStream) micStream.getTracks().forEach(t => t.stop()); if (micCtx) micCtx.close(); micStream = micCtx = analyser = null; }
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function level(t) {
    let l = 0;
    if (opts.getLevel) { try { l = +opts.getLevel() || 0; } catch (e) { l = 0; } }
    else if (analyser) { analyser.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; } l = Math.min(1, Math.sqrt(s / buf.length) * 5); }
    else if (!reduce) l = Math.max(0, Math.sin(t * 2.1) * Math.sin(t * 0.7)) * 0.4;
    smooth += (l - smooth) * 0.35; return smooth;
  }

  // motion capture: webcam (mocap.js) or an outside driver via setPose()
  const mocap = createMocap(opts.mocap);
  let extPose = null;
  const livePose = () => (extPose && extPose.tracking ? extPose : mocap.pose.tracking ? mocap.pose : null);

  const baseLook = new THREE.Vector3();
  let basePos = [0, 1.4, 4], W = 300, H = 300;
  function applyTheme() {
    Object.entries(worlds).forEach(([k, w]) => { w.group.visible = k === theme; });
    const w = worlds[theme], bed = theme === "bedroom";
    scene.fog = w.fog || null; scene.background = bed ? new THREE.Color(0x1b1030) : null;
    avatarRoot.position.set(0, 0, bed ? 0.4 : 0.2);
    bloom.strength = bed ? 0.45 : 0.2; bloom.threshold = bed ? 0.9 : 0.95;
    const c = vrm ? w.cam : w.camBust; basePos = c.pos; baseLook.set(...c.look);
    artMat.color.set(bed ? 0xf4eaff : 0xfff5f3);
    halo.material.color.set(bed ? 0xc77dff : 0xffc4e2);
    layout();
  }
  function layout() {
    const a = W / H, soft = vrm ? 0 : 1;
    ortho.left = -a; ortho.right = a; ortho.updateProjectionMatrix();
    blurs.forEach(p => { p.enabled = !!soft; p.uniforms.dir.value.set(p.userData.horiz ? p.userData.r / W : 0, p.userData.horiz ? 0 : p.userData.r / H); });
    let h = 1.82; const charW = 0.68 * (ART.w / ART.h); // visible character width in plane-height units
    h = Math.min(h, (2 * a * 1.08) / charW);
    artMesh.userData.h = h; artMesh.userData.w = h * ART.w / ART.h;
    artMesh.userData.x = -(ART.cx - 0.5) * artMesh.userData.w;
    halo.scale.set(h * 1.9, h * 1.9, 1); halo.position.set(0, -1 + h * 0.62, 0);
  }
  let mx = 0, my = 0;
  const onMove = e => { const r = canvas.getBoundingClientRect(); mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2)); my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2)); };
  window.addEventListener("pointermove", onMove);

  function resize() {
    const r = canvas.getBoundingClientRect(); W = Math.max(280, r.width); H = Math.max(220, r.height);
    renderer.setSize(W, H, false); composer.setSize(W, H); camera.aspect = W / H;
    camera.fov = W / H < 1 ? 62 : 48; camera.updateProjectionMatrix(); layout();
  }
  applyTheme();
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  const clock = new THREE.Clock(); let raf = 0, nextBlink = 2.5, blinkT = 0;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, lv = level(t);
    worlds[theme].update(t, lv);
    camera.position.set(basePos[0] + mx * 0.22 + (reduce ? 0 : Math.sin(t * 0.2) * 0.07), basePos[1] - my * 0.07, basePos[2]);
    camera.lookAt(baseLook);
    const breathe = reduce ? 0 : Math.sin(t * 1.7);
    nextBlink -= dt; if (nextBlink < 0) { blinkT = 0.13; nextBlink = 2.2 + Math.random() * 3.5; }
    blinkT = Math.max(0, blinkT - dt);
    const mp = livePose();
    if (vrm) {
      const h = vrm.humanoid, n = k => h.getNormalizedBoneNode(k);
      n("spine") && (n("spine").rotation.x = breathe * 0.015);
      if (mp) {
        const hd = n("head"), nk = n("neck"), sp = n("spine");
        if (hd) hd.rotation.set(-mp.pitch * 0.6, mp.yaw * 0.6, mp.roll * 0.6);
        if (nk) nk.rotation.set(-mp.pitch * 0.4, mp.yaw * 0.4, mp.roll * 0.4);
        if (sp) { sp.rotation.y = mp.yaw * 0.15; sp.rotation.z = mp.roll * 0.15 - mp.x * 0.12; }
      } else n("head") && n("head").rotation.set(0, reduce ? 0 : Math.sin(t * 0.6) * 0.12, 0);
      n("leftUpperArm") && (n("leftUpperArm").rotation.z = -1.15 + breathe * 0.02);
      n("rightUpperArm") && (n("rightUpperArm").rotation.z = 1.15 - breathe * 0.02);
      const em = vrm.expressionManager;
      if (em && mp) {
        em.setValue("blink", 0); em.setValue("blinkLeft", Math.min(1, mp.blinkLeft * 1.3)); em.setValue("blinkRight", Math.min(1, mp.blinkRight * 1.3));
        em.setValue("aa", Math.min(1, Math.max(mp.mouthOpen * 1.5, analyser ? lv * 1.6 : 0))); em.setValue("happy", Math.min(1, mp.smile));
      } else if (em) { em.setValue("blinkLeft", 0); em.setValue("blinkRight", 0); em.setValue("happy", 0); em.setValue("aa", Math.min(1, lv * 1.6)); em.setValue("blink", blinkT > 0 ? 1 : 0); }
      vrm.update(dt);
    } else if (texOpen) {
      const u = artMesh.userData;
      const shut = mp ? (mp.blinkLeft + mp.blinkRight) / 2 > 0.5 : blinkT > 0 && !reduce;
      const tex = shut && texBlink ? texBlink : texOpen;
      if (artMat.map !== tex) { artMat.map = tex; }
      if (mp) { // the art is flat, so a head turn becomes lean, slide and a slight squash
        const talk = Math.max(mp.mouthOpen, analyser ? lv : 0);
        const rot = Math.max(-0.14, Math.min(0.14, mp.roll * 0.6 - mp.yaw * 0.08));
        const grow = 1.05; // a little bigger, and sunk as she leans, so the cut bottom edge of the art never shows
        artMesh.scale.set(u.w * grow * (1 - Math.min(0.06, Math.abs(mp.yaw) * 0.09)), u.h * grow * (1 + breathe * 0.004 + talk * 0.02 - mp.pitch * 0.03), 1);
        artPivot.position.set(mp.x * 0.2 + mp.yaw * 0.14, -1 - 0.03 - Math.abs(Math.sin(rot)) * 0.4 * u.w + Math.min(0.02, mp.y * 0.08), 0);
        artPivot.rotation.z = rot;
      } else {
        artMesh.scale.set(u.w * (1 + lv * 0.006), u.h * (1 + breathe * 0.004 + lv * 0.012), 1);
        artPivot.position.set(-mx * 0.035, -1 - 0.01 + my * 0.01, 0);
        artPivot.rotation.z = reduce ? 0 : Math.sin(t * 0.8) * 0.008;
      }
      artMesh.position.x = u.x * (artMesh.scale.x / u.w);
      halo.material.opacity = 0.5 + lv * 0.5;
    }
    composer.render();
    renderer.clearDepth();
    if (vrm) renderer.render(fg, camera); else renderer.render(ui, ortho);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    themes: THEMES,
    setTheme(n) { if (n in THEMES) { theme = n; applyTheme(); } },
    getTheme: () => theme,
    loadVRM, useMic, stopMic, mocap,
    useCamera: source => mocap.start(source),
    stopCamera: () => mocap.stop(),
    calibrate: () => mocap.calibrate(),
    setPose(p) { extPose = p || null; },
    destroy() { cancelAnimationFrame(raf); stopMic(); mocap.stop(); ro.disconnect(); window.removeEventListener("pointermove", onMove); renderer.dispose(); }
  };
}
