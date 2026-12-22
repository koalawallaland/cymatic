// dive-creatures.js: everything alive in the dive (dive.html). A whale shark built from her real proportions, a small
// white whale far below, and jellyfish by the thousand. All shapes are made in code; no downloads.
import * as T from 'three';

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// A soft curve through [x, y] pairs.
function curve(pts) {
  return x => {
    let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i++;
    const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] ?? p1, p3 = pts[i + 2] ?? p2;
    const t = Math.min(1, Math.max(0, (x - p1[0]) / (p2[0] - p1[0]))), d = p2[0] - p1[0];
    const m1 = (p2[1] - p0[1]) / Math.max(1e-6, p2[0] - p0[0]) * d, m2 = (p3[1] - p1[1]) / Math.max(1e-6, p3[0] - p1[0]) * d;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[1] + (t3 - t2) * m2;
  };
}

// ---- A builder for one merged animal: a lofted body plus lens-shaped fins ----
class Shape {
  pos = []; nor = []; skin = []; kind = []; idx = [];
  // A grid of points: f(i, j) gives {p, s:[along, around], k:[part, span]}.
  grid(nu, nv, f, flip = false) {
    const base = this.pos.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const o = f(i / nu, j / nv); this.pos.push(...o.p); this.skin.push(...o.s); this.kind.push(...o.k); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = base + i * (nv + 1) + j, b = a + 1, c = a + nv + 1, d = c + 1;
      flip ? this.idx.push(a, c, b, b, c, d) : this.idx.push(a, b, c, b, d, c);
    }
  }
  // lead(t) and trail(t) run from the root (t 0) to the tip (t 1); up is the direction of its thickness.
  fin({ lead, trail, up, thick, span = 16, chord = 14, flap = 0 }) {
    const u = new T.Vector3(...up).normalize();
    this.grid(span, chord * 2, (t, v) => {
      const a = lead(t), b = trail(t), round = v * Math.PI * 2, c = (1 - Math.cos(round)) / 2, side = Math.sin(round);
      const prof = side * (1 - .55 * c) * thick * (1 - t * .8) * .5;
      return { p: [lerp(a[0], b[0], c) + u.x * prof, lerp(a[1], b[1], c) + u.y * prof, lerp(a[2], b[2], c) + u.z * prof], s: [c, t], k: [1, flap * t] };
    });
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('aSkin', new T.Float32BufferAttribute(this.skin, 2));
    g.setAttribute('aKind', new T.Float32BufferAttribute(this.kind, 2));
    g.setIndex(this.idx); g.computeVertexNormals();
    return g;
  }
}

