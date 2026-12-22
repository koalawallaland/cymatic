// dive-places.js: the places the dive passes through. The nested arches and the LED room follow the shapes of
// Wonderia Yokohama's walk-in tunnel ("Dive to Blue"), which KT asked to have rebuilt; none of its artwork is copied.
// Below the ocean is ours: a mall atrium with no bottom floor.
import * as T from 'three';

// Colour stops for the arches, near to far: cobalt, sky, mint, cream, blush, magenta, and round again.
const PAL = `vec3 pal(float t){t=fract(t)*6.;vec3 c[6];c[0]=vec3(.03,.06,.86);c[1]=vec3(.1,.46,.98);c[2]=vec3(.36,.9,.8);c[3]=vec3(.96,.92,.66);c[4]=vec3(1.,.52,.66);c[5]=vec3(.72,.16,.94);
  int i=int(t);float f=smoothstep(0.,1.,fract(t));vec3 a=c[0],b=c[1];if(i==1){a=c[1];b=c[2];}else if(i==2){a=c[2];b=c[3];}else if(i==3){a=c[3];b=c[4];}else if(i==4){a=c[4];b=c[5];}else if(i==5){a=c[5];b=c[0];}return pow(mix(a,b,f),vec3(1.7));}`;

// ---- The arches. Cells of 5 m, each a small room with an arch in its far wall. Local z runs from 0 to -n*5. ----
export function makeArches(shared, { cells = 6, cell = 5, w = 7, h = 6 } = {}) {
  const group = new T.Group(), R = 2.55, spring = 1.75;   // arch: straight sides up to `spring`, then a half circle
  const mat = new T.ShaderMaterial({
    uniforms: { ...shared, uCell: { value: cell }, uShift: { value: 0 }, uDim: { value: 1 } }, side: T.DoubleSide,
    vertexShader: `varying vec3 vL,vN;void main(){vL=(modelMatrix*vec4(position,1.)).xyz;vL.z=position.z;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uCell,uShift,uDim;varying vec3 vL,vN;${PAL}
      float arch(vec2 p){p.y-=${spring.toFixed(2)};return p.y>0.?length(p)-${R.toFixed(2)}:abs(p.x)-${R.toFixed(2)};}
      void main(){float id=floor(-(vL.z-.02)/uCell),f=fract(-(vL.z-.02)/uCell);vec3 c=pal(id*.155+uShift),nx=pal((id+1.)*.155+uShift);
        float d=arch(vL.xy);vec3 col;
        if(abs(vN.z)>.5){float edge=exp(-max(d,0.)*2.1);col=c*(.52+.75*edge)+nx*edge*.35;col+=vec3(1.)*smoothstep(.09,.02,abs(d-.07))*.28;}
        else if(vN.y>.5){float pool=exp(-pow(abs(vL.x)*.34,2.));float lip=smoothstep(.55,1.,f);col=c*(.62+.6*pool)+nx*lip*pool*.55;col+=vec3(.9,1.,1.)*exp(-pow((f-.82)*13.,2.))*pool*.4;}
        else if(vN.y<-.5)col=c*(.34+.3*f)+nx*pow(f,5.)*.3;
        else{float up=clamp(vL.y/${h.toFixed(1)},0.,1.);col=c*(.72-.34*up)*(.62+.5*f)+nx*pow(f,6.)*.3;}
        gl_FragColor=vec4(col*uDim,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const parts = [];
  const add = (g, x, y, z, rx = 0, ry = 0) => { g = g.index ? g.toNonIndexed() : g; g.rotateX(rx); g.rotateY(ry); g.translate(x, y, z); parts.push(g); };
  for (let i = 0; i < cells; i++) {
    const z0 = -i * cell, zc = z0 - cell / 2;
    add(new T.PlaneGeometry(w, cell), 0, 0, zc, -Math.PI / 2); add(new T.PlaneGeometry(w, cell), 0, h, zc, Math.PI / 2);
    add(new T.PlaneGeometry(cell, h), -w / 2, h / 2, zc, 0, Math.PI / 2); add(new T.PlaneGeometry(cell, h), w / 2, h / 2, zc, 0, -Math.PI / 2);
    const s = new T.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]].map(p => new T.Vector2(...p))), hole = new T.Path();
    hole.moveTo(-R, .001); hole.lineTo(R, .001); hole.lineTo(R, spring); hole.absarc(0, spring, R, 0, Math.PI, false); hole.lineTo(-R, .001); s.holes.push(hole);
    add(new T.ExtrudeGeometry(s, { depth: .42, bevelEnabled: false, curveSegments: 40 }), 0, 0, z0 - cell);
  }
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; g.dispose(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
  group.add(new T.Mesh(g, mat));
  // The string of lights inside each arch
  const lp = [], lh = [];
  for (let i = 0; i < cells; i++) for (let k = 0; k <= 74; k++) { const a = Math.PI * (.08 + .84 * k / 74); lp.push(Math.cos(a) * (R - .1), spring + Math.sin(a) * (R - .1), -(i + 1) * cell + .5); lh.push(k / 74 + i * .3); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('aH', new T.Float32BufferAttribute(lh, 1));
  const lm = new T.ShaderMaterial({ uniforms: { ...shared, uDim: mat.uniforms.uDim }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute float aH;uniform float uTime,uPx;varying vec3 vC;void main(){vC=.5+.5*cos(6.28*(aH*2.+uTime*.12+vec3(0.,.33,.67)));vC=mix(vC,vec3(1.),.45)*(.6+.4*sin(aH*40.-uTime*5.));vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(uPx*.075/-v.z,1.5,26.);}`,
    fragmentShader: `uniform float uDim;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*(smoothstep(.5,.0,d)*.6+smoothstep(.2,.1,d))*uDim,1.);
      #include <colorspace_fragment>
      }` });
  const lights = new T.Points(lg, lm); lights.frustumCulled = false; group.add(lights);
  return { group, material: mat, length: cells * cell };
}

