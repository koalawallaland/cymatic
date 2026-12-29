// look.js — the shared finish for every Mall World scene (KT, 27 Dec 2026: "make sure these have been applied to every scene").
// Six layers: repeated things drawn as instances, real surface textures, floors that mirror, signs and lamps that glow,
// light you can see in the air, and a film grade. The first, second and fourth live in each scene; this file has the other three.
//   const look = makeLook({ renderer, scene, mobile });
//   look.floor({ x, z, w, d, y })            a mirror over a glossy floor (a rectangle in the world, centre x z)
//   look.beams([[x, y, z], ...], { ... })    soft cones under lamps
//   look.grade(P, 'mall')                    the grade, last in an EffectPass (after tone mapping)
//   look.draw(camera, dt)                    once a frame, before the scene is drawn
// ?look=0 turns the mirrors and beams off. A slow device drops the mirrors by itself.
import * as T from 'three';
import { shaftMaterial, shaftGeometry, makeGrade } from './drive-finish.js?v=night4';

export const GRADES = {
  mall: { lift: [.035, .022, .06], warm: [1.03, 1, .96], contrast: .2, saturation: 1.06, amount: .85 },      // violet shadows, warm lamps
  honey: { lift: [.045, .028, .02], warm: [1.05, 1, .92], contrast: .2, saturation: 1.04, amount: .85 },      // old amber interiors
  night: { lift: [.03, .026, .085], warm: [1.03, 1, .97], contrast: .3, saturation: 1.08, amount: .9 },       // outdoors after dark
  pastel: { lift: [.03, .02, .045], warm: [1.02, 1, .99], contrast: .08, saturation: 1.05, amount: .6 },      // rooms for Sonny: stays bright and soft
  water: { lift: [.012, .035, .05], warm: [1.02, 1.01, .98], contrast: .16, saturation: 1.05, amount: .8 },   // pools
  dream: { lift: [.05, .02, .075], warm: [1.04, .99, .98], contrast: .22, saturation: 1.1, amount: .85 },     // shrines, the dive
};
const GLASS_V = `
  uniform mat4 uTex;varying vec4 vT;varying vec3 vW;varying vec2 vE;
  void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vT=uTex*w;vE=uv;gl_Position=projectionMatrix*viewMatrix*w;}`;
