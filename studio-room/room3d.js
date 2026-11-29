/* 3D VTuber studio room (three.js + three-vrm). Needs an import map for "three" and "three/addons/".
 *   import { mountStudioRoom3D } from "./room3d.js";
 *   const room = await mountStudioRoom3D(canvas, { theme: "bedroom", vrmUrl: "avatar.vrm" });
 *   room.setTheme("bedroom" | "sakura"), room.loadVRM(fileOrUrl), room.useMic(), room.stopMic(), room.destroy()
 * Drop a .vrm file on the canvas to swap the avatar. Without one, a stand-in anime avatar is shown.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { VRMLoaderPlugin, VRMUtils } from "./vendor/three-vrm.module.min.js";

export const THEMES = { bedroom: "Purple bedroom studio", sakura: "Sakura train track" };

const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.02 }, o || {}));
const glow = (color, k) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: k || 1.6 });
const toon = (color) => new THREE.MeshToonMaterial({ color });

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

/* ---------- stand-in anime avatar (used until a .vrm is loaded) ---------- */
function buildStandIn() {
  const g = new THREE.Group();
  const skin = toon(0xffe3d6), hair = toon(0xf79cc8), white = toon(0xffffff), pinkTop = toon(0xffc2dc), shoe = toon(0xffa6cf);
  // legs: white thigh-high socks
  [-0.09, 0.09].forEach(x => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.05, 0.72, 14), white); leg.position.set(x, 0.42, 0); g.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), shoe); foot.scale.set(1, 0.55, 1.5); foot.position.set(x, 0.045, 0.03); g.add(foot);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.09, 14), skin); thigh.position.set(x, 0.8, 0); g.add(thigh);
  });
  // skirt
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.27, 0.22, 20, 1, true), white); skirt.position.y = 0.9; skirt.material.side = THREE.DoubleSide; g.add(skirt);
  const frill = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.025, 8, 28), toon(0xffd6e8)); frill.rotation.x = Math.PI / 2; frill.position.y = 0.79; g.add(frill);
  // torso + crop top
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.34, 16), pinkTop); torso.position.y = 1.15; g.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 12), pinkTop); chest.scale.set(1, 0.7, 0.75); chest.position.y = 1.27; g.add(chest);
  // arms
  const arms = [];
  [-1, 1].forEach(s => {
    const a = new THREE.Group(); a.position.set(s * 0.165, 1.3, 0); a.rotation.z = s * 0.2; g.add(a);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.2, 12), pinkTop); sleeve.position.y = -0.1; a.add(sleeve);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.3, 10), skin); arm.position.y = -0.35; a.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), skin); hand.position.y = -0.52; a.add(hand);
    arms.push(a);
  });
  // head
  const head = new THREE.Group(); head.position.y = 1.56; g.add(head);
  const face = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 18), skin); face.scale.set(0.95, 1.0, 0.95); head.add(face);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 18), hair); back.position.set(0, 0.01, -0.025); head.add(back);
  const bangs = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), hair); bangs.position.set(0, 0.03, 0.02); bangs.rotation.x = 0.25; head.add(bangs);
  [-1, 1].forEach(s => {
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.2, 4, 8), hair); lock.position.set(s * 0.125, -0.07, 0.07); head.add(lock);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.5, 6, 10), hair); tail.position.set(s * 0.17, -0.22, -0.03); tail.rotation.z = s * 0.08; head.add(tail);
    // eyes
    const eye = new THREE.Mesh(new THREE.CircleGeometry(0.026, 20), new THREE.MeshBasicMaterial({ color: 0x4b2f6b })); eye.scale.set(0.8, 1.25, 1); eye.position.set(s * 0.05, -0.005, 0.122); head.add(eye);
    const shine = new THREE.Mesh(new THREE.CircleGeometry(0.009, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); shine.position.set(s * 0.05 + 0.008, 0.012, 0.124); head.add(shine);
    const cheek = new THREE.Mesh(new THREE.CircleGeometry(0.02, 14), new THREE.MeshBasicMaterial({ color: 0xff9fb8, transparent: true, opacity: 0.55 })); cheek.position.set(s * 0.085, -0.045, 0.118); cheek.scale.set(1.2, 0.7, 1); head.add(cheek);
    // headphone cups
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20), toon(0xffffff)); cup.rotation.z = Math.PI / 2; cup.position.set(s * 0.15, 0, 0); head.add(cup);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.045, 20), toon(0xff8fc8)); pad.rotation.z = Math.PI / 2; pad.position.set(s * 0.155, 0, 0); head.add(pad);
  });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.011, 8, 32, Math.PI), toon(0xffffff)); band.position.y = 0.02; head.add(band);
  const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), new THREE.MeshBasicMaterial({ color: 0x8a3a62 })); mouth.position.set(0, -0.06, 0.124); head.add(mouth);
  return { object: g, head, mouth, arms };
}