// ---- The LED room: a box of screens. It plays the sea, then comes apart one pixel at a time. ----
export function makeRoom(shared, { w = 16, h = 9, d = 24 } = {}) {
  const m = new T.ShaderMaterial({
    uniforms: { ...shared, uGone: { value: 0 }, uOn: { value: 0 }, uHalf: { value: new T.Vector3(w / 2, h / 2, d / 2) } }, side: T.BackSide, transparent: true,
    vertexShader: `varying vec3 vL,vN;void main(){vL=position;vN=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uGone,uOn;uniform vec3 uHalf;varying vec3 vL,vN;
      float h(vec2 p){p=fract(p*vec2(234.34,435.345));p+=dot(p,p+34.23);return fract(p.x*p.y);}
      void main(){vec3 a=abs(vN);vec2 u=a.x>.5?vL.zy:a.y>.5?vL.xz:vL.xy;
        // The way in: an arch cut in the near wall
        if(vL.z>uHalf.z-.05){vec2 p=vec2(vL.x,vL.y+uHalf.y-1.75);float ar=p.y>0.?length(p)-2.55:abs(p.x)-2.55;if(ar<0.)discard;}
        vec2 px=floor(u*9.);float r=h(px+floor(vN.xy*7.)),low=1.-(vL.y+uHalf.y)/(2.*uHalf.y);
        float order=r*.45+(1.-low)*.2+.35*length(vL.xz)/20.;if(order<uGone*1.05)discard;
        vec2 g=fract(u*9.)-.5;float dot_=mix(1.,smoothstep(.5,.28,length(g)),.35);
        float far=length(vL.xz)/14.;vec3 c=mix(vec3(.03,.1,.95),vec3(.004,.012,.3),clamp(far*.65+max(vL.y,0.)*.09,0.,1.));
        c+=vec3(.1,.35,1.)*pow(max(0.,sin(u.x*.7+uTime*.5)*sin(u.y*.6-uTime*.42)),3.)*.35;
        vec2 st=floor(u*4.5+vec2(0.,-uTime*.6));float sp=step(.985,h(st));vec2 sf=fract(u*4.5+vec2(0.,-uTime*.6))-.5;c+=vec3(.7,.92,1.)*sp*smoothstep(.22,.05,length(sf));
        // Where the screens meet: a hot magenta seam
        vec3 e=uHalf-abs(vL);float seam=a.y>.5?min(e.x,e.z):a.x>.5?e.y:e.y;float bottom=(a.y>.5?step(vL.y,0.):step(vL.y,0.));
        c+=(vec3(1.,.12,.86)*exp(-seam*2.2)+vec3(1.,.8,1.)*exp(-seam*14.))*bottom*1.1;
        float edge=smoothstep(.07,.0,order-uGone*1.05)*step(.001,uGone);c+=vec3(.6,.95,1.)*edge*1.6;
        gl_FragColor=vec4(c*dot_*uOn,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m); mesh.position.y = h / 2;
  return { mesh, material: m };
}

// ---- Things that stream past in points: drifting snow in the water, and the glitter past the magenta rim ----
export function makeStream(shared, { count, range, rmin, rmax, rnd = Math.random, warm = 0, size = .06 }) {
  const p = new Float32Array(count * 3), s = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { const a = rnd() * 6.2832, r = rmin + (rmax - rmin) * Math.sqrt(rnd()); p.set([Math.cos(a) * r, Math.sin(a) * r, rnd() * range], i * 3); s.set([rnd(), rnd()], i * 2); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aS', new T.BufferAttribute(s, 2));
  const m = new T.ShaderMaterial({ uniforms: { ...shared, uAmt: { value: 0 }, uRange: { value: range }, uWarm: { value: warm }, uSize: { value: size } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec2 aS;uniform float uDist,uRange,uPx,uTime,uWarm,uSize;varying float vF;varying vec3 vC;void main(){vec3 a=position;a.z=mod(a.z+uDist*1.05,uRange)-uRange+8.;a.xy+=vec2(sin(uTime*.4+aS.x*30.),cos(uTime*.33+aS.y*30.))*.25;
      vec4 v=viewMatrix*vec4(a,1.);vF=smoothstep(uRange-8.,(uRange-8.)*.55,-a.z)*smoothstep(.8,3.,-v.z)*(.5+.5*sin(uTime*(2.+aS.x*5.)+aS.y*60.));
      vC=mix(vec3(.6,.86,1.),mix(vec3(1.,.5,.9),vec3(1.,.86,.62),step(.55,aS.y)),uWarm*step(.35,aS.x));gl_Position=projectionMatrix*v;gl_PointSize=clamp(uPx*uSize*(.5+aS.x*1.3)/max(.6,-v.z),1.,22.);}`,
    fragmentShader: `uniform float uAmt;varying float vF;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,.05,d)*vF*uAmt,1.);
      #include <colorspace_fragment>
      }` });
  const mesh = new T.Points(g, m); mesh.frustumCulled = false; return { mesh, material: m };
}

