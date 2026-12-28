// Optional "pixel dream" look: render the mall at a low resolution, upscale with
// nearest-neighbour, then tint it with a gently quantized lavender ramp. Preserve colour and
// silhouettes; ordered dithering is a small texture, not a screen-wide checkerboard.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FRAG = `
uniform sampler2D tDiffuse;
uniform vec2 res;
uniform float amt;
uniform vec3 gLift,gWarm;uniform float gCon,gSat,gAmt;
varying vec2 vUv;
const float M[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
float bayer(vec2 p){ivec2 q=ivec2(mod(floor(p),4.));return (M[q.x+q.y*4]+.5)/16.;}
vec3 ramp(float l){
  vec3 a=vec3(.075,.06,.13),b=vec3(.22,.16,.33),c=vec3(.47,.35,.58),d=vec3(.78,.67,.86),e=vec3(.97,.90,.97);
  l=clamp(l,0.,1.)*4.;
  if(l<1.)return mix(a,b,l);
  if(l<2.)return mix(b,c,l-1.);
  if(l<3.)return mix(c,d,l-2.);
  return mix(d,e,l-3.);
}
// The film grade, the same sum as ../drive-finish.js, on the picture before it is turned into pixels.
vec3 film(vec3 s){
  vec3 c=clamp(s,0.,1.);c=mix(c,c*c*(3.-2.*c),gCon);
  float l=dot(c,vec3(.2126,.7152,.0722)),hot=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  c=mix(vec3(l),c,mix(gSat,1.,smoothstep(.35,.8,hot)));
  c=c*(1.-gLift)+gLift*(1.-smoothstep(0.,.6,l)*.55);
  c*=mix(vec3(1.),gWarm,smoothstep(.45,.95,l));
  return mix(s,clamp(c,0.,1.),gAmt);
}
void main(){
  gl_FragColor=vec4(texture2D(tDiffuse,vUv).rgb,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  vec3 c=film(gl_FragColor.rgb);
  float t=bayer(vUv*res);
  float lum=dot(c,vec3(.299,.587,.114));
  // The old five-level ramp + full-amplitude Bayer threshold made broad,
  // high-contrast checkerboards (especially on walls, skin and white fur).
  // Subtle ordered noise only at band boundaries; retain source chroma and detail.
  float grain=(t-.5)*.20;
  float tone=clamp(floor(lum*12.+.5+grain)/12.,0.,1.);
  vec3 base=ramp(tone);
  vec3 keep=clamp(floor(c*16.+.5+grain)/16.,0.,1.);
  vec3 col=mix(base,mix(c,keep,.48),.62);
  float v=length(vUv-.5)*1.25;
  col*=1.-.15*v*v;
  gl_FragColor=vec4(mix(c,col,smoothstep(0.,.85,amt)),1.);
}`;

export function createPixelDream(renderer, scene, camera, { mobile = false } = {}) {
  let on = true, amount = 1, lastSize = 0;
  let target = null;
  const half = renderer.capabilities.isWebGL2 &&
    (renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float'));
  const material = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, res: { value: new THREE.Vector2(1, 1) }, amt: { value: 1 }, gLift: { value: new THREE.Vector3() }, gWarm: { value: new THREE.Vector3(1, 1, 1) }, gCon: { value: 0 }, gSat: { value: 1 }, gAmt: { value: 0 } },
    vertexShader: VERT,
    fragmentShader: FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function resize() {
    // One low-res pixel is roughly 1/300 (phones) or 1/370 (desktop) of the short side.
    const full = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / (mobile ? 300 : 370)));
    const size = Math.max(1, Math.round(1 + (full - 1) * amount)); lastSize = size;   // partway there, the pixels are smaller
    const w = Math.max(64, Math.ceil(innerWidth / size));
    const h = Math.max(64, Math.ceil(innerHeight / size));
    if (target) target.dispose();
    target = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
    });
    material.uniforms.tDiffuse.value = target.texture;
    material.uniforms.res.value.set(w, h);
  }
  resize();

  return {
    grade: new Map(Object.entries(material.uniforms)),   // dream-post.js writes the room's grade in here
    get enabled() { return on; },
    set enabled(value) { on = Boolean(value); },
    get amount() { return amount; },
    set amount(v) { v = Math.max(0, Math.min(1, v)); if (v === amount) return; amount = v; material.uniforms.amt.value = v; on = v > 0;
      const full = Math.max(2, Math.round(Math.min(innerWidth, innerHeight) / (mobile ? 300 : 370))); if (Math.max(1, Math.round(1 + (full - 1) * v)) !== lastSize) resize(); },
    resize,
    render() {
      if (!on) { renderer.render(scene, camera); return; }
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(quadScene, quadCamera);
    },
  };
}