const GLASS_F = `
  uniform sampler2D uMap;uniform float uOn,uBlur,uRough,uFar;uniform vec3 uTint;uniform vec2 uSize;varying vec4 vT;varying vec3 vW;varying vec2 vE;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){
    vec3 v=cameraPosition-vW;float d=length(v),c=clamp(v.y/d,0.,1.),f=.12+.88*pow(1.-c,3.);
    float w=n(vW.xz*1.7)*.6+n(vW.xz*6.3)*.4;vec2 uv=vT.xy/vT.w+(vec2(n(vW.xz*2.9),n(vW.zx*2.9+9.))-.5)*uRough*.02;
    vec3 r=textureLod(uMap,clamp(uv,.002,.998),uBlur+w*uRough*1.6).rgb;r=min(r,vec3(3.));
    vec2 e=min(vE,1.-vE)*uSize;float edge=smoothstep(0.,.35,min(e.x,e.y));
    gl_FragColor=vec4(r*uTint*uOn*f*mix(1.,.55+.6*w,uRough)*edge*exp(-d*uFar),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function makeLook({ renderer, scene, mobile = false, still = false } = {}) {
  const Q = new URLSearchParams(location.search), off = Q.get('look') === '0' || Q.get('fx') === '0', film = () => !!document.documentElement.dataset.film;
  const time = { value: 0 }, floors = [], beams = [], hide = [], off_ = [], vis = []; let n = 0; const put = o => { off_[n] = o; vis[n++] = o.visible; o.visible = false; };   // off_ and vis: what the mirror pass hid, reused every frame
  const virt = new T.PerspectiveCamera(), clip = new T.Plane(), cp = new T.Vector4(), q = new T.Vector4(), pos = new T.Vector3(), dir = new T.Vector3(), rot = new T.Matrix4(), fr = new T.Frustum(), fm = new T.Matrix4(), size = new T.Vector2();
  const was = new T.Vector3(), wasQ = new T.Quaternion(), nowQ = new T.Quaternion(); let slow = 0, seen = 0, last = 0, tick = 0, dropped = false;

  function floor({ x = 0, z = 0, w = 10, d = 10, y = 0, strength = .5, blur = 1.2, rough = .5, tint = '#ffffff', far = .012, when = null } = {}) {
    if (off) return null;
    const rt = new T.WebGLRenderTarget(mobile ? 256 : 640, mobile ? 256 : 360, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new T.ShaderMaterial({ vertexShader: GLASS_V, fragmentShader: GLASS_F, transparent: true, depthWrite: false, fog: false,
      blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: { uMap: { value: rt.texture }, uTex: { value: new T.Matrix4() }, uOn: { value: strength }, uBlur: { value: mobile ? Math.max(0, blur - 1) : blur }, uRough: { value: rough }, uFar: { value: far }, uTint: { value: new T.Color(tint) }, uSize: { value: new T.Vector2(w, d) } } }));
    m.position.set(x, y + .006, z); m.name = 'look-floor'; m.renderOrder = 2; m.raycast = () => {}; m.updateMatrixWorld(); m.geometry.computeBoundingSphere(); scene.add(m);
    const f = { mesh: m, rt, y, when, drawn: false, set strength(v) { m.material.uniforms.uOn.value = v; } }; floors.push(f); return f;
  }
  function lampBeams(from, { color = '#ffe2b8', opacity = .16, r0 = .12, r1 = 1.5, length = 3, edge = .9, fall = 1.2, haze = .012, near = [1.5, 5], parent = scene } = {}) {
    if (off || !from.length) return null;
    const m = new T.Mesh(shaftGeometry(from, { r0, r1, length, dir: 'down', around: mobile ? 12 : 20 }), shaftMaterial({ color: new T.Color(color), opacity, edge, fall, haze, near, time, cheap: mobile }));
    m.name = 'look-beams'; m.raycast = () => {}; m.renderOrder = 3; parent.add(m); beams.push(m); return m;
  }
  // The scene as seen from under the floor. One mirror a frame: the nearest one in view.
  function mirror(f, camera) {
    pos.setFromMatrixPosition(camera.matrixWorld); if (pos.y <= f.y + .02) return false;
    rot.extractRotation(camera.matrixWorld); dir.set(0, 0, -1).applyMatrix4(rot);
    virt.up.set(0, 1, 0).applyMatrix4(rot); virt.up.y *= -1; virt.position.set(pos.x, 2 * f.y - pos.y, pos.z);
    virt.lookAt(virt.position.x + dir.x, virt.position.y - dir.y, virt.position.z + dir.z); virt.updateMatrixWorld(); virt.projectionMatrix.copy(camera.projectionMatrix); virt.layers.mask = camera.layers.mask;
    f.mesh.material.uniforms.uTex.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(virt.projectionMatrix).multiply(virt.matrixWorldInverse);
    clip.set(dir.set(0, 1, 0), -f.y).applyMatrix4(virt.matrixWorldInverse); cp.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant);   // cut away everything below the floor
    const p = virt.projectionMatrix.elements; q.set((Math.sign(cp.x) + p[8]) / p[0], (Math.sign(cp.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]); cp.multiplyScalar(2 / cp.dot(q)); p[2] = cp.x; p[6] = cp.y; p[10] = cp.z + 1 - .003; p[14] = cp.w;
    n = 0; for (let i = 0; i < floors.length; i++) put(floors[i].mesh); for (let i = 0; i < beams.length; i++) put(beams[i]); for (let i = 0; i < hide.length; i++) put(hide[i]); const sh = renderer.shadowMap.autoUpdate, rt = renderer.getRenderTarget(), ac = renderer.autoClear;
    if (film()) renderer.getContext().finish();   // the software renderer we film with can crash when passes overlap
    renderer.shadowMap.autoUpdate = false; renderer.autoClear = true; renderer.setRenderTarget(f.rt); renderer.clear(); renderer.render(scene, virt); if (film()) renderer.getContext().finish(); renderer.setRenderTarget(rt); renderer.autoClear = ac; renderer.shadowMap.autoUpdate = sh; for (let i = 0; i < n; i++) off_[i].visible = vis[i];
    return true;
  }
  return {
    time, hide, floor, beams: lampBeams, get dropped() { return dropped; },
    grade: (P, name = 'mall', more = {}) => makeGrade(P, { ...(GRADES[name] || GRADES.mall), ...more }),
    draw(camera, dt = 1 / 60) {
      if (!still) time.value += dt; if (off || dropped || !floors.length) return;
      const now = performance.now(), gap = now - last; last = now;   // three slow seconds and the mirrors go
      if (!film() && Q.get('look') !== 'keep' && gap < 1000) { seen++; if (gap > 34) slow++; if (seen >= 120) { if (slow > 90) { dropped = true; for (const f of floors) { f.mesh.visible = false; f.rt.dispose(); } console.info('look: no mirrors, the device is slow'); return; } seen = slow = 0; } }
      camera.updateMatrixWorld(); fr.setFromProjectionMatrix(fm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); pos.setFromMatrixPosition(camera.matrixWorld);
      let best = null, bd = 1e9; for (const f of floors) { const on = (!f.when || f.when()) && fr.intersectsObject(f.mesh); f.mesh.visible = on && f.drawn; if (!on) continue; const s = f.mesh.geometry.parameters ?? {}, dx = Math.max(0, Math.abs(pos.x - f.mesh.position.x) - (s.width ?? 0) / 2), dz = Math.max(0, Math.abs(pos.z - f.mesh.position.z) - (s.height ?? 0) / 2), dd = dx * dx + dz * dz + Math.abs(pos.y - f.y) * .1; if (dd < bd) { bd = dd; best = f; } }
      for (const f of floors) if (f !== best) f.mesh.visible = false;   // the others would show an old picture
      nowQ.setFromRotationMatrix(rot.extractRotation(camera.matrixWorld)); const cut = pos.distanceTo(was) > 1.2 || nowQ.angleTo(wasQ) > .35; was.copy(pos); wasQ.copy(nowQ);   // a cut to another camera: the last picture is of somewhere else
      if (best && (cut || !mobile || film() || tick++ % 2 === 0 || !best.drawn)) best.drawn = mirror(best, camera); if (best) best.mesh.visible = best.drawn;
    },
  };
}