// ---- The whale shark. 10.4 m from mouth to tail fork, heading toward -z, back up. ----
export const SHARK = { len: 9.2, nose: -4.4 };
const zAt = s => SHARK.nose + s * SHARK.len;
const halfW = curve([[0, .66], [.02, .86], [.06, .99], [.14, 1.08], [.24, 1.12], [.36, 1.06], [.5, .86], [.65, .6], [.8, .36], [.92, .2], [1, .13]]);
const topH = curve([[0, .07], [.02, .2], [.06, .34], [.14, .55], [.24, .72], [.36, .78], [.5, .68], [.65, .5], [.8, .32], [.92, .21], [1, .17]]);
const lowH = curve([[0, .07], [.02, .19], [.06, .36], [.14, .58], [.24, .74], [.36, .76], [.5, .62], [.65, .44], [.8, .27], [.92, .17], [1, .14]]);
const midY = curve([[0, .06], [.1, .02], [.4, 0], [.8, .06], [1, .12]]);
// The three ridges down each side are what makes her read as a whale shark and not just a big fish.
const RIDGES = [.52, .98, 1.4];
function bodyPoint(s, a) {   // a: 0 along the spine, +-pi under the belly
  const w = halfW(s), h = Math.cos(a) > 0 ? topH(s) : lowH(s), e = .86;
  const sx = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), e), sy = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), .94);
  let r = 1; const on = smooth(.16, .3, s) * (1 - smooth(.86, .98, s));
  for (const g of RIDGES) r += .034 * on * Math.exp(-Math.pow((Math.abs(a) - g) / .055, 2));
  return [sx * w * r, midY(s) + sy * h * r, zAt(s)];
}
export function sharkGeometry() {
  const b = new Shape();
  b.grid(120, 72, (t, v) => { const s = t < .15 ? t * .5 : .075 + (t - .15) * (.925 / .85), a = (v - .5) * Math.PI * 2; return { p: bodyPoint(s, a), s: [s, a], k: [0, 0] }; }, true);
  // The mouth: a wide dark slot right at the front.
  b.grid(3, 72, (t, v) => { const p = bodyPoint(0, (v - .5) * Math.PI * 2); return { p: [p[0] * (1 - t * .96), midY(0) + (p[1] - midY(0)) * (1 - t * .9), p[2] + t * .5], s: [t, v], k: [2, 0] }; });
  const z = zAt;
  for (const m of [-1, 1]) {
    // Pectorals: long, swept, slightly drooping.
    const lead = curve([[0, z(.225)], [.35, z(.27)], [.7, z(.35)], [1, z(.46)]]), trail = curve([[0, z(.36)], [.3, z(.375)], [.7, z(.42)], [1, z(.475)]]);
    const x = t => m * (.82 + t * 2.15), y = t => -.3 - .42 * t + .1 * t * t;
    b.fin({ lead: t => [x(t), y(t), lead(t)], trail: t => [x(t), y(t) - .03, trail(t)], up: [m * .2, 1, 0], thick: .24, span: 22, flap: m });
    // Pelvic fins
    b.fin({ lead: t => [m * (.42 + t * .5), -.42 - t * .24, z(.6 + t * .05)], trail: t => [m * (.42 + t * .5), -.42 - t * .24, z(.675 + t * .015)], up: [m * .4, 1, 0], thick: .1, span: 8 });
  }
  // First and second dorsal, anal fin
  const dl = curve([[0, z(.475)], [.5, z(.535)], [1, z(.61)]]), dt = curve([[0, z(.605)], [.5, z(.6)], [1, z(.632)]]);
  b.fin({ lead: t => [0, .56 + t * 1.12, dl(t)], trail: t => [0, .5 + t * 1.14, dt(t)], up: [1, 0, 0], thick: .17, span: 14 });
  b.fin({ lead: t => [0, .4 + t * .44, z(.735 + t * .05)], trail: t => [0, .38 + t * .44, z(.79 + t * .012)], up: [1, 0, 0], thick: .1, span: 8 });
  b.fin({ lead: t => [0, -.24 - t * .4, z(.755 + t * .05)], trail: t => [0, -.24 - t * .4, z(.805 + t * .015)], up: [1, 0, 0], thick: .09, span: 8 });
  // Tail: upright, with the upper lobe longer than the lower.
  const ul = curve([[0, z(.955)], [.5, z(1.07)], [1, z(1.2)]]), ut = curve([[0, z(1.045)], [.35, z(1.09)], [1, z(1.215)]]);
  b.fin({ lead: t => [0, .1 + t * 2.0, ul(t)], trail: t => [0, .06 + t * 2.0, ut(t)], up: [1, 0, 0], thick: .17, span: 18 });
  const ll = curve([[0, z(.955)], [.5, z(1.03)], [1, z(1.11)]]), lt = curve([[0, z(1.045)], [.4, z(1.065)], [1, z(1.125)]]);
  b.fin({ lead: t => [0, .14 - t * 1.25, ll(t)], trail: t => [0, .16 - t * 1.25, lt(t)], up: [1, 0, 0], thick: .15, span: 14 });
  return b.build();
}
// Sideways swim. The same formula in the shader and here, so whoever sits on her moves with her.
export const SWIM = { k: .62, w: 1.75 };
export function swayAt(zl, t, gain = 1) { const s = (zl - SHARK.nose) / SHARK.len; return gain * (.035 + .5 * Math.pow(Math.max(0, s), 2.2)) * Math.sin(SWIM.k * zl - SWIM.w * t); }

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(234.34,435.345));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

