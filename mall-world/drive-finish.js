// drive-finish.js — the last two layers of a night drive: light you can see in the air, and a film grade.
// Shared by the Night Run (reaper-chase.html) and the Coast Road (coast-drive.html).
// The shafts are single open cones with a soft edge and drifting noise, not ray marching: one draw call and one layer of pixels each.
import * as T from 'three';

const VERT = `
  #include <common>
  attribute float along;varying float vA;varying vec3 vN,vV,vL;
  void main(){vec3 transformed=position;
    #include <project_vertex>
    vA=along;vL=position;vN=normalMatrix*normal;vV=-mvPosition.xyz;}`;
const FRAG = `
  uniform vec3 uColor;uniform vec2 uNear;uniform float uOp,uTime,uEdge,uFall,uHaze;varying float vA;varying vec3 vN,vV,vL;
  float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);
    return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+1.),f.x),f.y),f.z);}
  void main(){float d=length(vV),e=abs(dot(normalize(vN),vV/d));
    float a=smoothstep(0.,uEdge,e)*smoothstep(0.,.05,vA)*pow(clamp(1.-vA,0.,1.),uFall)*smoothstep(uNear.x,uNear.y,d)*exp(-d*uHaze);
    #ifdef CHEAP
      a*=1.+.3*sin(vL.x*1.7+vL.z*.6+uTime*.9)*sin(vL.y*1.3-vL.z*.4+uTime*.6);
    #else
      a*=.55+.9*n3(vL*vec3(.9,.7,.5)+vec3(uTime*.25,uTime*-.5,uTime*.9));
    #endif
    gl_FragColor=vec4(uColor*a*uOp,1.);
    #ifdef TONE_MAPPING
      gl_FragColor.rgb*=.22;   // drawn straight to the screen, added light counts for much more
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
export function shaftMaterial({ color, opacity = 1, edge = .7, fall = 1.5, haze = .012, time, cheap = false, near = [1.2, 6.5] }) {   // near: metres from the camera over which a beam fades in, so one overhead isn't a wedge across the sky
  return new T.ShaderMaterial({ defines: cheap ? { CHEAP: '' } : {}, uniforms: { uNear: { value: new T.Vector2(...near) }, uColor: { value: color }, uOp: { value: opacity }, uEdge: { value: edge }, uFall: { value: fall }, uHaze: { value: haze }, uTime: time ?? { value: 0 } },
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
}
// One or more cones in one mesh. from: [x, y, z] of each lamp; dir 'down' or 'ahead' (towards -z).
export function shaftGeometry(from, { r0, r1, length, dir, around = 18, rows = 1, squash = 1 }) {
  const pos = [], nor = [], along = [], idx = [];
  for (const [ox, oy, oz] of from) {
    const base = pos.length / 3, slope = (r1 - r0) / length;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, t = j / rows, r = r0 + (r1 - r0) * t, c = Math.cos(a), s = Math.sin(a);
      if (dir === 'down') { pos.push(ox + c * r, oy - t * length, oz + s * r); nor.push(c, slope, s); }
      else { pos.push(ox + c * r, oy + s * r * squash, oz - t * length); nor.push(c, s / squash, slope); }
      along.push(t);
      if (j < rows && i < around) { const p = base + j * (around + 1) + i, q = p + around + 1; dir === 'down' ? idx.push(p, p + 1, q, p + 1, q + 1, q) : idx.push(p, q, p + 1, p + 1, q, q + 1); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('along', new T.Float32BufferAttribute(along, 1)); g.setIndex(idx); return g;
}

// The grade, for the end of a postprocessing EffectPass (after tone mapping). Shadows lift into a colour instead of black,
// the middle gets an S-curve, highlights warm, and the strongest colours are held back so neon keeps its hue.
export function makeGrade(P, { lift = [.05, .026, .085], warm = [1.04, 1, .95], contrast = .3, saturation = 1.08, amount = 1 } = {}) {
  return new P.Effect('DriveGrade', `
    uniform vec3 gLift,gWarm;uniform float gCon,gSat,gAmt;
    void mainImage(const in vec4 inputColor,const in vec2 uv,out vec4 outputColor){
      vec3 c=pow(clamp(inputColor.rgb,0.,1.),vec3(1./2.2));
      c=mix(c,c*c*(3.-2.*c),gCon);
      float l=dot(c,vec3(.2126,.7152,.0722)),hot=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
      c=mix(vec3(l),c,mix(gSat,1.,smoothstep(.35,.8,hot)));
      c=c*(1.-gLift)+gLift*(1.-smoothstep(0.,.6,l)*.55);
      c*=mix(vec3(1.),gWarm,smoothstep(.45,.95,l));
      outputColor=vec4(mix(inputColor.rgb,pow(clamp(c,0.,1.),vec3(2.2)),gAmt),inputColor.a);}`,
    { uniforms: new Map([['gLift', new T.Uniform(new T.Vector3(...lift))], ['gWarm', new T.Uniform(new T.Vector3(...warm))], ['gCon', new T.Uniform(contrast)], ['gSat', new T.Uniform(saturation)], ['gAmt', new T.Uniform(amount)]]) });
}
