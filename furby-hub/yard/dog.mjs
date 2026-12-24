// Boba for the backyard: KT's own Meshy model (../boba.glb) with a coat of fur strands and a body that bends in
// the vertex shader. Model space: head at +z, floor at y = -.851, about 1.9 units nose to tail.
// pose: squat (hips down, back arched, hind paws planted), bow (chest down), nod, look, tail (lifted), wag, sit,
// legs [front -x, front +x, hind -x, hind +x], mud (0 clean, 1 filthy), roll and lift (whole body).
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const SCALE = .457, FLOOR = .851;

const BEND = `
uniform vec4 uLegs; uniform vec4 uBody; uniform vec4 uHead; uniform float uSit;
vec3 rx(vec3 p, vec3 c, float a){ p-=c; float s=sin(a),k=cos(a); return c+vec3(p.x,k*p.y-s*p.z,s*p.y+k*p.z); }
vec3 ry(vec3 p, vec3 c, float a){ p-=c; float s=sin(a),k=cos(a); return c+vec3(k*p.x+s*p.z,p.y,-s*p.x+k*p.z); }
vec3 rz(vec3 p, vec3 c, float a){ p-=c; float s=sin(a),k=cos(a); return c+vec3(k*p.x-s*p.y,s*p.x+k*p.y,p.z); }
vec3 bend(vec3 o){
  vec3 p=o; bool front=o.z>0.;
  float squat=uBody.x, bow=uBody.y, tail=uBody.z, wag=uBody.w;
  float legW=smoothstep(-.3,-.5,o.y)*(front?smoothstep(.12,.26,o.z):smoothstep(-.24,-.4,o.z));
  float a=front?(o.x<-.06?uLegs.x:uLegs.y):(o.x<.06?uLegs.z:uLegs.w);
  p=rx(p,front?vec3(0.,-.28,.42):vec3(0.,-.28,-.54),a*legW);
  float up=smoothstep(-.80,-.22,o.y);                       // 0 at the paws, 1 through the body
  float rear=smoothstep(.26,-.48,o.z), chest=smoothstep(-.05,.5,o.z);
  float knee=rear*smoothstep(-.24,-.4,o.z)*4.*up*(1.-up);
  float tw=smoothstep(-.5,-.72,o.z)*smoothstep(.08,.3,o.y);
  p=rx(p,vec3(0.,.18,-.6),-tail*tw);
  p=rz(p,vec3(.05,.25,-.55),wag*tw);
  p=rx(p,vec3(0.,-.05,-.42),-.30*squat*smoothstep(-.2,-.6,o.z)*up);
  p.y-=(squat*.25+uSit*.36)*rear*up;
  p.z+=(squat*.10+uSit*.12)*rear*up+(squat+uSit)*.13*knee+squat*.12*rear*(1.-up);
  p.x+=sign(o.x)*(squat+uSit)*.045*knee;
  p.y+=squat*.085*exp(-pow((o.z+.05)/.3,2.))*smoothstep(-.35,.15,o.y);
  p.y-=bow*.30*chest*up; p.z+=bow*.10*chest*(1.-up);
  float hw=smoothstep(.42,.62,o.z)*smoothstep(-.1,.18,o.y);
  vec3 neck=vec3(0.,.24-bow*.30*chest,.44);
  p=rx(p,neck,uHead.x*hw); p=ry(p,neck,uHead.y*hw); p=rz(p,neck,uHead.z*hw);
  return p;
}`;
const NORMAL = `
vec3 bA=normalize(cross(normal,abs(normal.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))), bB=cross(normal,bA);
vec3 bP=bend(position);
vec3 objectNormal=normalize(cross(bend(position+bA*.004)-bP,bend(position+bB*.004)-bP));`;

