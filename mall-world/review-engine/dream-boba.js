// dream-boba.js — Boba, KT's Samoyed, as a small posable rig. Shape refined from KT's own Tripo turnaround videos
// (3 Dec 2026, used as reference only): a long, deep body under a thick ruff, a fox-like wedge face, small upright
// triangle ears, black nose and dark almond eyes, feathered legs, and a big plume tail curled forward over the back
// and lying to one side. Head is at local -z. Built from simple shapes.
//
// KT's Meshy Boba (3 Dec 2026): models/boba.glb, made by KT in Meshy from her photo of him and cut down for phones
// (4.9M -> 29k triangles, 1024px textures, 1.6 MB). When it loads, it replaces the shapes and is bent by region in
// the vertex shader (legs at the hips, head at the neck, tail at its root) so the same poses still drive him. If it
// cannot load, the shapes stay. Credit: model created with Meshy (CC BY 4.0 if made on the free plan) — see LICENSE.
//
// Poses blend smoothly toward targets that dream-morning sets: sit, lie, sniff (head down), look (head turn, radians),
// ears (0 relaxed, 1 pricked), wag (tail speed), walk (gait strength). Astra (3 Dec 2026): "Boba should be the first
// thing the player trusts." — so the poses are about attention, not tricks.
import * as T from 'three';

