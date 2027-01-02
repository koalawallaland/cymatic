// Tiny binary humanoid with a triangle for its body and a shared blink target.
export function fixture(legacy, extra = {}, { fingers = false } = {}) {
  const ext = legacy ? 'VRM' : 'VRMC_vrm';
  const nodes = [], humanBones = legacy ? [] : {};
  function bone(name, parent, x, y) {
    const node = nodes.push({ name, translation: [legacy ? -x : x, y, 0] }) - 1;
    if (parent != null) (nodes[parent].children ??= []).push(node);
    if (legacy) humanBones.push({ bone: name, node });
    else humanBones[name] = { node };
    return node;
  }
  const hips = bone('hips', null, 0, .9);
  nodes[hips].mesh = 0;
  const spine = bone('spine', hips, 0, .2);
  const head = bone('head', spine, 0, .5);
  for (const [side, sign] of [['left', 1], ['right', -1]]) {
    bone(side + 'Eye', head, sign * .04, .05);
    const arm = bone(side + 'UpperArm', spine, sign * .2, .2);
    const elbow = bone(side + 'LowerArm', arm, sign * .3, 0);
    const hand = bone(side + 'Hand', elbow, sign * .25, 0);
    if (fingers) for (const [k, name] of ['Index', 'Middle', 'Ring', 'Little'].entries()) {
      let at = hand;
      for (const part of ['Proximal', 'Intermediate', 'Distal']) { at = bone(side + name + part, at, sign * (part === 'Proximal' ? .08 : .03), 0); if (part === 'Proximal') nodes[at].translation[2] = (legacy ? -1 : 1) * (.03 - k * .02); }
    }
    const leg = bone(side + 'UpperLeg', hips, sign * .1, 0);
    const knee = bone(side + 'LowerLeg', leg, 0, -.45);
    bone(side + 'Foot', knee, 0, -.45);
  }
  const vrm = {
    meta: { name: 'Test', authors: ['Test'], licenseUrl: 'https://vrm.dev/licenses/1.0/' },
    specVersion: legacy ? '0.0' : '1.0', humanoid: { humanBones },
    expressions: { preset: { blink: { morphTargetBinds: [{ node: hips, index: 0, weight: 1 }] } } }
  };
  const data = Buffer.from(new Float32Array([-.2,-1,0, .2,-1,0, 0,.9,0]).buffer);
  const json = JSON.stringify({
    asset: { version: '2.0' }, extensionsUsed: [ext], extensions: { [ext]: vrm },
    nodes, scene: 0, scenes: [{ nodes: [hips] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, targets: [{ POSITION: 0 }] }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [-.2,-1,0], max: [.2,.9,0] }],
    bufferViews: [{ buffer: 0, byteLength: data.length }], buffers: [{ byteLength: data.length }],
    ...extra
  });
  const chunk = json.padEnd(Math.ceil(json.length / 4) * 4);
  const words = (...n) => new Uint32Array(n);
  return new File([words(0x46546c67, 2, 28 + chunk.length + data.length, chunk.length, 0x4e4f534a),
    chunk, words(data.length, 0x004e4942), data], 'avatar.vrm');
}