export function sharkMaterial(shared) {
  return new T.ShaderMaterial({
    uniforms: { ...shared, uGlow: { value: 1 }, uLight: { value: 0 }, uGain: { value: 1 } },
    vertexShader: `
      attribute vec2 aSkin,aKind;uniform float uTime,uGain;varying vec2 vS,vK;varying vec3 vN,vP,vW;
      void main(){vS=aSkin;vK=aKind;vec3 p=position,n=normal;vP=p;
        float s=max(0.,(p.z-(${SHARK.nose.toFixed(1)}))/${SHARK.len.toFixed(1)});
        if(aKind.x>.5&&aKind.x<1.5){float f=abs(aKind.y);p.y+=f*f*.5*sin(uTime*.8-f*1.3);p.x-=aKind.y*f*.08*(1.+sin(uTime*.8));}
        float amp=uGain*(.035+.5*pow(s,2.2)),ph=${SWIM.k}*p.z-${SWIM.w}*uTime;
        float dx=amp*${SWIM.k}*cos(ph)+uGain*.5*2.2*pow(s,1.2)/${SHARK.len.toFixed(1)}*sin(ph);
        p.x+=amp*sin(ph);n=normalize(vec3(n.x,n.y,n.z-n.x*dx));
        vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `
      uniform float uTime,uGlow,uLight,uFogD;uniform vec3 uFog,uKey;varying vec2 vS,vK;varying vec3 vN,vP,vW;${NOISE}
      float spot(vec2 q,float r,float j){vec2 c=floor(q),f=fract(q)-.5;vec2 o=(vec2(h21(c),h21(c+7.))-.5)*j;float d=length(f-o);float a=fwidth(d)+.02;return smoothstep(r+a,r-a,d);}
      void main(){
        vec3 N=normalize(vN),V=normalize(cameraPosition-vW);if(!gl_FrontFacing)N=-N;
        float s=vS.x,ang=abs(vS.y);
        vec3 deep=vec3(.006,.03,.16),mid=vec3(.012,.1,.42),pale=vec3(.42,.78,1.),spotc=vec3(.62,.97,1.);
        vec3 col;float g=0.;
        if(vK.x<.5){
          // Pale spots in a grid, with bars between the columns: small and crowded on the head, wide on the back.
          float along=vP.z,arc=vS.y*mix(.55,.95,smoothstep(0.,.25,s))*(1.-.5*smoothstep(.45,1.,s));
          float head=smoothstep(.26,.17,s);
          float body=spot(vec2(along*2.05+.5,arc*3.6+.5),.2,.22);
          float bars=smoothstep(.09,.035,abs(fract(along*1.025)-.5)*.976)*(.55+.45*sin(arc*9.+floor(along*1.025)*2.))*smoothstep(.2,.32,s);
          float small=spot(vec2(along*4.6,arc*6.4),.2,.55);
          float belly=smoothstep(1.72,2.05,ang+vn(vec2(along*2.,arc*5.))*.12);
          g=mix(max(body,bars*.62),small*.95,head)*(1.-belly);
          g*=1.-.55*smoothstep(.75,1.,s);
          col=mix(deep,mid,.35+.65*smoothstep(1.9,.2,ang));
          col*=.75+.5*vn(vec2(along*3.,arc*8.));
          col=mix(col,vec3(.3,.55,.9),belly*.85);
          // Five gill slits
          float gl=0.;for(int i=0;i<5;i++){float gz=.205+float(i)*.0155;gl=max(gl,smoothstep(.0032,.0012,abs(s-gz+.004*(ang-1.4))));}
          gl*=smoothstep(.85,1.,ang)*smoothstep(1.95,1.75,ang);col*=1.-.9*gl;g*=1.-gl;
          // Eye, low on the corner of the head, with a pale ring
          float ed=length(vec2((s-.052)*9.2,(ang-1.62)*.85));col=mix(col,vec3(.5,.75,.95),smoothstep(.1,.085,ed));col=mix(col,vec3(.002,.004,.012),smoothstep(.07,.058,ed));g*=smoothstep(.09,.12,ed);
        } else if(vK.x<1.5){
          col=mix(mid,deep,.4);float t=vS.y;
          g=spot(vec2(vP.z*2.6,length(vP.xy)*3.1),.19,.4)*.9*(1.-.6*t);
          g=max(g,smoothstep(.09,.0,vS.x)*.55);
        } else {col=mix(vec3(.02,.09,.3),vec3(.0,.004,.02),vS.x*1.5);}
        // Light runs down her from nose to tail, like a slow pulse
        float wave=.72+.5*pow(.5+.5*sin(vP.z*.9-uTime*1.5),4.);
        float up=clamp(N.y*.5+.5,0.,1.),dif=pow(up,1.4);
        float caus=pow(clamp(1.-abs(vn(vW.xz*1.7+uTime*.35)-vn(vW.xz*1.9-uTime*.3+9.))*3.2,0.,1.),4.)*smoothstep(.1,.9,N.y);
        float rim=pow(1.-clamp(dot(N,V),0.,1.),2.6);
        vec3 lit=col*(.35+1.5*dif)*mix(vec3(1.),uKey*1.6,.45)+uKey*caus*.22+uKey*rim*(.35+.45*up);
        lit+=spotc*g*wave*uGlow*1.05;
        // As light on the floor: flat, bright, no shading
        vec3 flatc=mix(vec3(.02,.16,.85),vec3(.5,.95,1.),max(g,rim*.0))*1.25;
        lit=mix(lit,flatc,uLight);
        float f=1.-exp(-pow(length(vW-cameraPosition)*uFogD,1.6));lit=mix(lit,uFog,f);
        gl_FragColor=vec4(lit,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: T.DoubleSide,
  });
}

// ---- The small white whale, far below ----
export function whaleGeometry() {
  const b = new Shape(), L = 9, z0 = -4.5;
  const w = curve([[0, .12], [.06, .5], [.2, .95], [.36, 1.1], [.55, .85], [.75, .42], [.92, .16], [1, .1]]), h = curve([[0, .12], [.06, .45], [.2, .85], [.36, 1.0], [.55, .8], [.75, .42], [.92, .2], [1, .12]]);
  b.grid(48, 28, (s, v) => { const a = (v - .5) * Math.PI * 2; return { p: [Math.sin(a) * w(s), Math.cos(a) * h(s), z0 + s * L], s: [s, a], k: [0, 0] }; }, true);
  for (const m of [-1, 1]) {
    b.fin({ lead: t => [m * (.7 + t * 2.1), -.35 - t * .5, z0 + L * (.27 + t * .13)], trail: t => [m * (.7 + t * 2.1), -.35 - t * .5, z0 + L * (.36 + t * .06)], up: [0, 1, 0], thick: .2, flap: m });
    b.fin({ lead: t => [m * t * 1.7, 0, z0 + L * (.96 + t * .1)], trail: t => [m * t * 1.7, 0, z0 + L * (1.05 + t * .035)], up: [0, 1, 0], thick: .16 });
  }
  b.fin({ lead: t => [0, .55 + t * .4, z0 + L * (.62 + t * .05)], trail: t => [0, .55 + t * .4, z0 + L * (.69 + t * .01)], up: [1, 0, 0], thick: .1, span: 6 });
  return b.build();
}
export function whaleMaterial(shared) {
  return new T.ShaderMaterial({
    uniforms: { ...shared, uAmt: { value: 1 } }, transparent: true,
    vertexShader: `attribute vec2 aSkin,aKind;uniform float uTime;varying vec3 vN,vW;varying vec2 vS,vK;
      void main(){vS=aSkin;vK=aKind;vec3 p=position;float s=(p.z+4.5)/9.;p.y+=(.05+.55*s*s)*sin(.6*p.z-uTime*1.2);p.y+=abs(aKind.y)*.4*sin(uTime*.9);
      vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 uFog;uniform float uFogD,uAmt,uTime;varying vec3 vN,vW;varying vec2 vS,vK;${NOISE}
      void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float up=N.y*.5+.5;vec3 V=normalize(cameraPosition-vW);float rim=pow(1.-clamp(dot(N,V),0.,1.),2.);
      vec3 c=mix(vec3(.05,.1,.5),vec3(.5,.64,.95),pow(up,1.2))+vec3(.3,.5,1.)*rim*.3;
      float gl=vn(vS*vec2(60.,18.));float groove=smoothstep(.35,.5,abs(fract(vS.y*7.)-.5))*step(vK.x,.5)*smoothstep(.1,-.3,N.y)*smoothstep(.55,.4,vS.x);c*=1.-.45*groove;c+=vec3(.7,.9,1.)*smoothstep(.84,.95,gl)*.55;c*=1.-.25*vK.x;
      float f=1.-exp(-pow(length(vW-cameraPosition)*uFogD*.8,1.6));gl_FragColor=vec4(mix(c,uFog,f*.8),uAmt);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, side: T.DoubleSide,
  });
}

// ---- Jellyfish. One mesh drawn many times; they stream past in the shader, so the count costs no script time. ----
function jellyGeometry(rich) {
  const pos = [], uv = [], part = [], idx = [], seg = rich ? 18 : 12, rows = rich ? 8 : 5;
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= seg; j++) { const t = i / rows, a = j / seg * Math.PI * 2, r = Math.sin(Math.min(1, t * 1.06) * Math.PI * .56), y = Math.cos(t * Math.PI * .56) * .78; pos.push(Math.cos(a) * r * .62, y, Math.sin(a) * r * .62); uv.push(j / seg, t); part.push(0); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, c = a + seg + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  const strands = rich ? 9 : 5, steps = rich ? 9 : 5;
  for (let k = 0; k < strands; k++) {
    const a = k / strands * Math.PI * 2 + .3, inner = k % 3 === 0, r = inner ? .14 : .5, len = inner ? 1.5 : 1.9 + (k % 2) * .7, wd = inner ? .13 : .035, base = pos.length / 3;
    for (let i = 0; i <= steps; i++) for (const m of [-1, 1]) { const t = i / steps, w = wd * (1 - t * .8); pos.push(Math.cos(a) * r - Math.sin(a) * w * m, .05 - t * len, Math.sin(a) * r + Math.cos(a) * w * m); uv.push(k / strands, t); part.push(1); }
    for (let i = 0; i < steps; i++) { const o = base + i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('aPart', new T.Float32BufferAttribute(part, 1)); g.setIndex(idx);
  return g;
}
export function makeJellies(shared, { count, range, rmin, rmax, rich = false, rnd = Math.random, size = [.5, 1.25] }) {
  const g = jellyGeometry(rich), at = new Float32Array(count * 3), look = new Float32Array(count * 4), hit = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, r = rmin + (rmax - rmin) * Math.pow(rnd(), .7);
    at.set([Math.cos(a) * r, Math.sin(a) * r * .8, i / count * range], i * 3);
    look.set([size[0] + rnd() * rnd() * (size[1] - size[0]) * 1.6, rnd() * 6.28, rnd(), rnd() * .7 - .35], i * 4);
  }
  const iAt = new T.InstancedBufferAttribute(at, 3), iHit = new T.InstancedBufferAttribute(hit, 1);
  g.setAttribute('iAt', iAt); g.setAttribute('iLook', new T.InstancedBufferAttribute(look, 4)); g.setAttribute('iHit', iHit); g.instanceCount = count;
  const m = new T.ShaderMaterial({
    uniforms: { ...shared, uAmt: { value: 0 }, uRange: { value: range }, uWarm: { value: 0 } },
    vertexShader: `attribute float aPart,iHit;attribute vec3 iAt;attribute vec4 iLook;uniform float uTime,uDist,uRange;varying vec2 vU;varying float vPart,vFade,vTone,vHit;varying vec3 vN,vV;
      void main(){vU=uv;vPart=aPart;vTone=iLook.z;vHit=iHit;vec3 p=position;float beat=uTime*(1.5+iLook.z)+iLook.y,pu=sin(beat);
        if(aPart<.5){float k=uv.y;p.xz*=1.+.16*pu*k;p.y*=1.-.12*pu;}
        else{float k=uv.y;p.xz*=1.+.12*pu*(1.-k);p.x+=sin(beat*.8-k*4.)*.22*k;p.z+=cos(beat*.7-k*3.6)*.2*k;p.y*=1.+.08*sin(beat-1.);}
        vec3 n=aPart<.5?normalize(vec3(position.x,position.y*.7,position.z)):vec3(0.,0.,1.);
        float c=cos(iLook.w),s=sin(iLook.w);p.xy=mat2(c,s,-s,c)*p.xy;p*=iLook.x*(1.+.35*iHit);
        vec3 a=iAt;a.z=mod(a.z+uDist,uRange)-uRange+16.;a.y+=sin(beat*.5)*.35;a.x+=sin(uTime*.3+iLook.y)*.3;
        vec4 w=vec4(a+p,1.);vN=n;vV=cameraPosition-w.xyz;float d=length(vV);
        vFade=smoothstep(uRange-16.,(uRange-16.)*.72,-a.z)*smoothstep(1.6,5.,d);
        gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform float uAmt,uWarm;varying vec2 vU;varying float vPart,vFade,vTone,vHit;varying vec3 vN,vV;
      void main(){vec3 V=normalize(vV);float a;vec3 c=mix(vec3(.1,.34,1.),vec3(.36,.86,1.),vTone);
        c=mix(c,vec3(1.,.36,.82),step(.94-uWarm*.4,vTone)*(.55+.45*uWarm));
        if(vPart<.5){float f=pow(1.-abs(dot(normalize(vN),V)),1.7);float rib=.5+.5*cos(vU.x*50.265);
          a=.1+.62*f+.16*rib*vU.y+.4*smoothstep(.86,1.,vU.y);c=mix(c,vec3(.88,1.,1.),smoothstep(.45,1.,f)*.65+smoothstep(.35,.0,vU.y)*.3);}
        else a=.34*(1.-vU.y)*(1.-vU.y)+.03;
        c=mix(c,vec3(1.,.55,.3),vHit*.75);a*=1.+vHit*.25;
        gl_FragColor=vec4(c*a*vFade*uAmt,1.);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
  });
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false;
  return { mesh, material: m, at, look, hit, iHit, range, count,
    // Where jelly i is right now (without its small bob), in world space.
    z: (i, dist) => ((at[i * 3 + 2] + dist) % range + range) % range - range + 16 };
}
// The far crowd: each one a small drawn jelly on a point.
export function makeCrowd(shared, { count, range, rmin, rmax, rnd = Math.random }) {
  const at = new Float32Array(count * 3), s = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { const a = rnd() * Math.PI * 2, r = rmin + (rmax - rmin) * Math.sqrt(rnd()); at.set([Math.cos(a) * r, Math.sin(a) * r * .8, rnd() * range], i * 3); s.set([.6 + rnd() * 1.1, rnd()], i * 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 2));
  const m = new T.ShaderMaterial({
    uniforms: { ...shared, uAmt: { value: 0 }, uRange: { value: range }, uPx: { value: 800 } },
    vertexShader: `attribute vec2 aS;uniform float uDist,uRange,uPx,uTime;varying float vF,vT;void main(){vec3 a=position;a.z=mod(a.z+uDist,uRange)-uRange+10.;a.y+=sin(uTime*.7+aS.y*40.)*.3;vec4 v=viewMatrix*vec4(a,1.);vT=aS.y;
      float d=-v.z;vF=smoothstep(uRange-10.,(uRange-10.)*.6,-a.z)*smoothstep(4.,14.,d);gl_Position=projectionMatrix*v;gl_PointSize=min(90.,uPx*aS.x*1.5/max(1.,d));}`,
    fragmentShader: `uniform float uAmt,uTime;varying float vF,vT;void main(){vec2 p=gl_PointCoord*2.-1.;p.y=-p.y;p*=1.05;float b=0.;
      vec2 q=p-vec2(0.,.42);float cap=length(q*vec2(1.25,1.55));b=smoothstep(.62,.5,cap)*smoothstep(-.1,.02,q.y+.08)*(.35+.65*smoothstep(.2,.6,cap));
      float th=0.;for(int i=0;i<4;i++){float x=(float(i)-1.5)*.24;th+=smoothstep(.07,.0,abs(p.x-x-sin(p.y*5.+uTime*2.+vT*9.+float(i))*.07))*smoothstep(-1.,.35,p.y)*step(p.y,.38);}
      vec3 c=mix(vec3(.16,.42,1.),vec3(.45,.9,1.),vT);c=mix(c,vec3(1.,.45,.85),step(.96,vT));gl_FragColor=vec4(c*(b+th*.3)*vF*uAmt*.85,1.);
      #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const mesh = new T.Points(g, m); mesh.frustumCulled = false;
  return { mesh, material: m };
}
