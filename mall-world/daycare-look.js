// daycare-look.js — the daycare's finish: a soft glow and the pastel grade, in one light pass.
// The daycare's mist and lavender wash are mixed in screen colour, so an ordinary effects chain (which works in linear light)
// would change every colour KT chose. This one draws the room exactly as it goes to the screen, into a plain 8-bit picture, then
// adds the glow and grade. No extra library to load. ?fx=0 turns it off, and a slow iPad goes back to the plain picture by itself.
import * as T from 'three';
export function makeSoft({ renderer, look, mobile = false }) {
  const Q = new URLSearchParams(location.search); if (Q.get('fx') === '0' || Q.get('look') === '0') return null;
  const full = new T.WebGLRenderTarget(4, 4, { samples: 4, depthBuffer: true }); full.texture.internalFormat = 'RGBA8'; full.texture.colorSpace = T.SRGBColorSpace; full.isXRRenderTarget = true;   // three then tone maps and encodes as it does for the screen
  const a = new T.WebGLRenderTarget(4, 4, { depthBuffer: false }), b = a.clone(), size = new T.Vector2(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false;
  const pass = (uniforms, fragmentShader) => new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D uT;\n' + fragmentShader });
  const px = { value: new T.Vector2() }, uB = { value: a.texture };
  // what glows: lamps, ceiling lights, stars. Painted white things sit under the line.
  const pick = pass({ uT: { value: full.texture }, px }, 'uniform vec2 px;void main(){vec3 c=(texture2D(uT,u+px*vec2(1.,1.)).rgb+texture2D(uT,u+px*vec2(-1.,1.)).rgb+texture2D(uT,u+px*vec2(1.,-1.)).rgb+texture2D(uT,u-px).rgb)*.25;float l=dot(c,vec3(.3,.59,.11));gl_FragColor=vec4(c*smoothstep(.86,1.,l),1.);}');
  const blur = pass({ uT: { value: null }, uD: { value: new T.Vector2() } }, 'uniform vec2 uD;void main(){vec3 c=texture2D(uT,u).rgb*.16;for(int i=1;i<7;i++){float f=float(i),w=.16*exp(-f*f*.075);c+=(texture2D(uT,u+uD*f*1.6).rgb+texture2D(uT,u-uD*f*1.6).rgb)*w;}gl_FragColor=vec4(c*.72,1.);}');
  let grade = null; look.grade({ Effect: class { constructor(n, f, o) { grade = { f, u: Object.fromEntries(o.uniforms) }; } } }, 'pastel');
  const last = pass({ uT: { value: full.texture }, uB, ...grade.u }, 'uniform sampler2D uB;' + grade.f + 'void main(){vec3 c=texture2D(uT,u).rgb,g=texture2D(uB,u).rgb;c=1.-(1.-c)*(1.-g*.34);vec4 o;mainImage(vec4(pow(c,vec3(2.2)),1.),u,o);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(pow(max(o.rgb,0.),vec3(1./2.2))+n/255.,1.);}');
  const run = (m, to) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(quad, cam); };
  let was = 0, seen = 0, slow = 0, dead = false;
  return {
    get on() { return !dead; },
    render(scene, camera) {
      const now = performance.now(), gap = now - was; was = now; if (Q.get('look') !== 'keep' && gap < 1000) { seen++; if (gap > 34) slow++; if (seen >= 120) { if (slow > 90) { dead = true; for (const t of [full, a, b]) t.dispose(); } seen = slow = 0; } }
      if (dead) { renderer.render(scene, camera); return; }
      renderer.getDrawingBufferSize(size); const w = Math.max(4, size.x >> 2), h = Math.max(4, size.y >> 2); if (full.width !== size.x || full.height !== size.y) { full.setSize(size.x, size.y); a.setSize(w, h); b.setSize(w, h); px.value.set(1 / size.x, 1 / size.y); }
      renderer.setRenderTarget(full); renderer.render(scene, camera); const sh = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false;
      run(pick, a); blur.uniforms.uT.value = a.texture; blur.uniforms.uD.value.set(1 / w, 0); run(blur, b); blur.uniforms.uT.value = b.texture; blur.uniforms.uD.value.set(0, 1 / h); run(blur, a); run(last, null); renderer.shadowMap.autoUpdate = sh;
    },
  };
}
