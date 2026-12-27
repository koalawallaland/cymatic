// coast-world.js — what the coast road runs through: Mission Beach at sunset, a causeway, and the mountain.
// Asphalt, concrete, plaster: Poly Haven, CC0. Window rooms are the Night Run's (night-run-street.js). Everything else is built here.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STEP, CENTRE, TOP_R, PARTS, at } from './coast-line.js?v=1';
import { facadeMaterial, street } from './night-run-street.js?v=night4';
street.uBend.value.set(0, 0, 0, 0);   // that street bends its walls; this road has real curves, so nothing here should
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), M4 = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(sx, sy, sz));
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R();
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, f = t => t * t * (3 - 2 * t), L = (a, b, t) => a + (b - a) * t, U = f(u), V = f(v), W = f(w); return L(L(L(hash(i, j, k), hash(i + 1, j, k), U), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), U), V), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), U), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), U), V), W); };
const fbm = (x, y, z) => noise(x, y, z) * .55 + noise(x * 2.1, y * 2.1, z * 2.1) * .3 + noise(x * 4.3, y * 4.3, z * 4.3) * .15;
export const SUN = new T.Vector3(-.80, .115, -.59).normalize();

const texURL = new URL('./assets/polyhaven/tex/', import.meta.url).href, loader = new T.TextureLoader();
const tex = (n, k, aniso, srgb) => { const t = loader.load(n.startsWith('rock') ? new URL(`./assets/ambientcg/${n}/${k}.jpg`, import.meta.url).href : `${texURL}${n}/${k}.jpg`); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
const strip = (rows, cols, vert, uvs, normalsUp) => { const pos = new Float32Array(rows * cols * 3), uv = new Float32Array(rows * cols * 2), idx = []; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const o = i * cols + j; pos.set(vert(i, j), o * 3); uv.set(uvs(i, j), o * 2); if (i < rows - 1 && j < cols - 1) idx.push(o, o + 1, o + cols, o + 1, o + cols + 1, o + cols); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };

/* ---------- sky: sunset at the beach, night at the top ---------- */
export const skyU = { uNight: { value: 0 }, uSun: { value: SUN }, uTime: { value: 0 } };
const SKY = `
  uniform float uNight,uTime;uniform vec3 uSun;
  float sh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+1.),f.x),f.y);}
  float sf(vec2 p){return sn(p)*.5+sn(p*2.1+3.)*.27+sn(p*4.3+7.)*.15+sn(p*8.7+1.)*.08;}
  vec3 skyCol(vec3 d,float detail){float h=max(d.y,0.),s=max(dot(d,uSun),0.);
    vec3 day=mix(vec3(1.05,.56,.40),vec3(.86,.44,.62),smoothstep(0.,.13,h));day=mix(day,vec3(.46,.33,.72),smoothstep(.08,.38,h));day=mix(day,vec3(.17,.17,.46),smoothstep(.3,.95,h));
    float toward=pow(max(dot(normalize(vec3(d.x,0.,d.z)+1e-4),normalize(vec3(uSun.x,0.,uSun.z))),0.),2.);day=mix(day*vec3(.72,.76,1.02),day,.35+.65*toward);
    vec3 night=mix(vec3(.17,.09,.27),vec3(.018,.016,.075),smoothstep(0.,.5,h));night+=vec3(.5,.16,.22)*pow(1.-h,9.)*(.15+.5*toward)*.5;
    vec3 c=mix(day,night,uNight);c+=vec3(1.,.55,.28)*(pow(s,7.)*.32+pow(s,60.)*.55)*(1.-uNight*.8);c+=vec3(9.,5.6,3.)*smoothstep(.99955,.9998,s)*(1.-uNight)*detail;
    vec2 p=d.xz/(d.y+.16);float cl=sf(p*vec2(.9,2.6)+uTime*.004),thin=smoothstep(.47,.8,cl)*smoothstep(.0,.14,h)*(1.-smoothstep(.5,.95,h));vec3 lit=mix(vec3(1.25,.62,.52),vec3(1.5,1.,.7),pow(s,4.));c=mix(c,mix(lit*(.55+.6*toward),vec3(.12,.09,.2),uNight),thin*.72);
    if(detail>.5&&uNight>.02){vec2 q=d.xz/(1.+d.y)*190.;vec2 i=floor(q);float r=sh(i);vec2 o=fract(q)-.5-(vec2(sh(i+3.),sh(i+9.))-.5)*.6;float tw=.7+.3*sin(uTime*(1.+r*3.)+r*40.);c+=step(.93,r)*smoothstep(.16,0.,length(o))*(.4+1.8*fract(r*77.))*tw*smoothstep(.02,.2,h)*uNight*mix(vec3(.8,.85,1.),vec3(1.,.8,.95),fract(r*31.));
      float band=exp(-pow(abs(dot(d,normalize(vec3(.5,.35,-.6))))*3.2,2.));c+=band*sf(d.xy*5.+d.z*3.)*vec3(.17,.11,.27)*uNight*smoothstep(.05,.4,h);}
    return c;}`;
export function makeSky() {
  const m = new T.ShaderMaterial({ uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: SKY + 'varying vec3 d;void main(){vec3 n=normalize(d);gl_FragColor=vec4(skyCol(n,1.),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const o = new T.Mesh(new T.SphereGeometry(10, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
/* the moon over the summit: large, low and a little too close, as dreams do it */
export function makeMoon() {
  const m = new T.ShaderMaterial({ uniforms: skyU, transparent: true, depthWrite: false, fog: false, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: SKY + 'varying vec2 u;void main(){float r=length(u);vec3 n=vec3(u/.62,0.);float q=dot(n.xy,n.xy);float disc=smoothstep(1.,.985,q);n.z=sqrt(max(0.,1.-q));float mare=sf(u*3.2+4.)*.6+sf(u*9.)*.4;vec3 c=mix(vec3(.78,.7,.86),vec3(1.12,1.04,1.1),smoothstep(.38,.66,mare))*(.55+.5*n.z);float glow=exp(-max(r-.62,0.)*7.)*.42;gl_FragColor=vec4(c*disc*1.5+vec3(.8,.62,1.)*glow*(1.-disc),max(disc,glow)*smoothstep(.12,.7,uNight));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  const o = new T.Mesh(new T.PlaneGeometry(1, 1), m); o.scale.setScalar(620); o.renderOrder = -9; return o;
}

/* ---------- the sea, which is also the flood ---------- */
export function makeSea() {
  const m = new T.ShaderMaterial({ uniforms: { ...skyU, uFog: { value: new T.Color() }, uFogD: { value: .001 }, uFlood: { value: 0 } }, transparent: true, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: SKY + `varying vec3 w;uniform vec3 uFog;uniform float uFogD,uFlood;
    vec2 wave(vec2 p,float s){vec2 e=vec2(.35,0.);float a=sf(p*s+uTime*.05),b=sf((p+e.xy)*s+uTime*.05),c=sf((p+e.yx)*s+uTime*.05);return vec2(a-b,a-c)/e.x;}
    void main(){vec3 V=normalize(cameraPosition-w);float dist=length(cameraPosition-w),fade=1./(1.+dist*.006);
      vec2 g=wave(w.xz+uTime*vec2(.5,.32),.09)*7.+wave(w.xz-uTime*vec2(.34,.6),.31)*3.*fade+wave(w.xz+uTime*vec2(.9,-.5),1.15)*1.1*fade*fade;vec3 n=normalize(vec3(g.x*.13,1.,g.y*.13));
      float f=.025+.975*pow(1.-max(dot(n,V),0.),5.);vec3 r=reflect(-V,n);r.y=abs(r.y)+.01;vec3 sky=skyCol(normalize(r),0.);
      vec3 deep=mix(vec3(.05,.19,.25),vec3(.012,.03,.075),uNight);deep=mix(deep,vec3(.10,.17,.17),uFlood*.6);
      float foam=smoothstep(.62,.8,sf(w.xz*.55+g*.4+uTime*.12))*smoothstep(.55,.75,sf(w.xz*.05-uTime*.02))*(.25+.5*uFlood)*fade;
      vec3 c=mix(deep,sky,f);float sp=pow(max(dot(normalize(uSun+V),n),0.),420.);c+=vec3(7.,4.2,2.3)*sp*(1.-uNight);c=mix(c,mix(vec3(1.,.78,.78),vec3(.3,.3,.5),uNight),foam*.7);
      vec3 md=normalize(vec3(.540,.151,-.828));float mp=pow(max(dot(normalize(md+V),normalize(vec3(n.x*1.6,n.y,n.z*1.6))),0.),220.);c+=vec3(1.5,1.35,1.8)*mp*uNight;
      c=mix(skyCol(normalize(vec3(-V.x,.004,-V.z)),0.),c,exp(-pow(dist*uFogD*1.5,2.)));gl_FragColor=vec4(c,mix(.93,1.,f));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(new T.PlaneGeometry(9000, 9000), m); o.rotation.x = -Math.PI / 2; o.frustumCulled = false; o.renderOrder = 2; return o;
}

/* ---------- the road ---------- */
export function makeRoadMesh(L, aniso) {
  const cols = 9, g = strip(L.n, cols, (i, j) => { const d = (j / (cols - 1) * 2 - 1) * L.half[i]; return [L.x[i] - L.tz[i] * d, L.y[i] - d * L.bank[i] + .02 - .025 * (Math.abs(d) / L.half[i]) ** 4, L.z[i] + L.tx[i] * d]; }, (i, j) => [(j / (cols - 1) * 2 - 1) * L.half[i], i * STEP]);
  g.setAttribute('half', new T.BufferAttribute(new Float32Array(L.n * cols).map((_, o) => L.half[Math.floor(o / cols)]), 1));
  const m = new T.MeshStandardMaterial({ map: tex('asphalt_02', 'diff', aniso, true), normalMap: tex('asphalt_02', 'nor', aniso), roughnessMap: tex('asphalt_02', 'rough', aniso), normalScale: new T.Vector2(.9, .9), roughness: .95, color: 0xa79fae });
  for (const k of ['map', 'normalMap', 'roughnessMap']) m[k].repeat.set(1 / 4.5, 1 / 4.5);
  // sea mist has settled on it: smoother where tyres run and in broad damp patches, so it takes the colour of the sky at a low angle
  m.envMapIntensity = .9; m.onBeforeCompile = sh => { sh.uniforms.uNight = skyU.uNight; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aHalf;varying vec3 vR;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvR=vec3(uv,aHalf);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vR;float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y);}float ln(float x,float at,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x-at));}float gP,gDamp;uniform float uNight;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,gDamp*(1.-.5*gP));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,gDamp*.55));')
      .replace('#include <map_fragment>', `#include <map_fragment>
      float x=vR.x,s=vR.y,H=vR.z,a=max(fwidth(x),.005),town=step(5.6,H),worn=smoothstep(.16,.6,rn(vec2(x*5.,s*2.1))*.6+rn(vec2(x,s)*15.)*.4+.16);
      float yel=ln(x,-.15,.05,a)+ln(x,.15,.05,a),wh=ln(abs(x),H-.32,.055,a)*(1.-town)+town*(ln(abs(x),3.25,.055,a)*step(.6,fract(s/11.)))+town*ln(abs(x),H-.2,.04,a)*step(.72,fract(s/6.4));
      float cw=mod(s,105.);wh=max(wh,town*step(60.,cw)*step(cw,63.4)*step(.5,fract(x/1.15))*step(abs(x),5.9));yel*=1.-town*step(58.,cw)*step(cw,65.);
      float tr=exp(-pow(abs(abs(abs(x)-H*.46)-.8)*3.,2.));diffuseColor.rgb*=mix(1.,.76,tr)*(.74+.46*rn(vec2(x*.3,s*.12)));
      float crack=smoothstep(.035,.0,abs(rn(vec2(x*.9,s*.32))-.5))*step(.55,rn(vec2(x*.2,s*.05)+4.));diffuseColor.rgb*=1.-.42*crack;
      gP=clamp(max(wh,yel),0.,1.)*worn;diffuseColor.rgb=mix(diffuseColor.rgb,yel>wh?vec3(.66,.36,.05):vec3(.66,.63,.6),gP);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.4,.3),town*.55*smoothstep(H-1.1,H,abs(x))*rn(vec2(x*2.,s*.7)));
      gDamp=smoothstep(.4,.72,rn(vec2(x*.34,s*.11)+6.)*.68+rn(vec2(x*1.3,s*.45))*.32+tr*.1)*(.62+.25*uNight);diffuseColor.rgb*=1.-.28*gDamp;`); };
  g.setAttribute('aHalf', g.getAttribute('half')); g.deleteAttribute('half');
  const o = new T.Mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; return o;
}

/* ---------- the mountain ---------- */
export function makeMountain(L, aniso) {
  const g = new T.Group(), from = Math.floor(L.spiralAt / STEP), ang = i => { const a = Math.atan2(-(L.z[i] - CENTRE[1]), -(L.x[i] - CENTRE[0])); return (a + TAU) % TAU; }, un = [];   // angle that keeps counting up, turn after turn
  let prev = 0, turn = 0; for (let i = from; i < L.n; i++) { let a = ang(i); if (i > from && a < prev - 3) turn++; else if (i === from && a > 5) a -= TAU; prev = a; un[i] = a + turn * TAU; }
  const atAngle = (a, start) => { let i = start; while (i < L.n - 1 && un[i] < a) i++; const j = Math.max(from, i - 1), t = clamp((a - un[j]) / ((un[i] - un[j]) || 1), 0, 1); return [j, i, t]; };
  const edge = (i, d) => [L.x[i] - L.tz[i] * d, L.y[i] - d * L.bank[i], L.z[i] + L.tx[i] * d];
  // A scanned cliff face (ambientCG Rock023, CC0) laid on from three sides at two sizes, so no tile shows; our own colours tint it.
  const rock = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), rA = tex('rock023', 'diff', aniso, true), rN = tex('rock023', 'nor', aniso); rock.onBeforeCompile = sh => { sh.uniforms.uRock = { value: rA }; sh.uniforms.uRockN = { value: rN };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW,vRN;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvRW=(modelMatrix*vec4(transformed,1.)).xyz;vRN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRW,vRN;uniform sampler2D uRock,uRockN;
      vec3 rTri(sampler2D m,vec3 p,vec3 w){return texture2D(m,p.zy).rgb*w.x+texture2D(m,p.xz).rgb*w.y+texture2D(m,p.xy).rgb*w.z;}
      vec3 rNor(vec3 p,vec3 n,vec3 w,float k){vec3 a=texture2D(uRockN,p.zy).xyz*2.-1.,b=texture2D(uRockN,p.xz).xyz*2.-1.,c=texture2D(uRockN,p.xy).xyz*2.-1.;
        return vec3(0.,a.y,a.x)*w.x*k+vec3(b.x,0.,b.y)*w.y*k+vec3(c.x,c.y,0.)*w.z*k;}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 rw=pow(abs(normalize(vRN)),vec3(5.));rw/=rw.x+rw.y+rw.z;vec3 rP=vRW+vec3(0.,sin(vRW.x*.021+vRW.z*.017)*5.,0.),rL=rTri(uRock,rP*.027,rw),rS=rTri(uRock,rP*.104+.37,rw);
      float rl=dot(rL,vec3(.333))/.24,rs=dot(rS,vec3(.333))/.24;diffuseColor.rgb*=clamp(pow(rl,1.35)*mix(1.,rs,.75),.12,1.7)*mix(vec3(1.),rL/max(.02,dot(rL,vec3(.333))),.6);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 wn=normalize(vRN);normal=normalize(normal+(viewMatrix*vec4(rNor(rP*.027,wn,rw,1.5)+rNor(rP*.104+.37,wn,rw,.9),0.)).xyz);}`); };
  const col = new T.Color(), A = new T.Color('#8d6f82'), B = new T.Color('#c49a8e'), C = new T.Color('#5a4c6c'), G = new T.Color('#4f6a4a'), G2 = new T.Color('#86915a');
  const paint = (geo, moss) => { const p = geo.attributes.position, n = geo.attributes.normal, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), band = fbm(x * .02, y * .16 + fbm(x * .05, y * .02, z * .05) * 3, z * .02), up = Math.abs(n.getY(i)); col.copy(C).lerp(A, clamp(band * 1.8 - .2, 0, 1)).lerp(B, clamp((band - .55) * 3, 0, 1)); const m = clamp((up - .32) * 3 + (moss(i) - .5) + (fbm(x * .12, y * .12, z * .12) - .5) * 1.8, 0, 1); col.lerp(noise(x * .4, y, z * .4) > .5 ? G : G2, m * .85); c.set([col.r, col.g, col.b], i * 3); } geo.setAttribute('color', new T.BufferAttribute(c, 3)); return geo; };
  // inner edge of each turn, up the cliff, to the outer edge of the turn above
  const list = []; for (let i = from; i < L.n; i++) list.push(i); const ROWS = 15, ledges = [];
  const face = strip(list.length, ROWS, (q, r) => { const i = list[q], t = r / (ROWS - 1), a = edge(i, L.half[i]), [j, k, f] = atAngle(un[i] + TAU, i); let b; if (un[L.n - 1] >= un[i] + TAU) { const e0 = edge(j, -L.half[j]), e1 = edge(k, -L.half[k]); b = e0.map((v, m) => v + (e1[m] - v) * f); } else { const rad = Math.min(TOP_R - 1, Math.hypot(a[0] - CENTRE[0], a[2] - CENTRE[1]) - 1), d = Math.atan2(a[2] - CENTRE[1], a[0] - CENTRE[0]), R2 = Math.min(rad, TOP_R - .5); b = [CENTRE[0] + Math.cos(d) * R2, L.y[L.n - 1] - .2, CENTRE[1] + Math.sin(d) * R2]; }
    const e = t * t * (3 - 2 * t) * .5 + t * .5, p = [a[0] + (b[0] - a[0]) * (r < 2 ? t * .5 : e), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * (r < 2 ? t * .5 : e)], ox = p[0] - CENTRE[0], oz = p[2] - CENTRE[1], l = Math.hypot(ox, oz) || 1, w = Math.sin(Math.PI * t) ** .6, h = Math.max(0, b[1] - a[1]), n = (fbm(p[0] * .07, p[1] * .05, p[2] * .07) - .5) * Math.min(13, h * .32) * w + Math.abs(noise(p[0] * .3, p[1] * .22, p[2] * .3) - .5) * 3.2 * w - w * Math.min(2.4, h * .05);
    const o = [p[0] + ox / l * n, p[1], p[2] + oz / l * n]; if ((r === 3 || r === 6) && q % 6 === 0) ledges.push(o); return o; }, (q, r) => [q * STEP, 0]);
  { const p = face.attributes.position, u = face.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.floor(i / ROWS) * STEP, p.getY(i)); } face.computeVertexNormals(); paint(face, i => (i % ROWS < 2 || i % ROWS > ROWS - 3) ? 1.3 : .1);
  const rockD = rock.clone(); rockD.onBeforeCompile = rock.onBeforeCompile; rockD.side = T.DoubleSide; const wall = new T.Mesh(face, rockD); wall.receiveShadow = true; wall.castShadow = true; wall.frustumCulled = false; g.add(wall);
  // from the outer edge of the first turn down into the sea, and a skirt under the causeway end
  const first = list.filter(i => un[i] < TAU + .1), base = strip(first.length, 12, (q, r) => { const i = first[q], t = r / 11, a = edge(i, -L.half[i]), ox = a[0] - CENTRE[0], oz = a[2] - CENTRE[1], l = Math.hypot(ox, oz), out = t * (16 + a[1] * .42), n = (fbm(a[0] * .06, t * 4 + a[1] * .05, a[2] * .06) - .4) * 12 * Math.sin(Math.PI * Math.min(1, t * 1.1)); return [a[0] + ox / l * (out + n), a[1] + (-26 - a[1]) * t, a[2] + oz / l * (out + n)]; }, (q, r) => [q * STEP, r * 6]); paint(base, i => i % 12 < 2 ? 1.2 : .2); const foot = new T.Mesh(base, rockD); foot.receiveShadow = true; foot.frustumCulled = false; g.add(foot);
  // the flat top
  const yT = L.y[L.n - 1], top = new T.Mesh(new T.CylinderGeometry(TOP_R, TOP_R - 5, 26, 72, 6), rockD); top.position.set(CENTRE[0], yT - 13.02, CENTRE[1]); { const p = top.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 12.9) { const x = p.getX(i), z = p.getZ(i), n = 1 + (fbm(x * .1, p.getY(i) * .1, z * .1) - .5) * .28; p.setX(i, x * n); p.setZ(i, z * n); } top.geometry.computeVertexNormals(); paint(top.geometry, () => .1); } g.add(top);
  const pad = new T.Mesh(new T.CircleGeometry(TOP_R - .6, 72), new T.MeshStandardMaterial({ map: tex('concrete_pavement', 'diff', aniso, true), normalMap: tex('concrete_pavement', 'nor', aniso), color: 0xe4def2, roughness: .62 })); for (const k of ['map', 'normalMap']) pad.material[k].repeat.set(14, 14); pad.rotation.x = -Math.PI / 2; pad.position.set(CENTRE[0], yT - .015, CENTRE[1]); pad.receiveShadow = true; g.add(pad);
  // cypress and scrub wherever there is a ledge
  // foliage: small cards of drawn leaves set round a shape and facing every way, shaded as if the whole clump were round
  const leaf = (petal) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let k = 0; k < (petal ? 46 : 60); k++) { const a = hash(k, 3, petal ? 7 : 1) * TAU, r = Math.sqrt(hash(k, 9, 2)) * 98, v = 150 + hash(k, 5, 4) * 105 | 0; x.save(); x.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); x.rotate(hash(k, 1, 8) * TAU); x.fillStyle = `rgb(${v},${v},${v})`; const L0 = petal ? 21 : 24, W0 = petal ? 13 : 8; x.beginPath(); x.moveTo(-L0, 0); x.quadraticCurveTo(-L0 * .1, -W0 * 1.6, L0, 0); x.quadraticCurveTo(-L0 * .1, W0 * 1.6, -L0, 0); x.fill(); x.strokeStyle = `rgba(60,60,60,.35)`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-L0, 0); x.lineTo(L0 * .8, 0); x.stroke(); x.restore(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const clump = (n, size, at) => mergeGeometries(Array.from({ length: n }, (_, k) => { const [x, y, z, nx, ny, nz] = at(k), q = new T.PlaneGeometry(size, size).rotateX(hash(k, 2, 5) * 6).rotateY(hash(k, 4, 1) * 6).translate(x, y, z), m = q.attributes.normal; for (let v = 0; v < 4; v++) m.setXYZ(v, nx, ny, nz); return q; }));
  const ballAt = k => { const y = 1 - 2 * hash(k, 7, 7), a = k * 2.4, w = Math.sqrt(1 - y * y), r = .5 + .4 * hash(k, 8, 3); return [Math.cos(a) * w * r, y * r * .72 + .12, Math.sin(a) * w * r, Math.cos(a) * w, y * .8 + .3, Math.sin(a) * w]; };
  const bush = clump(26, .85, ballAt), cyp = clump(44, .8, k => { const y = k / 43 * 4.9, a = k * 2.4, r = .46 * Math.min(1, y * 1.3 + .3) * (1 - y / 5.3) + .03; return [Math.cos(a) * r, y + .2, Math.sin(a) * r, Math.cos(a), .25, Math.sin(a)]; }), LEAF = leaf(false), PETAL = leaf(true);
  const plant = (geo, list, cols, rough) => { const o = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .9, map: rough ? PETAL : LEAF, alphaTest: .45, side: T.DoubleSide }), list.length), c = new T.Color(); list.forEach((m, i) => { o.setMatrixAt(i, m); o.setColorAt(i, c.set(cols[Math.floor(R() * cols.length)]).multiplyScalar(rr(.75, 1.2))); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); };
  const inn = (p, d, y) => { const l = Math.hypot(p[0] - CENTRE[0], p[2] - CENTRE[1]), k = (l - d) / l; return [CENTRE[0] + (p[0] - CENTRE[0]) * k, p[1] + y, CENTRE[1] + (p[2] - CENTRE[1]) * k]; }, A1 = [], A2 = [], A3 = [];
  // the top: a low wall all the way round but for the road, two benches turned to the moon, and a mast with one red light
  const lane = (x, z) => { let d = 99; for (let i = L.n - 75; i < L.n; i++) d = Math.min(d, Math.hypot(L.x[i] - x, L.z[i] - z)); return d; }, wallB = []; for (let k = 0; k < 84; k++) { const a = k / 84 * TAU, wx = CENTRE[0] + Math.cos(a) * (TOP_R - .9), wz = CENTRE[1] + Math.sin(a) * (TOP_R - .9); if (lane(wx, wz) < 6.2) continue; wallB.push(new T.BoxGeometry(2.2, .62, .34).rotateY(-a + Math.PI / 2).translate(CENTRE[0] + Math.cos(a) * (TOP_R - .9), yT + .31, CENTRE[1] + Math.sin(a) * (TOP_R - .9))); }
  const mA = Math.atan2(-2300, 1500); for (const o of [-.16, .16]) { const x = CENTRE[0] + Math.cos(mA + o) * (TOP_R - 5), z = CENTRE[1] + Math.sin(mA + o) * (TOP_R - 5); for (const [w, h, d, y, back, sx] of [[2, .05, .13, .46, -.17, 0], [2, .05, .13, .46, 0, 0], [2, .05, .13, .46, .17, 0], [2, .11, .04, .66, -.27, 0], [2, .11, .04, .82, -.3, 0], [.09, .46, .46, .22, 0, -.78], [.09, .46, .46, .22, 0, .78], [.07, .5, .05, .68, -.25, -.78], [.07, .5, .05, .68, -.25, .78]]) wallB.push(new T.BoxGeometry(w, h, d).translate(sx, y, back).rotateY(-mA + Math.PI / 2).translate(x, yT, z)); }
  const wl = new T.Mesh(mergeGeometries(wallB), new T.MeshStandardMaterial({ map: tex('concrete_wall_008', 'diff', aniso, true), color: 0x9d8fa6, roughness: .85 })); wl.castShadow = wl.receiveShadow = true; g.add(wl);
  const mx = CENTRE[0] + Math.cos(mA + 1.15) * (TOP_R - 6), mz = CENTRE[1] + Math.sin(mA + 1.15) * (TOP_R - 6), bars = []; for (let k = 0; k < 9; k++) { const y = k * 2, w = .8 - k * .07, w2 = w - .07; for (let q = 0; q < 3; q++) { const a = q / 3 * TAU, b = (q + 1) / 3 * TAU, P0 = new T.Vector3(Math.cos(a) * w, y, Math.sin(a) * w), P1 = new T.Vector3(Math.cos(a) * w2, y + 2, Math.sin(a) * w2), P2 = new T.Vector3(Math.cos(b) * w2, y + 2, Math.sin(b) * w2); for (const [A0, B0, t] of [[P0, P1, .07], [P0, P2, .035], [P1, P2, .035]]) { const l = A0.distanceTo(B0), qn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B0.clone().sub(A0).normalize()); bars.push(new T.BoxGeometry(t, l, t).applyMatrix4(new T.Matrix4().compose(A0.clone().add(B0).multiplyScalar(.5), qn, new T.Vector3(1, 1, 1)))); } } }
  const mast = new T.Mesh(mergeGeometries(bars), new T.MeshStandardMaterial({ color: 0x8d8798, metalness: .6, roughness: .5 })); mast.position.set(mx, yT, mz); mast.castShadow = true; const lampR = new T.Mesh(new T.SphereGeometry(.16, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(6, .5, .7) })); lampR.position.set(mx, yT + 18.3, mz); g.add(mast, lampR);
  // scrub at the foot of the cliff, bougainvillea spilling down it, a cypress now and then
  for (let q = 0; q < list.length; q += 2) { const i = list[q], a = edge(i, L.half[i] + .35); if (R() < .62 && a[1] < yT - 3) A1.push(M4(...inn(a, rr(-.1, .5), .15), R() * 6, rr(.5, 1), rr(.45, .9), rr(.5, 1))); }
  ledges.forEach((p, i) => { if (R() < .26 && p[1] < yT - 7) { const [x, y, z] = inn(p, -.5, rr(-1, 2)); for (let k = 0; k < 4; k++) A2.push(M4(x + rr(-.9, .9), y - k * .75, z + rr(-.9, .9), R() * 6, 1.1 - k * .16, 1, 1.1 - k * .16)); } if (R() < .14 && p[1] < yT - 16) A3.push(M4(...inn(p, .2, -.3), R() * 6, rr(.8, 1.3), rr(.8, 1.4), rr(.8, 1.3))); });
  plant(bush, A1, ['#4d6440', '#64784a', '#3f5a48', '#7f8455']); plant(bush, A2, ['#c0407e', '#d8588f', '#a63a86', '#54683f', '#e07a9e'], true); plant(cyp, A3, ['#2f4a3a', '#36543f']);
  return { group: g, yTop: yT };
}