export async function createDog({shells = 14} = {}) {
  const gltf = await new GLTFLoader().loadAsync(new URL('../boba.glb?v=meshy1', import.meta.url).href);
  let src; gltf.scene.traverse(o => { if (o.isMesh) src = o; });
  const map = src.material.map, normalMap = src.material.normalMap;
  const U = {uLegs:{value:new T.Vector4()}, uBody:{value:new T.Vector4()}, uHead:{value:new T.Vector4()}, uSit:{value:0}, uMud:{value:0}, uTime:{value:0}, uGust:{value:0}};
  // Fur length per vertex, read from his picture: none on the nose, eyes and lips, short on face and paws.
  const geo = src.geometry.clone(), pos = geo.attributes.position, uv = geo.attributes.uv, fur = new Float32Array(pos.count);
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', {willReadFrequently:true}); g.drawImage(map.image, 0, 0, 512, 512); const px = g.getImageData(0, 0, 512, 512).data;
  for (let i = 0; i < pos.count; i++) {
    const u = Math.min(511, Math.max(0, uv.getX(i) * 511 | 0)), v = Math.min(511, Math.max(0, uv.getY(i) * 511 | 0)), k = (v * 512 + u) * 4, lum = (px[k] + px[k+1] + px[k+2]) / 765;
    const y = pos.getY(i), z = pos.getZ(i), face = T.MathUtils.smoothstep(z, .62, .84) * T.MathUtils.smoothstep(y, -.05, .15), paw = 1 - T.MathUtils.smoothstep(y, -.8, -.6);
    fur[i] = T.MathUtils.smoothstep(lum, .38, .62) * (1 - .82 * face) * (1 - .75 * paw);
  }
  geo.setAttribute('aFur', new T.BufferAttribute(fur, 1));

  const MUD = `
  float mudN=mudNoise(vRest*7.)*.6+mudNoise(vRest*17.)*.4;
  float low=smoothstep(.1,-.75,vRest.y), mudT=mix(1.25,.02,uMud);
  float mudW=uMud>.01?smoothstep(mudT,mudT+.16,mudN*.75+low*.42):0.;
  mudW*=smoothstep(.10,.30,dot(diffuseColor.rgb,vec3(.333)))*(1.-.75*smoothstep(.66,.8,vRest.z)*smoothstep(.0,.2,vRest.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.16,.085,.04),vec3(.30,.18,.10),mudN),clamp(mudW,0.,1.)*.94);`;
  const NOISE = `varying vec3 vRest; uniform float uMud;
  float mh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float mudNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
  const make = isFur => {
    const m = new T.MeshStandardMaterial({map, normalMap: isFur ? null : normalMap, roughness: 1, metalness: 0});
    if (!isFur) m.normalScale.setScalar(.6);
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${BEND}\nvarying vec3 vRest; ${isFur ? 'attribute float aShell; attribute float aFur; varying float vShell; varying float vFur; uniform float uTime,uGust;' : ''}`)
        .replace('#include <beginnormal_vertex>', NORMAL)
        .replace('#include <begin_vertex>', `vRest=position; vec3 transformed=bP; ${isFur ? `vShell=aShell; vFur=aFur; float L=aFur*.052*(.75+.5*smoothstep(-.7,.3,position.y));
          vec3 lay=vec3(.10*sin(uTime*1.7+position.z*5.+position.x*3.)*(.3+uGust),-.55,-.55); transformed+=objectNormal*L*aShell+lay*L*aShell*aShell*.75;` : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}\n${isFur ? 'varying float vShell; varying float vFur;' : ''}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          ${isFur ? `vec3 fc=vRest*118.; vec3 id=floor(fc); float r=mh(id); vec3 fp=fract(fc)-.5-(vec3(mh(id+7.),mh(id+13.),mh(id+29.))-.5)*.4;
          float len=.35+.65*r; if(vFur<.06||vShell>len||length(fp)>.62*(1.-.72*vShell/len)) discard;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.03,1.,.95),.35);
          diffuseColor.rgb*=mix(.80,1.22,vShell)*(.93+.14*mh(id+3.));` : 'diffuseColor.rgb*=.94;'}
          ${MUD}`);
    };
    m.customProgramCacheKey = () => 'yard-boba-' + (isFur ? 'fur' : 'skin');
    return m;
  };
  const root = new T.Group(), body = new T.Group(), inner = new T.Group(); root.add(body); body.add(inner); inner.scale.setScalar(SCALE); inner.position.y = FLOOR * SCALE;
  const skin = new T.Mesh(geo, make(false)); skin.castShadow = skin.receiveShadow = true; skin.frustumCulled = false;
  skin.customDepthMaterial = new T.MeshDepthMaterial({depthPacking: T.RGBADepthPacking});
  skin.customDepthMaterial.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEND).replace('#include <begin_vertex>', 'vec3 transformed=bend(position);'); };
  const coatGeo = geo.clone(), coat = new T.InstancedMesh(coatGeo, make(true), shells), I = new T.Matrix4(), sh = new Float32Array(shells);
  for (let i = 0; i < shells; i++) { coat.setMatrixAt(i, I); sh[i] = (i + 1) / shells; }
  coatGeo.setAttribute('aShell', new T.InstancedBufferAttribute(sh, 1)); coat.frustumCulled = false; coat.receiveShadow = true;
  inner.add(skin, coat);
  const setShells = n => { n = Math.min(n, shells); coat.count = n; for (let i = 0; i < n; i++) sh[i] = (i + 1) / n; coatGeo.attributes.aShell.needsUpdate = true; };

  const P = {squat:0, bow:0, tail:0, wag:.4, sit:0, nod:0, look:0, tilt:0, mud:0, roll:0, lift:0, gait:0, pitch:0}, goal = {...P}, rate = {mud:1.2, tail:5, squat:2.6, roll:5};
  let phase = 0, t = 0; const extra = [0,0,0,0], V = new T.Vector3();
  return {root, body, P, goal, extra, setShells,
    set(o) { Object.assign(goal, o); }, snap(o) { Object.assign(goal, o); Object.assign(P, o); },
    // A point on his body (model units) in world space, with the squat and sit applied.
    point(x, y, z, out = V) { const rear = T.MathUtils.smoothstep(-z, -.26, .48), chest = T.MathUtils.smoothstep(z, -.05, .5); out.set(x, y - (P.squat*.25 + P.sit*.36)*rear - P.bow*.3*chest, z + (P.squat*.1 + P.sit*.12)*rear); inner.updateWorldMatrix(true, false); return inner.localToWorld(out); },
    mouth(out) { const k = P.nod; return this.point(Math.sin(P.look)*.47, .24 + Math.cos(k)*.19 - Math.sin(k)*.45, .44 + (Math.sin(k)*.19 + Math.cos(k)*.45)*Math.cos(P.look), out); },
    update(dt, speed = 0) { t += dt;
      for (const k in P) P[k] += (goal[k] - P[k]) * (1 - Math.exp(-(rate[k] || 6) * dt));
      phase += dt * speed / .62 * Math.PI * 2; const w = P.gait, run = Math.min(1, speed / 2.6), amp = (.42 + .34 * run) * w;
      const sw = o => Math.sin(phase + o) * amp, D = run > .75 ? [0, .5, 3.3, 3.8] : [0, Math.PI, Math.PI, 0];
      U.uLegs.value.set(sw(D[0]) + extra[0] - .30*P.sit - .55*P.bow, sw(D[1]) + extra[1] - .30*P.sit - .55*P.bow, sw(D[2]) + extra[2], sw(D[3]) + extra[3]);
      U.uBody.value.set(P.squat, P.bow, P.tail, Math.sin(t * (4 + 12 * P.wag)) * (.04 + .30 * P.wag) * (1 - .8 * P.squat));
      U.uHead.value.set(P.nod + Math.sin(t * 1.3) * .015 + Math.sin(phase * 2) * .05 * w, P.look, P.tilt, 0);
      U.uSit.value = P.sit; U.uMud.value = P.mud; U.uTime.value = t; U.uGust.value = .5 + run;
      body.rotation.z = P.roll; body.rotation.x = P.pitch + Math.sin(phase) * .05 * run * w; body.position.y = P.lift + .25*Math.sin(Math.max(0, -P.pitch)) + Math.abs(Math.sin(phase)) * (.012 + .05 * run) * w + Math.sin(t * 2.2) * .0015;
    }};
}