export function buildBoba(parent, mat) {
  const fur = mat('#f5f2ed', { roughness: 1 }), shade = mat('#ddd7cf', { roughness: 1 }), cream = mat('#fff9ed', { roughness: 1 }), innerEar = mat('#ccbbb9', { roughness: 1 }), black = mat('#1c1820', { roughness: .45 }), mouth = mat('#47393c', { roughness: .8 }), glint = mat('#fff8e9', { roughness: .5 });
  const sphere = (g, r, x, y, z, sx = 1, sy = 1, sz = 1, m = fur, seg = 20) => { const o = new T.Mesh(new T.SphereGeometry(r, seg, Math.max(6, seg - 4)), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); g.add(o); return o; };
  const root = new T.Group(); parent.add(root);
  const strandMaterial = new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
  function coat(parent,xyz,radii,count,length,seed) {
    const [rx,ry,rz]=radii, positions=[],normals=[],colors=[];
    const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    const base=new T.Color('#eee8df'),tip=new T.Color('#fcf7ef');
    for(let i=0;i<count;i++){
      const y=rng()*2-1,a=rng()*Math.PI*2,s=Math.sqrt(1-y*y),d=new T.Vector3(s*Math.cos(a),y,s*Math.sin(a));
      const n=new T.Vector3(d.x/rx,d.y/ry,d.z/rz).normalize();
      const tangent=new T.Vector3(0,-1,.1).addScaledVector(n,n.y-.1*n.z);
      if(tangent.lengthSq()<.001)continue;tangent.normalize();
      const side=new T.Vector3().crossVectors(n,tangent).normalize();
      const p=new T.Vector3(d.x*rx,d.y*ry,d.z*rz).addScaledVector(n,-.003);
      const l=length*(.7+.65*rng()),w=.004+.006*rng();
      const left=p.clone().addScaledVector(side,-w),right=p.clone().addScaledVector(side,w);
      const crown=p.clone().addScaledVector(tangent,l*.50).addScaledVector(n,l*.25);
      const end=p.clone().addScaledVector(tangent,l).addScaledVector(n,l*.37);
      for(const [v,col] of [[left,base],[right,base],[crown,tip],[left,base],[crown,tip],[end,tip],[crown,tip],[right,base],[end,tip]]){
        positions.push(v.x,v.y,v.z);normals.push(n.x,n.y,n.z);colors.push(col.r,col.g,col.b);
      }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,strandMaterial);mesh.position.set(...xyz);parent.add(mesh);
  }
  const body = new T.Group(); body.position.set(0, .5, 0); root.add(body);                                    // pivot near the middle of the back

  // The silhouette follows the existing realistic Furby Hub Boba: a thick
  // ruff, fox-like taper, rounded upright ears and soft cheek feathering.
  sphere(body, .28, 0, .015, .05, 1, .88, 1.7);
  sphere(body, .286, 0, .10, -.29, 1.03, 1.02, .90);
  sphere(body, .214, 0, -.06, -.40, 1.08, 1.13, .87);
  sphere(body, .25, 0, .01, .35, 1, .93, 1.03);
  coat(body,[0,.10,-.29],[.294,.292,.258],760,.065,203);
  coat(body,[0,-.06,-.40],[.231,.242,.186],450,.052,407);
  coat(body,[0,.015,.05],[.28,.246,.476],400,.037,307);
  for (const sx of [-1,1]) for (let i=0;i<7;i++) {
    const a=(i-3)*.37;
    const tuft=sphere(body, .078, sx*(.16+.07*Math.cos(a)), .11-i*.039, -.31+.12*Math.sin(a), .86, 1.42, .91, i===5?shade:fur, 12);
    tuft.rotation.z=sx*(.32+.12*Math.cos(a)); tuft.rotation.x=-.16;
  }
  // Broad, overlapping locks read as a fluffy outline even at pixel resolution.
  for(let i=0;i<24;i++){
    const a=i*2.39996, y=-.14+((i*37)%24)/24*.35, z=-.31+((i*53)%24)/24*.74;
    const rr=.24*Math.sqrt(Math.max(0,1-(y/.32)**2));
    const tuft=sphere(body,.047+(i%3)*.013,Math.cos(a)*rr,y,z,1,1.3,1.6,i%6===0?shade:fur,10);
    tuft.rotation.x=-.35; tuft.rotation.z=Math.cos(a)*.25;
  }

  const head = new T.Group(); head.position.set(0, .24, -.48); body.add(head);
  sphere(head, .17, 0, .047, -.035, 1.08, .97, .98);
  coat(head,[0,.047,-.035],[.18,.164,.096],230,.027,907);
  sphere(head, .115, 0, -.021, -.145, .96,.76,1.37,cream);
  sphere(head, .072, 0, -.029, -.232, .96,.76,1.02,cream);
  sphere(head,.074,0,-.081,-.16,1.07,.55,1.2,fur);
  // A rounded triangular nose and a small philtrum, not a flat cylinder.
  sphere(head, .035, 0, -.002, -.302, 1.2, .81, .86, black, 18);
  const line = (pts, r=.0035) => {const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),12,r,6,false),mouth);head.add(o);};
  line([[0,-.024,-.326],[0,-.048,-.315],[0,-.064,-.29]]);
  const ears = [];
  for (const sx of [-1, 1]) {
    line([[0,-.064,-.29],[sx*.038,-.073,-.27],[sx*.072,-.067,-.225],[sx*.089,-.049,-.194]]);
    sphere(head,.093,sx*.122,-.025,-.049,.78,1.20,1.02,fur);
    for(let i=0;i<3;i++){
      const tuft=sphere(head,.05,sx*(.14+i*.008),-.044-i*.037,-.01+i*.03,.8,1.28,1.1,fur,12);tuft.rotation.z=sx*.42;
    }
    const eye = new T.Group(); eye.position.set(sx*.087,.081,-.166);eye.rotation.y=-sx*.28;eye.rotation.z=sx*.16;head.add(eye);
    sphere(eye,.024,0,0,0,1.35,.69,.58,black,16);
    sphere(eye,.0046,-sx*.005,.004,-.014,1,1,.55,glint,10);
    const ear = new T.Group(); ear.position.set(sx*.105,.16,-.015); head.add(ear); ears.push(ear);
    // Rounded tapered profile with a shallow warm inner ear, rather than a 4-sided spike.
    const profile=[[.0,0],[.060,.012],[.062,.041],[.044,.083],[.023,.122],[.010,.142],[0,.149]];
    const outer=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),16),fur);
    outer.scale.set(1,1,.68);ear.add(outer);
    const inside=sphere(ear,.035,0,.056,-.035,.90,1.47,.29,innerEar,16);
    inside.rotation.x=-.07;
    sphere(ear,.044,sx*.02,.020,-.014,1.05,.7,.84,fur,12);
  }

  const legs = [];
  for (const [x, z, front] of [[-.13, -.32, true], [.13, -.32, true], [-.13, .32, false], [.13, .32, false]]) {
    const leg = new T.Group(); leg.position.set(x, -.16, z); body.add(leg); legs.push({ leg, front, side: x < 0 ? -1 : 1 });   // pivot at the shoulder or hip
    const shin = new T.Mesh(new T.CylinderGeometry(.070, .051, .32, 16), fur); shin.position.y = -.16; leg.add(shin);
    sphere(leg, .083, 0, -.08, .03, .95, 1.4, 1);                                                               // feathering at the back of the leg
    sphere(leg, .064, 0, -.32, -.035, 1.05, .65, 1.32);                                                               // paw
  }

  const tail = new T.Group(); tail.position.set(0, .2, .46); body.add(tail);                                   // the plume, curled forward over the back
  for (let i = 0; i < 12; i++) {
    const t=i/11, a=t*Math.PI*.92;
    const plume=sphere(tail,.128-t*.036,.045+t*.13,Math.sin(a)*.21,-Math.sin(a*.92)*.32+.045,1.10,.88,1.24,i%5===0?shade:fur,16);
    plume.rotation.x=-.42*Math.sin(a);
  }
  // Roughly knee-high at the shoulder of KT's 1.66 m avatar, not a giant
  // foreground mascot. The existing attention, gait and interaction rig stays.
  coat(tail,[.105,.19,-.19],[.13,.115,.24],310,.058,991);
  root.scale.setScalar(.76); root.position.y=.017;

  // KT's Meshy Boba. Model space: head at +z, so it sits under a half turn; angles about x and z flip sign.
  const realPivot = new T.Group(); realPivot.position.copy(body.position); root.add(realPivot);
  const real = new T.Group(); real.rotation.y = Math.PI; realPivot.add(real);
  const S = .78 / 1.705 / .76;                                            // about 0.78 m to the ear tips once the rig's .76 is applied
  real.scale.setScalar(S); real.position.y = -body.position.y + .851 * S; // paws on the floor
  const U = { bLegs: { value: new T.Vector4() }, bStep: { value: new T.Vector4() }, bFold: { value: new T.Vector4() }, bNod: { value: 0 }, bLook: { value: 0 }, bWag: { value: 0 } };
  let realMesh = null;
  (async () => {
    if (typeof document === 'undefined') return;                          // tests and workers keep the shapes
    try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      const g = await new GLTFLoader().loadAsync(new URL('../models/boba.glb?v=meshy1', import.meta.url).href);
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        const m = o.material; m.metalness = 0; m.metalnessMap = null; m.roughness = 1; m.roughnessMap = null; m.side = T.FrontSide; m.emissive = new T.Color('#fff6ee'); m.emissiveIntensity = .07; if (m.normalScale) m.normalScale.setScalar(.6);   // lift the baked crevices so the coat reads white
        m.onBeforeCompile = sh => {
          Object.assign(sh.uniforms, U);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
uniform vec4 bLegs, bStep, bFold; uniform float bNod, bLook, bWag;
vec3 bRotX(vec3 p, vec3 c, float a) { p -= c; float s = sin(a), k = cos(a); return c + vec3(p.x, k * p.y - s * p.z, s * p.y + k * p.z); }
vec3 bRotY(vec3 p, vec3 c, float a) { p -= c; float s = sin(a), k = cos(a); return c + vec3(k * p.x + s * p.z, p.y, -s * p.x + k * p.z); }
vec3 bRotZ(vec3 p, vec3 c, float a) { p -= c; float s = sin(a), k = cos(a); return c + vec3(k * p.x - s * p.y, s * p.x + k * p.y, p.z); }`).replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 q = position;
  bool front = q.z > 0.;
  float legW = smoothstep(-.3, -.5, q.y) * (front ? smoothstep(.12, .26, q.z) : smoothstep(-.28, -.4, q.z));
  float a = front ? (q.x < -.06 ? bLegs.x : bLegs.y) : (q.x < .06 ? bLegs.z : bLegs.w);
  transformed = bRotX(transformed, front ? vec3(0., -.28, .42) : vec3(0., -.28, -.54), a * legW);
  // walking: the lower leg folds at the wrist or hock, then the whole leg swings from the shoulder or hip
  float st = front ? (q.x < -.06 ? bStep.x : bStep.y) : (q.x < .06 ? bStep.z : bStep.w), fo = front ? (q.x < -.06 ? bFold.x : bFold.y) : (q.x < .06 ? bFold.z : bFold.w);
  float zone = front ? smoothstep(.12, .26, q.z) : smoothstep(-.28, -.4, q.z);
  transformed = bRotX(transformed, front ? vec3(0., -.56, .42) : vec3(0., -.56, -.58), fo * smoothstep(-.48, -.62, q.y) * zone);
  transformed = bRotX(transformed, front ? vec3(0., -.12, .40) : vec3(0., -.12, -.50), st * smoothstep(-.1, -.44, q.y) * zone);
  float headW = smoothstep(.42, .62, q.z) * smoothstep(-.1, .18, q.y);
  transformed = bRotX(transformed, vec3(0., .28, .44), bNod * headW);
  transformed = bRotY(transformed, vec3(0., .28, .44), bLook * headW);
  float tailW = smoothstep(-.5, -.72, q.z) * smoothstep(.08, .3, q.y);
  transformed = bRotZ(transformed, vec3(.05, .25, -.55), bWag * tailW);
}`);
        };
        m.customProgramCacheKey = () => 'meshy-boba-2';
        o.castShadow = true; o.receiveShadow = true; realMesh = o;
      });
      real.add(g.scene); body.visible = false;
    } catch (e) { console.warn('Boba: Meshy model did not load, keeping the built one', e); }
  })();
  const pose = { sit: 0, lie: 0, sniff: 0, look: 0, ears: 0, wag: .3, walk: 0, speed: 0 }, target = { ...pose };
  // His gait (KT, 24 Dec 2026: the walk looked off). Each paw stays planted and moves back exactly as fast as he moves forward,
  // then folds and lifts through. Slow is a four-beat walk (hind, front, other hind, other front); from about KT's pace it is a trot in diagonal pairs.
  const LEG = .334, step01 = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, steps = [{}, {}, {}, {}].map(() => ({ a: 0, f: 0 }));
  let phase = 0;
  return {
    root, target, pose,
    get real() { return realMesh; },
    set(t) { Object.assign(target, t); return this; },
    update(dt, time) {
      const k = 1 - Math.exp(-6 * dt);
      for (const key of Object.keys(pose)) pose[key] += (target[key] - pose[key]) * k;
      const { sit, lie, sniff, look, ears: e, wag, walk } = pose;
      const v = target.speed, trot = step01(.9, 1.4, v), quick = step01(1.6, 3.6, v), duty = .62 - .18 * trot - .08 * quick, stride = (.5 + .26 * trot + .34 * quick) * (.45 + .55 * step01(0, .5, v)), go = step01(.02, .3, pose.speed);
      phase = (phase + dt * v / stride) % 1;
      const at = [[.25 + .25 * trot, 1], [.75 + .25 * trot, 1], [0, 0], [.5, 0]];   // his left front, right front, left hind, right hind
      at.forEach(([off, front], i) => { const p = (phase + 1 - off) % 1, A = Math.min(.21, stride * duty / 2), s = steps[i];
        const u = p < duty ? 0 : (p - duty) / (1 - duty), z = p < duty ? A * (1 - 2 * p / duty) : A * (2 * (u * u * (3 - 2 * u)) - 1), lift = Math.sin(Math.PI * Math.pow(u, .8));
        s.f = lift * (front ? 1.0 : .8) * go; s.a = (-Math.asin(z / LEG) - lift * (front ? .42 : .34)) * go; });
      root.position.y = .017 - .10 * sit - .12 * lie + (.5 - .5 * Math.cos(phase * Math.PI * 4 + .6)) * (.006 + .012 * trot) * go;
      body.rotation.x = .38 * sit * (1 - lie);                                                                  // sitting: front up, rear down
      head.rotation.x = -.55 * sniff - .3 * sit * (1 - lie) + .1 * lie;                                         // keep the face level when sitting
      head.rotation.y = look; head.rotation.z = Math.sin(time * .9) * .03 * (1 - walk);
      for (const { leg, front, side } of legs) {
        const s = steps[(front ? 0 : 2) + (side < 0 ? 0 : 1)], swing = realMesh ? 0 : -s.a;
        leg.rotation.x = swing + (front ? 1.35 * lie : -1.35 * lie) + (front ? 0 : 1.25 * sit * (1 - lie)) + (front ? -.38 * sit * (1 - lie) : 0);
      }
      for (const [i, ear] of ears.entries()) { ear.rotation.x = -.18 + .24 * e; ear.rotation.z = (i ? -1 : 1) * (.18 - .08 * e); ear.scale.y = 1 + .06 * e; }
      tail.rotation.z = Math.sin(time * (3 + 9 * wag)) * (.05 + .14 * wag);
      // the Meshy body follows the same rig: body tilt on the pivot, legs/head/tail bent in the shader (signs flipped by the half turn)
      realPivot.rotation.x = body.rotation.x; real.position.y = -body.position.y + .851 * S - .06 * lie;
      const L = legs.map(l => -l.leg.rotation.x);                         // legs[]: front -x, front +x, rear -x, rear +x (rig space)
      U.bLegs.value.set(L[1], L[0], L[3], L[2]);                          // model space mirrors x
      U.bStep.value.set(steps[1].a, steps[0].a, steps[3].a, steps[2].a); U.bFold.value.set(steps[1].f, steps[0].f, steps[3].f, steps[2].f);
      realPivot.rotation.z = Math.sin(phase * Math.PI * 2) * .022 * go * (1 - trot); realPivot.rotation.y = Math.sin(phase * Math.PI * 2 + .8) * .03 * go;   // his back rolls a little at a walk and sways with the hips
      U.bNod.value = -head.rotation.x + Math.sin(phase * Math.PI * 4) * .035 * go; U.bLook.value = head.rotation.y; U.bWag.value = -tail.rotation.z;
    }
  };
}
