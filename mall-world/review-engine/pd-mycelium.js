// Mycelium network: glowing root lines between nodes. It carries messages, steadies your hearts,
// shows where danger is (nodes and pulses turn red near the patrol drone) and warns before scares.
import * as THREE from 'three';

const NODES = [
  [3, 17], [-8, 10], [8, -8], [0, -21], [-18, 3], [-30, 3.5], [-38, -4], [18, 3], [28, -3.4], [36, 5.5], [6, -31], [-8, -48], [14, -46],
];
const EDGES = [[0, 1], [1, 2], [2, 3], [3, 10], [10, 11], [10, 12], [1, 4], [4, 5], [5, 6], [2, 7], [7, 8], [8, 9]];
const LORE = {
  0: ['the roots feel the machine you’re building.', 'every part you bring wakes another thread.'],
  5: ['this lobby was wet once. the carpet remembers.'],
  8: ['water is traveling through here: slow, in the dark, between strangers.'],
  11: ['the roots in this room are the oldest. they know what the glass is hiding.'],
};
const BASE = new THREE.Color('#7cf0c0'), DANGER = new THREE.Color('#ff4f7a');
// Each node holds one note. FIFTHS is its place on the circle of fifths, counted from C. Every root line joins two
// notes a fifth apart, and a note's colour is its place on that circle, so clusters that harmonise sit together and
// look alike. The range stops short of the reds, which stay reserved for danger.
const FIFTHS = [0, 1, 2, 1, 0, -1, -2, 3, 4, 3, 0, -1, 1];
const NAMES = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'Db', 'Ab', 'Eb', 'Bb', 'F'];
export const NODE_NOTES = FIFTHS.map(k => {
  const i = ((k % 12) + 12) % 12;
  return { name: NAMES[i], hz: 261.63 * 2 ** (((i * 7) % 12) / 12), color: new THREE.Color().setHSL((((190 - 30 * k) % 360 + 360) % 360) / 360, 0.85, 0.66) };
});

function hash(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }

export function mountMycelium({ scene, player, speak, drones, mission }) {
  const group = new THREE.Group(); scene.add(group);
  const nodeMeshes = NODES.map(([x, z], i) => {
    const node = new THREE.Group(); node.position.set(x, 0, z);
    const note = NODE_NOTES[i], capMat = new THREE.MeshBasicMaterial({ color: note.color.clone() });
    for (let k = 0; k < 4; k++) {
      const h = 0.18 + hash(i * 7 + k) * 0.25, a = k * 1.7 + i, r = 0.22 + hash(i + k) * 0.2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, h, 5), new THREE.MeshBasicMaterial({ color: '#e9e2f2' }));
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11 + hash(k + i) * 0.06, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
      stem.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r); cap.position.set(stem.position.x, h, stem.position.z);
      node.add(stem, cap);
    }
    group.add(node);
    return { node, capMat, note, x, z, seen: false };
  });

  const lineMat = new THREE.MeshBasicMaterial({ color: BASE.clone(), transparent: true, opacity: 0.85 });
  const edges = EDGES.map(([a, b], i) => {
    const [ax, az] = NODES[a], [bx, bz] = NODES[b];
    const pts = [];
    for (let s = 0; s <= 10; s++) {
      const u = s / 10, wob = Math.sin(u * Math.PI) * (hash(i * 3 + s) - 0.5) * 1.6;
      pts.push(new THREE.Vector3(ax + (bx - ax) * u - (bz - az) * 0.05 * wob, 0.04, az + (bz - az) * u + (bx - ax) * 0.05 * wob));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.035, 4, false), lineMat));
    for (let br = 0; br < 2; br++) {
      const u = 0.25 + br * 0.4, p = curve.getPoint(u), side = br ? 1 : -1;
      const end = new THREE.Vector3(p.x + side * 0.9 * (hash(i + br) + 0.4), 0.04, p.z + (hash(i * 2 + br) - 0.5) * 1.6);
      const twig = new THREE.CatmullRomCurve3([p, p.clone().lerp(end, 0.5).setY(0.05), end]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(twig, 10, 0.02, 4, false), lineMat));
    }
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    group.add(pulse);
    return { curve, pulse, t: hash(i), dir: i % 2 ? 1 : -1, a, b };
  });

  let warn = 0, flare = 0, healTimer = 0, msgCool = 0;
  const color = new THREE.Color();
  function onEvent(name) {
    if (name === 'scare-soon') {
      warn = 12;
      speak('the network', ['the roots in Tokyo just went quiet.', 'something is pressing against the glass.']);
    } else if (name === 'scare-start') flare = 3;
  }

  return {
    onEvent,
    update(active, dt, t) {
      msgCool = Math.max(0, msgCool - dt); warn = Math.max(0, warn - dt); flare = Math.max(0, flare - dt);
      const e = drones.enemy;
      for (const n of nodeMeshes) {
        let danger = e.visible ? Math.max(0, 1 - Math.hypot(e.x - n.x, e.z - n.z) / 14) : 0;
        if (warn > 0 && n.z < -24) danger = Math.max(danger, 0.9);
        if (flare > 0) danger = 1;
        color.copy(n.note.color).lerp(DANGER, danger);
        n.capMat.color.copy(color);
        n.danger = danger;
        n.node.scale.setScalar(1 + Math.sin(t * (2 + danger * 6) + n.x) * 0.06);
      }
      const near = nodeMeshes.reduce((m, n) => Math.min(m, Math.hypot(n.x - player.pos.x, n.z - player.pos.z)), 99);
      lineMat.color.copy(BASE).lerp(DANGER, flare > 0 ? 1 : warn > 0 ? 0.5 + Math.sin(t * 10) * 0.2 : 0);
      for (const ed of edges) {
        const danger = Math.max(nodeMeshes[ed.a].danger || 0, nodeMeshes[ed.b].danger || 0);
        ed.t += ed.dir * dt * (0.12 + danger * 0.5); if (ed.t > 1) ed.t -= 1; if (ed.t < 0) ed.t += 1;
        ed.pulse.position.copy(ed.curve.getPoint(ed.t)).setY(0.1);
        ed.pulse.material.color.copy(nodeMeshes[ed.a].note.color).lerp(nodeMeshes[ed.b].note.color, ed.t).lerp(DANGER, danger).lerp(color.set('#ffffff'), 0.4);
      }
      if (!active) return;
      // health: standing close to a node steadies you
      if (near < 3) { healTimer += dt; if (healTimer > 6) { healTimer = 0; if (drones.heal()) drones.say('the network steadies you'); } } else healTimer = 0;
      // communication: each node speaks the first time you get close
      for (let i = 0; i < nodeMeshes.length; i++) {
        const n = nodeMeshes[i];
        if (n.seen || msgCool > 0 || Math.hypot(n.x - player.pos.x, n.z - player.pos.z) > 3) continue;
        n.seen = true; msgCool = 20;
        speak('the network', [...(LORE[i] || []), mission.hint()]);
        break;
      }
    },
  };
}