/* ---------- rails, lamps, markers ---------- */
export function makeRoadside(L, mobile) {
  const g = new T.Group(), start = Math.floor((PARTS.boulevard + 6) / STEP), steel = new T.MeshStandardMaterial({ color: 0xb9b4c2, roughness: .38, metalness: .85, side: T.DoubleSide }), posts = [], glow = [], poles = [], arrows = [];
  const pt = (i, d, y) => [L.x[i] - L.tz[i] * d, L.y[i] - d * L.bank[i] + y, L.z[i] + L.tx[i] * d];
  for (const side of [-1, 1]) { const end = side < 0 ? L.n : Math.floor(L.spiralAt / STEP) - 6, prof = [[0, .42], [.07, .5], [0, .58], [.07, .66], [0, .74]], m = end - start; if (m < 2) continue;
    const r = new T.Mesh(strip(m, 5, (i, j) => pt(start + i, side * (L.half[start + i] - .18 + prof[j][0] * -1), prof[j][1]), (i, j) => [i, j]), steel); r.castShadow = !mobile; r.frustumCulled = false; g.add(r);
    for (let i = start; i < end; i += 2) { posts.push([...pt(i, side * (L.half[i] - .1), .35), Math.atan2(-L.tx[i], -L.tz[i])]); if ((i - start) % 6 === 0) glow.push([...pt(i, side * (L.half[i] - .27), .62), side]); }
    for (let i = start + 8; i < end - 4; i += side < 0 && i * STEP > L.spiralAt ? 22 : 18) poles.push([...pt(i, side * (L.half[i] + .15), 0), Math.atan2(-L.tx[i], -L.tz[i]), side]); }
  for (let i = Math.floor(L.spiralAt / STEP) + 10; i < L.n - 20; i += 3) if (L.k[i] > .026) arrows.push([...pt(i, -(L.half[i] + .1), 1.25), i]);
  const inst = (geo, mat, arr, f) => { const o = new T.InstancedMesh(geo, mat, arr.length); arr.forEach((a, i) => o.setMatrixAt(i, f(a))); o.frustumCulled = false; g.add(o); return o; };
  inst(new T.BoxGeometry(.09, .72, .12), steel, posts, a => M4(a[0], a[1], a[2], a[3]));
  inst(new T.BoxGeometry(.05, .09, .09), new T.MeshBasicMaterial({ color: new T.Color(2.4, 1.1, .35) }), glow, a => M4(a[0], a[1], a[2]));
  const lampGeo = mergeGeometries([new T.CylinderGeometry(.06, .1, 5.4, 8).translate(0, 2.7, 0), new T.CylinderGeometry(.16, .19, .4, 8).translate(0, .2, 0), new T.TorusGeometry(.5, .045, 6, 12, Math.PI).translate(.5, 5.4, 0)]); inst(lampGeo, new T.MeshStandardMaterial({ color: 0x2a2632, roughness: .5, metalness: .6 }), poles, a => M4(a[0], a[1], a[2], a[3] + (a[4] < 0 ? 0 : Math.PI)));
  const bulbs = poles.map(a => { const r = a[3] + (a[4] < 0 ? 0 : Math.PI); return [a[0] + Math.cos(r), a[1] + 5.2, a[2] - Math.sin(r)]; }); inst(new T.SphereGeometry(.17, 10, 8), new T.MeshBasicMaterial({ color: new T.Color(5, 3.3, 1.7) }), bulbs, a => M4(a[0], a[1], a[2]));
  const ac = document.createElement('canvas'); ac.width = ac.height = 64; { const c = ac.getContext('2d'); c.fillStyle = '#15111c'; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#ffd36b'; c.lineWidth = 11; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(20, 8); c.lineTo(44, 32); c.lineTo(20, 56); c.stroke(); } const at2 = new T.CanvasTexture(ac); at2.colorSpace = T.SRGBColorSpace;
  inst(new T.BoxGeometry(.07, 1.35, .07), steel, arrows, a => M4(a[0], a[1] - .55, a[2]));
  inst(new T.PlaneGeometry(.75, .75), new T.MeshStandardMaterial({ map: at2, emissiveMap: at2, emissive: 0xffffff, emissiveIntensity: .7, roughness: .6, side: T.DoubleSide }), arrows, a => { const i = a[3], m = new T.Matrix4().makeBasis(new T.Vector3(-L.tz[i] * .5 + L.tx[i] * .86, 0, L.tx[i] * .5 + L.tz[i] * .86).normalize(), new T.Vector3(0, 1, 0), new T.Vector3(-L.tz[i] * .86 - L.tx[i] * .5, 0, L.tx[i] * .86 - L.tz[i] * .5).normalize()); m.setPosition(a[0], a[1], a[2]); return m; });
  const halo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(bulbs.flat(), 3)); g.add(new T.Points(halo, new T.PointsMaterial({ map: glowTex(), color: new T.Color(1.4, .85, .45), size: 3.4, transparent: true, opacity: .55, blending: T.AdditiveBlending, depthWrite: false, fog: false }))); g.children.at(-1).frustumCulled = false;
  { const rail = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(glow.flatMap(a => [a[0], a[1] + .3, a[2]]), 3)), coil = new T.Points(rail, new T.PointsMaterial({ map: glowTex(), color: new T.Color(3.4, 1.9, .9), size: mobile ? 5 : 6.5, sizeAttenuation: false, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false, fog: false })); coil.frustumCulled = false; coil.renderOrder = 2; g.add(coil); g.userData.coil = coil; }   // the rail reflectors, seen from far off
  { const far = new T.Points(halo, new T.PointsMaterial({ map: glowTex(), color: new T.Color(2.2, 1.35, .75), size: mobile ? 5 : 6, sizeAttenuation: false, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); far.frustumCulled = false; far.renderOrder = 2; g.add(far); }   // from far off, a coil of lights up the rock
  return { group: g, bulbs };
}
let GT = null; export function glowTex() { if (GT) return GT; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#ffff'); r.addColorStop(.25, '#fff8'); r.addColorStop(1, '#fff0'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return GT = new T.CanvasTexture(c); }

/* ---------- Mission Beach ---------- */
const SIGNS = ['SURF RENTALS', 'TACOS · OPEN LATE', 'MISSION MARKET', 'SKATE SHOP', 'SMOOTHIES', 'BAIT & TACKLE', 'ARCADE', 'BEACH CRUISERS', 'COFFEE', 'LIQUOR', 'SWIM', 'LAUNDROMAT'];
// four kinds of shop behind the glass: shelves, boards on a wall, a rail of clothes, and a bare wall with one big picture
const SHOP = `if(kd<.18){float sh=step(.5,fract(q.y*6.));wallC*=.7+.6*sh*fh(floor(vec2(q.x*14.,q.y*6.))+c);}
  else if(kd<.45){float b=floor(q.x*7.),bx=fract(q.x*7.)-.5,by=(q.y-.46)/.36;float in_=smoothstep(.02,-.02,abs(bx)-.32*sqrt(max(0.,1.-by*by)));vec3 bc=.55+.45*cos(6.283*(fh(vec2(b,c.x))+vec3(0.,.3,.6)));wallC=mix(wallC*vec3(.75,.95,1.),mix(bc,vec3(1.),step(abs(bx),.025)),in_);}
  else if(kd<.76){float b=floor(q.x*24.);float dr=step(q.y,.62)*step(.3+.12*fh(vec2(b,c.x)),q.y);vec3 cc=.5+.4*cos(6.283*(fh(vec2(b,4.))+vec3(.1,.35,.6)));wallC=mix(wallC,cc,dr);wallC*=1.-.7*smoothstep(.012,.0,abs(q.y-.64));}
  else{vec2 r=abs(q.xy-vec2(.5,.52))-vec2(.3,.24);float pic=step(max(r.x,r.y),0.);wallC=mix(wallC*mix(vec3(1.),pop,.45),mix(pop,vec3(1.,.85,.7),smoothstep(.3,.74,q.y)),pic);}`;
// the tide coming up the street: a low rolling front with a sheet of water behind it, as wide as the road between the shops
export function makeBore() {
  const N = 90, W = 22, g = strip(N, W, (i, j) => [(j / (W - 1) - .5) * 19.2, 0, i < 30 ? i * .16 : 4.8 + (i - 30) * 2.4], (i, j) => [j / (W - 1), i < 30 ? i * .16 : 4.8 + (i - 30) * 2.4]);
  const m = new T.ShaderMaterial({ uniforms: { ...skyU, uH: { value: 1 }, uFog: { value: new T.Color() } }, side: T.DoubleSide, vertexShader: `varying vec3 w;varying vec2 vU;varying float vC;uniform float uTime,uH;
    void main(){vec3 p=position;float z=uv.y,x=p.x;float wob=sin(x*.7+uTime*2.1)*.35+sin(x*1.9-uTime*3.3)*.16;float f=clamp((z+wob*.8)/2.6,0.,1.);float crest=exp(-pow(abs(z-2.6+wob*.6)/1.7,2.));
      float ed=smoothstep(9.6,7.2,abs(x));p.y=mix(.02,1.,ed)*(smoothstep(0.,1.,f)*(1.05+.12*sin(z*.5-uTime*2.6+x*.3)*step(3.,z))+crest*(.95+wob*.6))*uH;p.z-=crest*.7;vC=crest;vU=uv;vec4 q=modelMatrix*vec4(p,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: SKY + `varying vec3 w;varying vec2 vU;varying float vC;uniform vec3 uFog;
    void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(n.y<0.)n=-n;vec2 d=vec2(sf(w.xz*1.3+uTime*vec2(.3,1.1)),sf(w.zx*1.7-uTime*vec2(.5,.9)))-.5;n=normalize(n+vec3(d.x,0.,d.y)*.7);vec3 V=normalize(cameraPosition-w);float f=.04+.96*pow(1.-max(dot(n,V),0.),4.);vec3 r=reflect(-V,n);r.y=abs(r.y)+.02;
      float z=vU.y,face=smoothstep(3.4,1.6,z);vec3 body=mix(vec3(.035,.11,.13),vec3(.13,.27,.27),smoothstep(.2,1.,vC));vec3 c=mix(body,skyCol(normalize(r),0.)*.8,f*mix(.7,.3,face));
      float a=sf(vec2(w.x*2.2,z*.9-uTime*1.5)),b=sf(vec2(w.x*6.5,z*2.6-uTime*2.6)),fm=a*.6+b*.4;
      float lip=smoothstep(.62,.95,vC+(fm-.5)*.75),streak=smoothstep(.56,.72,fm)*face*.55,toe=smoothstep(1.1,.1,z+(a-.5)*1.4),back=smoothstep(.55,.75,fm)*smoothstep(40.,4.,z)*(1.-face)*.8;
      float foam=clamp(max(max(lip,toe),max(streak,back)),0.,1.);c=mix(c,mix(vec3(.40,.34,.47),vec3(.78,.62,.66),b*.7+.3*vC),foam);
      c=mix(c,uFog,1.-exp(-length(cameraPosition-w)*.0011));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.visible = false; return o;
}
const KD = `float kd=fract(sin(floor(vW.z/9.)*12.9898+step(0.,vWN.x)*4.1)*43758.5453);vec3 pop=.5+.5*cos(6.283*(fh(c+21.)+vec3(0.,.33,.67)));
        vec3 L=lamp(fh(c+9.1))`;
// and the side walls, which is what you mostly see from the street, follow the kind of shop
const SIDE = `if(shop&&kd>=.18){float u=q.z*4.,b=floor(u),bx=fract(u)-.5;vec3 cc=.5+.42*cos(6.283*(fh(vec2(b,c.x)+13.)+vec3(.05,.35,.62)));
            if(kd<.45){float by=(q.y-.45)/.35,in_=smoothstep(.03,-.03,abs(bx)-.3*sqrt(max(0.,1.-by*by)));wallC=mix(wallC*vec3(.72,.95,1.05),mix(cc,vec3(1.),step(abs(bx),.03)),in_);}
            else if(kd<.76){float t2=q.z*22.;float dr=step(q.y,.6)*step(.28+.14*fh(vec2(floor(t2),c.x)),q.y);wallC=mix(wallC*mix(vec3(1.),pop,.25),(.5+.42*cos(6.283*(fh(vec2(floor(t2),5.))+vec3(.1,.35,.6))))*(.7+.3*sin(fract(t2)*3.14)),dr);wallC*=1.-.7*smoothstep(.014,.0,abs(q.y-.62));}
            else{wallC*=mix(vec3(1.),pop,.55);float pic=step(abs(bx),.3)*step(abs(q.y-.55),.17);wallC=mix(wallC,mix(cc,vec3(1.,.9,.8),smoothstep(.4,.72,q.y)),pic);wallC*=1.-.5*step(q.y,.09);}
          }else if(shop){float row=`;
export function makeBeach(L, aniso, mobile) {
  const g = new T.Group(), xr = z => at(L, clamp(-z, 0, L.length)).x, Z0 = 70, Z1 = -PARTS.boulevard - 16;
  // land: flat under the town, sloping into the water on both sides and at the far end
  const nx = 48, nz = 90, land = strip(nz, nx, (i, j) => { const z = Z0 + (Z1 - Z0) * i / (nz - 1), u = j / (nx - 1) * 2 - 1, x = xr(Math.min(0, z)) + Math.sign(u) * Math.abs(u) ** 1.35 * 88, d = x - xr(Math.min(0, z)), e = d < 0 ? clamp((-d - 27) / 50, 0, 1) : clamp((d - 25) / 40, 0, 1), end = clamp((Z1 + 26 - z) / 26, 0, 1); return [x, -.12 - e * e * 9 - e * 1.2 - (Math.abs(d) > 7 ? end * end * 8 : end * 1.4) + (e > 0 && e < .5 ? (noise(x * .12, 0, z * .12) - .5) * .8 : 0), z]; }, (i, j) => [i, j]);
  { const p = land.attributes.position, u = land.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 7, p.getZ(i) / 7); }
  const sandM = new T.MeshStandardMaterial({ map: tex('white_plaster_02', 'diff', aniso, true), color: 0xf3d3a8, roughness: 1 }), sand = new T.Mesh(land, sandM); sand.receiveShadow = true; g.add(sand);
  const paveM = new T.MeshStandardMaterial({ map: tex('concrete_pavement', 'diff', aniso, true), normalMap: tex('concrete_pavement', 'nor', aniso), color: 0xc9b9b4, roughness: .85 }); for (const k of ['map', 'normalMap']) paveM[k].repeat.set(1 / 2.4, 1 / 2.4);
  const pave = (d0, d1, y, s0 = -66, s1 = PARTS.boulevard) => { const n = Math.ceil((s1 - s0) / 6), o = new T.Mesh(strip(n + 1, 2, (i, j) => { const s = s0 + (s1 - s0) * i / n, p = at(L, Math.max(0, s)), d = j ? d1 : d0; return [p.x + d, y, s < 0 ? -s : p.z]; }, (i, j) => [j ? d1 : d0, s0 + (s1 - s0) * i / n]), paveM); o.receiveShadow = true; g.add(o); };
  pave(-9.6, -6.5, .14); pave(6.5, 9.6, .14); pave(-27, -22.5, .1); pave(-6.5, 6.5, -.03, -66, 1);   // sidewalks, the boardwalk, and the street carrying on behind you
  // buildings: a few storeys of rooms over shops, painted in beach colours, with the side streets open to the sea
  const FM = [0, 1, 2].map(k => facadeMaterial(k, aniso)), tint = ['#e7b9a6', '#a9c9c4', '#e8d3b2', '#d3a3bd', '#b9bfe0', '#f0ded0', '#c8d8b8'], bays = new Map(), stone = [], awn = [], signs = [], ac = [];
  const boxUV = (w, h, d) => { const b = new T.BoxGeometry(w, h, d), n = b.attributes.normal, u = b.attributes.uv; for (let i = 0; i < u.count; i++) { const wide = Math.abs(n.getX(i)) > .5 ? d : w; u.setXY(i, u.getX(i) * Math.max(1, Math.round(wide / 4.2)), u.getY(i) * Math.max(1, Math.round(h / 3.6))); } return b; };
  let si = 0; for (const side of [-1, 1]) for (let z = 58; z > -PARTS.boulevard + (side < 0 ? 110 : 14);) { const w = rr(12, 22), gap = R() < .22 ? rr(8, 13) : rr(.4, 1.6), d = side < 0 ? 12 : rr(11, 15), floors = R() < .55 ? 2 : R() < .7 ? 3 : 1, h = floors * 3.6, zc = z - w / 2, x = xr(Math.min(0, zc)) + side * (9.7 + d / 2), k = Math.floor(R() * 3), c = tint[Math.floor(R() * tint.length)], key = k + c;
    if (!bays.has(key)) { const m = FM[k].clone(); m.onBeforeCompile = sh => { FM[k].onBeforeCompile(sh); const a = 'float sh=step(.5,fract(q.y*6.));wallC*=.7+.6*sh*fh(floor(vec2(q.x*14.,q.y*6.))+c);'; for (const [x, y] of [[a, SHOP], ['vec3 L=lamp(fh(c+9.1))', KD], ['if(shop){float row=', SIDE]]) { if (!sh.fragmentShader.includes(x)) console.warn('shop fronts: missing', x); sh.fragmentShader = sh.fragmentShader.replace(x, y); } }; m.customProgramCacheKey = () => 'beach-shop' + k; m.defines = { ...FM[k].defines }; m.color.set(c).multiplyScalar(1.12); m.envMapIntensity = .7; bays.set(key, m); }
    const o = new T.Mesh(boxUV(d, h, w), bays.get(key)); o.position.set(x, h / 2, zc); o.castShadow = o.receiveShadow = true; g.add(o);
    stone.push(new T.BoxGeometry(d + .5, .32, w + .4).translate(x, h + .1, zc), new T.BoxGeometry(d + .1, .9, .2).translate(x, h + .5, zc - w / 2 + .1), new T.BoxGeometry(d + .1, .9, .2).translate(x, h + .5, zc + w / 2 - .1), new T.BoxGeometry(.2, .9, w).translate(x - side * (d / 2 - .1), h + .5, zc));
    for (let a = 0; a < 2; a++) ac.push(new T.BoxGeometry(1.5, 1, 1.2).translate(x + rr(-d / 4, d / 4), h + .7, zc + rr(-w / 3, w / 3)));
    const n = Math.max(1, Math.round(w / 6)); for (let q = 0; q < n; q++) awn.push([x - side * (d / 2 + .75), 2.95, zc - w / 2 + (q + .5) * w / n, side, w / n - .7]);
    if (floors > 1 && R() < .7) for (let f = 2; f < floors + 1; f++) if (f < floors || floors === 2) stone.push(new T.BoxGeometry(1.3, .14, w * .8).translate(x - side * (d / 2 + .6), f * 3.6 + .08, zc), new T.BoxGeometry(.05, .06, w * .8).translate(x - side * (d / 2 + 1.2), f * 3.6 + 1.05, zc), ...Array.from({ length: Math.floor(w * .8 / .55) }, (_, b) => new T.BoxGeometry(.035, .95, .035).translate(x - side * (d / 2 + 1.2), f * 3.6 + .55, zc - w * .4 + b * .55)));
    signs.push([SIGNS[si++ % SIGNS.length], x - side * (d / 2 + .12), 3.75, zc, side, Math.min(w * .7, 9)]); z -= w + gap; }
  const add = (list, m, sh = true) => { if (!list.length) return; const o = new T.Mesh(mergeGeometries(list.map(x => x.index ? x : x)), m); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  add(stone, new T.MeshStandardMaterial({ color: 0xe9dccf, roughness: .8 })); add(ac, new T.MeshStandardMaterial({ color: 0x9b98a0, roughness: .6, metalness: .3 }));
  { const c = document.createElement('canvas'); c.width = 128; c.height = 8; const x = c.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fff4ea' : '#d9698f'; x.fillRect(i * 16, 0, 16, 8); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; const geo = new T.PlaneGeometry(1, 1.75).rotateX(-1.2).rotateY(Math.PI / 2), o = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ map: t, roughness: .9, side: T.DoubleSide }), awn.length), cc = new T.Color(); awn.forEach((a, i) => { o.setMatrixAt(i, M4(a[0], a[1], a[2], a[3] < 0 ? 0 : Math.PI, 1, 1, a[4])); o.setColorAt(i, cc.set(['#ffffff', '#9fd8d2', '#ffd9a0', '#c9b6ff'][i % 4])); }); o.castShadow = true; g.add(o); }
  for (const [text, x, y, z, side, w] of signs) { const c = document.createElement('canvas'); c.width = 512; c.height = 72; const k = c.getContext('2d'); k.font = '700 46px "Inter Tight",system-ui,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; const hue = ['#ffd0ea', '#bff4ff', '#fff0b8', '#c9ffe4'][text.length % 4]; k.shadowColor = hue; k.shadowBlur = 14; k.fillStyle = hue; k.fillText(text, 256, 38, 490); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(w, w * 72 / 512), new T.MeshBasicMaterial({ map: t, transparent: true, color: new T.Color(1.7, 1.7, 1.7), depthWrite: false })); m.position.set(x - side * .1, y, z); m.rotation.y = -side * Math.PI / 2; g.add(m); }
  // palms: leaning trunks and arching fronds
  const spots = []; for (let s = 6; s < PARTS.boulevard - 6; s += 15) for (const side of [-1, 1]) spots.push([at(L, s).x + side * (7.5 + rr(0, .4)), .1, -s - (side > 0 ? 7 : 0) + rr(-1.5, 1.5), rr(7.5, 11.5)]); for (let i = 0; i < 26; i++) { const z = rr(-400, 50); spots.push([xr(Math.min(0, z)) - rr(29, 36), -.2, z, rr(7, 12)]); } makePalms(g, spots, mobile);
  // Belmont Park: a white wooden coaster by the sand
  const bz = -PARTS.boulevard + 56, bx = xr(bz) - 31, cr = u => [bx + Math.cos(u) * 17, 3 + 6.5 * (.5 + .5 * Math.sin(u * 2 + .6)) + 3.4 * Math.max(0, Math.sin(u * 3.)), bz + Math.sin(u) * 44], wood = [], N = 150, beam = (a, b, w) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); wood.push(new T.BoxGeometry(w, l, w).applyMatrix4(new T.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new T.Vector3(1, 1, 1)))); };
  for (let i = 0; i < N; i++) { const u = i / N * TAU, v = (i + 1) / N * TAU, a = cr(u), b = cr(v), o = Math.hypot(Math.cos(u) * 44, Math.sin(u) * 17), nx2 = Math.cos(u) * 44 / o, nz2 = Math.sin(u) * 17 / o; for (const s of [-.7, .7]) { const p = [a[0] + nx2 * s, a[1], a[2] + nz2 * s], r2 = [b[0] + nx2 * s, b[1], b[2] + nz2 * s]; beam(p, r2, .13); if (i % 2 === 0) { beam([p[0], -.3, p[2]], p, .15); if (a[1] > 4) beam([p[0], a[1] * .5, p[2]], [r2[0], a[1] * .5, r2[2]], .09); beam([p[0], a[1] * .08, p[2]], [r2[0], a[1] * .9, r2[2]], .08); } } if (i % 2 === 0) beam([a[0] - nx2 * .9, a[1], a[2] - nz2 * .9], [a[0] + nx2 * .9, a[1], a[2] + nz2 * .9], .1); }
  add(wood, new T.MeshStandardMaterial({ color: 0xcfc2c4, roughness: .8 }));
  const bulbs = []; for (let i = 0; i < 110; i++) { const p = cr(i / 110 * TAU); bulbs.push(p[0], p[1] + .35, p[2]); } g.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(bulbs, 3)), new T.PointsMaterial({ map: glowTex(), color: new T.Color(3, 1.7, 1), size: .9, transparent: true, blending: T.AdditiveBlending, depthWrite: false })));
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const k = c.getContext('2d'); k.font = '400 84px Michroma,system-ui,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.shadowColor = '#ff7fc0'; k.shadowBlur = 24; k.fillStyle = '#ffd6ec'; k.fillText('BELMONT PARK', 512, 68, 990); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(18, 2.25), new T.MeshBasicMaterial({ map: t, transparent: true, color: new T.Color(1.7, .75, 1.25), side: T.DoubleSide, depthWrite: false })); m.position.set(xr(bz) - 11, 6.4, bz + 34); m.rotation.y = .5; g.add(m); g.add(...[-7, 7].map(q => { const p = new T.Mesh(new T.CylinderGeometry(.12, .16, 7, 8), new T.MeshStandardMaterial({ color: 0xe9e2ea })); p.position.set(xr(bz) - 11 + Math.cos(.5) * q, 3.3, bz + 34 - Math.sin(.5) * q); return p; })); }
  // causeway piers
  const piers = []; for (let s = PARTS.boulevard + 14; s < L.spiralAt - 4; s += 16) { const p = at(L, s); for (const d of [-3, 3]) piers.push(new T.CylinderGeometry(.55, .7, p.y + 14, 10).translate(p.x - p.tz * d, p.y - (p.y + 14) / 2 - .5, p.z + p.tx * d)); } add(piers, new T.MeshStandardMaterial({ color: 0xa89aa2, roughness: .9 }));
  { const i0 = Math.floor(PARTS.boulevard / STEP) - 4, i1 = Math.floor(L.spiralAt / STEP) + 14, prof = [[-1, 0], [-1.02, -1.1], [-.6, -1.5], [.6, -1.5], [1.02, -1.1], [1, 0]], o = new T.Mesh(strip(i1 - i0, 6, (i, j) => { const q = i0 + i, d = prof[j][0] * (L.half[q] + .1); return [L.x[q] - L.tz[q] * d, L.y[q] - d * L.bank[q] + prof[j][1] + .015, L.z[q] + L.tx[q] * d]; }, (i, j) => [i, j]), new T.MeshStandardMaterial({ color: 0xb3a5ab, roughness: .85, side: T.DoubleSide })); o.castShadow = true; g.add(o); }
  return { group: g };
}
function makePalms(g, spots, mobile) {
  const frond = () => { const n = 9, P = [], I = [], len = 3.3; for (let i = 0; i <= n; i++) { const t = i / n, x = t * len, y = .75 * Math.sin(t * 2.0) - t * t * 2.1, w = .5 * Math.sin(Math.PI * Math.min(1, t * .92 + .08)) ** .7; P.push(x, y - w * .45, w, x, y, 0, x, y - w * .45, -w); if (i < n) { const o = i * 3; I.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); return b; };
  const crown = []; for (let i = 0; i < 17; i++) { const f = frond(), a = i / 17 * TAU * 1.62, tilt = i < 6 ? .55 : i < 12 ? .1 : -.42; f.rotateZ(tilt + (hash(i, 2, 3) - .5) * .2).scale(1, 1, 1).rotateY(a); crown.push(f); } const cg = mergeGeometries(crown), tg = new T.CylinderGeometry(.13, .22, 1, 8, 8); tg.translate(0, .5, 0);
  const trunks = new T.InstancedMesh(tg, new T.MeshStandardMaterial({ color: 0x8a6f63, roughness: 1 }), spots.length), tops = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: .75, side: T.DoubleSide }), spots.length), c = new T.Color();
  spots.forEach(([x, y, z, h], i) => { const lean = rr(-.07, .07), l2 = rr(-.07, .07), q = new T.Quaternion().setFromEuler(new T.Euler(lean, R() * 6, l2)); trunks.setMatrixAt(i, new T.Matrix4().compose(new T.Vector3(x, y, z), q, new T.Vector3(1, h, 1))); const tip = new T.Vector3(0, h, 0).applyQuaternion(q).add(new T.Vector3(x, y, z)), s = rr(.85, 1.15); tops.setMatrixAt(i, new T.Matrix4().compose(tip, q, new T.Vector3(s, s, s))); tops.setColorAt(i, c.set('#5d7a45').multiplyScalar(rr(.75, 1.2))); }); for (const o of [trunks, tops]) { o.castShadow = true; o.frustumCulled = false; g.add(o); }
}