export async function mountStudioRoom3D(canvas, opts) {
  opts = opts || {};
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 150);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.6, 0.82);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  const worlds = { bedroom: buildBedroom(), sakura: buildSakura() };
  Object.values(worlds).forEach(w => { w.group.visible = false; scene.add(w.group); });
  let theme = opts.theme in THEMES ? opts.theme : "bedroom";

  // avatar
  const avatarRoot = new THREE.Group(); scene.add(avatarRoot);
  const standIn = buildStandIn(); avatarRoot.add(standIn.object);
  let vrm = null;
  const loader = new GLTFLoader(); loader.register(p => new VRMLoaderPlugin(p));

  async function loadVRM(src) {
    const url = typeof src === "string" ? src : URL.createObjectURL(src);
    const gltf = await loader.loadAsync(url);
    if (typeof src !== "string") URL.revokeObjectURL(url);
    const v = gltf.userData.vrm; if (!v) throw new Error("not a VRM file");
    VRMUtils.removeUnnecessaryVertices(gltf.scene); VRMUtils.combineSkeletons && VRMUtils.combineSkeletons(gltf.scene);
    VRMUtils.rotateVRM0 && VRMUtils.rotateVRM0(v);
    if (vrm) { avatarRoot.remove(vrm.scene); }
    vrm = v; standIn.object.visible = false; avatarRoot.add(vrm.scene);
    vrm.scene.traverse(o => { o.frustumCulled = false; });
    const h = vrm.humanoid;
    h.getNormalizedBoneNode("leftUpperArm").rotation.z = -1.15;
    h.getNormalizedBoneNode("rightUpperArm").rotation.z = 1.15;
    if (vrm.lookAt) vrm.lookAt.target = camera;
    return v;
  }
  if (opts.vrmUrl) loadVRM(opts.vrmUrl).catch(() => {}); // optional; stand-in stays if missing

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
    else if (!reduce) l = Math.max(0, Math.sin(t * 2.1) * Math.sin(t * 0.7)) * 0.5;
    smooth += (l - smooth) * 0.35; return smooth;
  }

  function applyTheme() {
    Object.entries(worlds).forEach(([k, w]) => { w.group.visible = k === theme; });
    const w = worlds[theme];
    scene.fog = w.fog || null; scene.background = theme === "bedroom" ? new THREE.Color(0x1b1030) : null;
    avatarRoot.position.set(0, 0, theme === "bedroom" ? 0.4 : 0.2);
    bloom.strength = theme === "bedroom" ? 0.4 : 0.2; bloom.threshold = theme === "bedroom" ? 0.92 : 0.95;
    camera.position.set(...w.cam.pos); baseLook.set(...w.cam.look);
  }
  const baseLook = new THREE.Vector3();
  let mx = 0, my = 0;
  const onMove = e => { const r = canvas.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - 0.5) * 2; my = ((e.clientY - r.top) / r.height - 0.5) * 2; };
  window.addEventListener("pointermove", onMove);
  applyTheme();

  function resize() {
    const r = canvas.getBoundingClientRect(), w = Math.max(280, r.width), h = Math.max(220, r.height);
    renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    camera.fov = w / h < 1 ? 62 : 48; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas); resize();

  const clock = new THREE.Clock(); let raf = 0, nextBlink = 2;
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, lv = level(t);
    const w = worlds[theme]; w.update(t, lv);
    // camera drift + pointer parallax
    const bp = w.cam.pos;
    camera.position.set(bp[0] + mx * 0.25 + (reduce ? 0 : Math.sin(t * 0.2) * 0.08), bp[1] - my * 0.08, bp[2]);
    camera.lookAt(baseLook);
    // avatar motion
    const breathe = reduce ? 0 : Math.sin(t * 1.7);
    if (vrm) {
      const h = vrm.humanoid, n = k => h.getNormalizedBoneNode(k);
      n("spine") && (n("spine").rotation.x = breathe * 0.015);
      n("head") && (n("head").rotation.y = reduce ? 0 : Math.sin(t * 0.6) * 0.12);
      n("leftUpperArm").rotation.z = -1.15 + breathe * 0.02; n("rightUpperArm").rotation.z = 1.15 - breathe * 0.02;
      if (vrm.expressionManager) {
        vrm.expressionManager.setValue("aa", Math.min(1, lv * 1.6));
        nextBlink -= dt; const b = nextBlink < 0 ? Math.max(0, 1 - Math.abs(nextBlink + 0.08) / 0.08) : 0;
        vrm.expressionManager.setValue("blink", b); if (nextBlink < -0.16) nextBlink = 2 + Math.random() * 3;
      }
      vrm.update(dt);
    } else {
      standIn.object.position.y = breathe * 0.006;
      standIn.object.rotation.y = reduce ? 0 : Math.sin(t * 0.5) * 0.12;
      standIn.head.rotation.z = reduce ? 0 : Math.sin(t * 0.9) * 0.04;
      standIn.mouth.scale.set(1 + lv * 0.5, 0.5 + lv * 2.4, 1);
      standIn.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.2 + breathe * 0.02); });
    }
    composer.render();
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    themes: THEMES,
    setTheme(n) { if (n in THEMES) { theme = n; applyTheme(); } },
    getTheme: () => theme,
    loadVRM, useMic, stopMic,
    destroy() { cancelAnimationFrame(raf); stopMic(); ro.disconnect(); window.removeEventListener("pointermove", onMove); renderer.dispose(); }
  };
}