// ---- The magenta rim: an eight-sided seam of light to fly through ----
export function makeRim(shared, radius = 9) {
  const m = new T.ShaderMaterial({ uniforms: { ...shared, uAmt: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uAmt,uTime;varying vec2 vP;void main(){float a=atan(vP.y,vP.x),k=.7853982;float oct=cos(mod(a+k*.5,k)-k*.5)*length(vP)-${radius.toFixed(1)};
      float spark=.75+.25*sin(a*90.+uTime*9.)*sin(a*37.-uTime*5.);vec3 c=vec3(1.,.1,.82)*exp(-abs(oct)*1.15)*.85+vec3(1.,.82,1.)*exp(-abs(oct)*9.)*1.5*spark;c+=vec3(.5,.1,1.)*exp(-max(oct,0.)*.4)*step(0.,oct)*.22;c*=smoothstep(${(radius * 1.9).toFixed(1)},${(radius * 1.4).toFixed(1)},length(vP));gl_FragColor=vec4(c*uAmt,1.);
      #include <colorspace_fragment>
      }` });
  return { mesh: new T.Mesh(new T.PlaneGeometry(radius * 4, radius * 4), m), material: m };
}

// ---- The mall with no bottom floor. Looking down the well of an atrium: "down" is -z. ----
export const MALL = { floors: 13, gap: 8.5, inner: 11.5, outer: 17.5 };
const SIGNS = ['唱片 RECORDS', '鐘錶 CLOCKS', '香水 PERFUME', '玩具 TOYS', '寫真 PHOTO', '電玩 ARCADE', '麵包 BAKERY', '旅行 TRAVEL', '水族館 AQUARIUM', '鞋 SHOES', '花 FLOWERS', '眼鏡 OPTICAL'];
function signTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  SIGNS.forEach((t, i) => { const cx = 256 + (i % 2) * 512, cy = 85 + Math.floor(i / 2) * 170, [zh, en] = t.split(' ');
    x.strokeStyle = '#fff'; x.lineWidth = 5; x.strokeRect(cx - 236, cy - 68, 472, 136);
    x.fillStyle = '#fff'; x.font = '700 74px "Noto Serif TC",serif'; x.fillText(zh, zh.length > 2 ? cx - 118 : cx - 138, cy + 3); x.font = '400 34px Michroma,system-ui,sans-serif'; x.fillText(en, cx + 102, cy + 4, 236); });
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}
export function makeMall(shared) {
  const P = [], K = [], U = [], idx = [];
  // Quads tagged with what they are: 0 walkway, 1 slab edge, 2 shopfront, 3 glass rail, 4 handrail light, 5 sign, 6 escalator, 7 planter
  const quad = (a, b, c, d, k, extra = 0, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) => { const o = P.length / 3; for (const v of [a, b, c, d]) P.push(...v); for (const v of uv) { U.push(...v); K.push(k, extra); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const N = 8, { inner, outer, gap } = MALL, corner = (r, i) => { const a = (i + .5) * Math.PI / 4, q = r / Math.cos(Math.PI / 8); return [Math.cos(a) * q, Math.sin(a) * q]; };
  for (let i = 0; i < N; i++) {
    const [a, b] = [corner(inner, i), corner(inner, i + 1)], [c, d] = [corner(outer, i), corner(outer, i + 1)];
    quad([...a, 0], [...c, 0], [...d, 0], [...b, 0], 0, i); quad([...a, -.7], [...c, -.7], [...d, -.7], [...b, -.7], 8, i);
    quad([...a, -.7], [...b, -.7], [...b, 0], [...a, 0], 1, i);
    quad([...c, 0], [...d, 0], [...d, gap - .7], [...c, gap - .7], 2, i);
    quad([...a, 0], [...b, 0], [...b, 1.15], [...a, 1.15], 3, i); quad([...a, 1.12], [...b, 1.12], [...b, 1.26], [...a, 1.26], 4, i);
    // A sign leaning out over the rail, tilted so you can read it on the way past
    const t0 = .18, t1 = .82, mix2 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], sc = (p, k) => [p[0] * k, p[1] * k];
    const p = sc(mix2(a, b, t0), 1.2), q = sc(mix2(a, b, t1), 1.2), p2 = sc(mix2(a, b, t0), 1.36), q2 = sc(mix2(a, b, t1), 1.36);
    if (i % 2 === 0) quad([...q, 2.2], [...p, 2.2], [...p2, 3.7], [...q2, 3.7], 5, i / 2);
    else for (const t of [.25, .5, .75]) { const m = sc(mix2(a, b, t), 1.16), r = .5; quad([m[0] - r, m[1] - r, .5], [m[0] + r, m[1] - r, .5], [m[0] + r, m[1] + r, .5], [m[0] - r, m[1] + r, .5], 7, t * 4); }
  }
  // One escalator down to the next floor, crossing a corner of the well
  const [e0, e1] = [corner(inner * .98, 6), corner(inner * .98, 7)], wd = 1.1, dirx = e1[0] - e0[0], diry = e1[1] - e0[1], dl = Math.hypot(dirx, diry), nx = -diry / dl, ny = dirx / dl;
  for (const o of [-.7, -2.1]) { const f = (p, k, z) => [p[0] + nx * (o + k) * -1, p[1] + ny * (o + k) * -1, z]; quad(f(e0, 0, 0), f(e1, 0, -gap), f(e1, wd, -gap), f(e0, wd, 0), 6, o); for (const k of [0, wd]) { quad(f(e0, k, 0), f(e1, k, -gap), f(e1, k, -gap + .8), f(e0, k, .8), 3, 9); quad(f(e0, k, .76), f(e1, k, -gap + .76), f(e1, k, -gap + .86), f(e0, k, .86), 9, 9); } }
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 2)); g.setIndex(idx);
  g.setAttribute('iF', new T.InstancedBufferAttribute(Float32Array.from({ length: MALL.floors }, (_, i) => i), 1)); g.instanceCount = MALL.floors;
  const signs = signTexture(), total = MALL.floors * gap;
  const uniforms = { ...shared, uAmt: { value: 0 }, uFall: { value: 0 }, uSigns: { value: signs }, uTwist: { value: 0 } };
  const vert = `attribute vec2 aK;attribute float iF;uniform float uFall,uTime,uTwist;varying vec2 vU;varying vec2 vK;varying float vId;varying vec3 vW,vL;
      void main(){vU=uv;vK=aK;float z=mod(-iF*${gap}+uFall,${total.toFixed(2)});float turn=floor((-iF*${gap}+uFall)/${total.toFixed(2)});vId=iF-turn*${MALL.floors}.;z=z-${(total - 14).toFixed(2)};
      vec3 p=position;vL=p;float a=vId*.13*uTwist+(z+p.z)*.004*uTwist;float c=cos(a),s=sin(a);p.xy=mat2(c,s,-s,c)*p.xy;vW=vec3(p.xy,p.z+z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`;
  const frag = glass => `uniform float uTime,uAmt,uFogD;uniform vec3 uFog;uniform sampler2D uSigns;varying vec2 vU,vK;varying float vId;varying vec3 vW,vL;
      float h(vec2 p){p=fract(p*vec2(234.34,435.345));p+=dot(p,p+34.23);return fract(p.x*p.y);}
      vec3 hue(float t){return .5+.5*cos(6.2832*(t+vec3(.0,.33,.67)));}
      void main(){float k=floor(vK.x+.5),side=floor(vK.y+.5),id=floor(vId+.5);bool gl=k>2.5&&k<3.5;if(gl!=${glass})discard;
        float shop=floor(vU.x*1.999);float pick=h(vec2(id+3.,side+1.));vec3 acc=pick<.36?vec3(1.,.16,.62):pick<.7?vec3(.1,.72,1.):pick<.86?vec3(1.,.55,.2):vec3(.5,.25,1.);
        vec3 c=vec3(0.);float a=1.;
        if(k<.5){vec2 t=vL.xy*.62;vec2 f=abs(fract(t)-.5);float gr=smoothstep(.47,.5,max(f.x,f.y));float chk=mod(floor(t.x)+floor(t.y),2.);float r=length(vL.xy);
          c=mix(vec3(.008,.014,.085),vec3(.03,.035,.16),chk);c+=(acc*.5+vec3(.25,.16,.1))*.34*smoothstep(12.,18.4,r)*(.75+.25*chk);c+=vec3(.05,.12,.4)*smoothstep(13.4,11.6,r)*.5;c*=1.-.5*gr;}
        else if(k<1.5){float ln=smoothstep(.2,.06,abs(vU.y-.55));c=vec3(.01,.012,.07)+mix(vec3(.25,.55,1.),acc,.7)*ln*1.5;}
        else if(k<2.5){float sx=fract(vU.x*2.),hh=vU.y;float open=step(.34,h(vec2(shop+side*5.,id)));vec3 warm=mix(vec3(1.,.55,.24),acc,.35);
          float frame=smoothstep(.05,.06,sx)*smoothstep(.95,.94,sx)*step(.03,hh)*step(hh,.62);float mull=smoothstep(.015,.03,abs(fract(sx*3.+.5)-.5));
          vec2 g=vec2(sx*15.,hh*13.);float item=step(.42,h(floor(g)+id*3.+side*7.))*smoothstep(.48,.38,abs(fract(g.x)-.5))*smoothstep(.46,.3,abs(fract(g.y)-.42));float shelf=smoothstep(.1,.02,fract(g.y));
          vec3 win=warm*(.34+.5*(1.-hh))+mix(warm,vec3(1.,.9,.8),.5)*item*.55-vec3(.12)*shelf;win=max(win,0.)*(.35+.65*mull);vec3 shut=vec3(.02,.026,.12)*(.6+.5*smoothstep(.2,.8,abs(fract(hh*24.)-.5)*2.));
          c=mix(vec3(.01,.012,.07),mix(shut,win,open),frame);float band=step(.68,hh)*step(hh,.84)*step(.1,sx)*step(sx,.9);float flick=.85+.15*step(.1,fract(sin(floor(uTime*8.)+id*7.+shop)*43.));c+=acc*band*(.12+.8*open*flick);}
        else if(k<3.5){c=vec3(.05,.16,.5)*.22+vec3(.5,.8,1.)*pow(fract(vU.x*4.+vU.y*.3),18.)*.22;a=1.;}
        else if(k<4.5){c=mix(vec3(.35,.7,1.),acc,.55)*1.15;}
        else if(k<5.5){float n=mod(id*4.+side*3.,12.);vec2 cell=vec2(mod(n,2.),floor(n*.5));vec2 q=vec2((cell.x+vU.x)*.5,1.-(cell.y+1.-vU.y)*170./1024.);float t=texture2D(uSigns,q).r;float fl=.9+.1*sin(uTime*23.+id)*step(.8,h(vec2(id,3.)));c=vec3(.006,.006,.04)+mix(acc,vec3(1.),t*.25)*t*1.6*fl;}
        else if(k<6.5){float st=fract(vU.x*20.+uTime*.7);c=mix(vec3(.012,.014,.07),vec3(.09,.11,.3),smoothstep(.1,.25,st)*smoothstep(1.,.8,st));c+=vec3(.3,1.,.6)*smoothstep(.93,.98,st)*.45*smoothstep(.0,.1,vU.y)*smoothstep(1.,.9,vU.y);}
        else if(k<7.5){vec2 q=vU*2.-1.;float r=length(q),an=atan(q.y,q.x);if(r>.98)discard;float w1=.5+.5*cos(an*7.+id*2.),w2=.5+.5*cos(an*5.+1.+id);c=vec3(.16,.14,.34)*smoothstep(.98,.9,r);float l1=smoothstep(.05,-.05,r-(.5+.36*w1)),l2=smoothstep(.05,-.05,r-(.24+.3*w2));c=mix(c,vec3(.01,.16,.16)*(1.6-r),l1);c=mix(c,vec3(.04,.42,.3)*(1.5-r),l2);}
        else if(k<8.5)c=vec3(.008,.01,.06);
        else c=vec3(.3,.8,1.)*.55;
        float d=length(vW-cameraPosition),f=1.-exp(-pow(d*uFogD*.72,1.7));c=mix(c,uFog${glass ? '*0.' : ''},f);
        gl_FragColor=vec4(c*uAmt,uAmt);
        ${glass ? '' : '#include <tonemapping_fragment>'}
        #include <colorspace_fragment>
      }`;
  const solid = new T.Mesh(g, new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag(false), side: T.DoubleSide, transparent: true }));
  const glass = new T.Mesh(g, new T.ShaderMaterial({ uniforms, vertexShader: vert, fragmentShader: frag(true), side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  solid.frustumCulled = glass.frustumCulled = false; glass.renderOrder = 2;
  const group = new T.Group(); group.add(solid, glass); group.visible = false;
  return { group, uniforms, signs, redraw() { uniforms.uSigns.value = signTexture(); } };
}

// The water itself: a sphere of colour, bright where she is heading.
export function makeWater(shared) {
  const m = new T.ShaderMaterial({ uniforms: { ...shared, uCore: { value: new T.Color() }, uEdge: { value: new T.Color() }, uTop: { value: new T.Color() }, uTight: { value: 1.4 } }, side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: `uniform vec3 uCore,uEdge,uTop;uniform float uTight,uTime;varying vec3 vD;void main(){vec3 d=normalize(vD);float f=pow(max(0.,d.z*-.5+.5),uTight*3.);vec3 c=mix(uEdge,uCore,f);
      float a=atan(d.x,-d.z);float ray=pow(max(0.,sin(a*9.+uTime*.12)*sin(a*5.-uTime*.09+1.)),2.)*smoothstep(.0,.9,d.y);c+=uTop*(smoothstep(.0,1.,d.y)*.35+ray*.5);
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const mesh = new T.Mesh(new T.SphereGeometry(50, 32, 24), m); mesh.frustumCulled = false; mesh.renderOrder = -10;
  return { mesh, material: m };
}
