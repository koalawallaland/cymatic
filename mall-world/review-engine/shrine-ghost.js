// shrine-ghost.js — the Pink Shrine's ghost deer (KT, 22 Dec 2026): "hyperrealistic, but see-through and have an aura
// and a third eye ... creepy cute". Her references: a piebald deer meme with extra eyes, cuttlefish skin (the giant
// cuttlefish of Whyalla, South Australia, which ripples colour across its body), a rainbow in waterfall spray, and
// translucent pastel paintings. Everything here is our own: a see-through skin with moving cuttlefish patterns, a
// breathing rainbow aura, drifting motes and a single vertical third eye that follows KT and blinks out of step.
import * as T from 'three';

// ---- the skin: the deer's own texture, faint, under a fresnel glow and travelling chromatophore bands ----
export function ghostSkin(base, shared) {
  const m = new T.MeshStandardMaterial({
    map: base?.map ?? null, color: base?.map ? '#ffffff' : (base?.color ? base.color.clone() : '#c9a585'), roughness: .5, metalness: 0,
    normalMap: base?.normalMap ?? null, transparent: true, opacity: 1, depthWrite: false, side: T.FrontSide,
  });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = shared.uTime; sh.uniforms.uCalm = shared.uCalm; sh.uniforms.uPulse = shared.uPulse;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjPos;\nvarying vec3 vWN;\nvarying vec3 vWV;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvObjPos = position;\nvec4 gwp = modelMatrix * vec4(transformed, 1.);\nvWN = normalize(mat3(modelMatrix) * objectNormal);\nvWV = normalize(cameraPosition - gwp.xyz);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTime; uniform float uCalm; uniform float uPulse; varying vec3 vObjPos; varying vec3 vWN; varying vec3 vWV;
      float gh(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float gn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      vec3 spectrum(float t){ return .55 + .45 * cos(6.2831 * (t + vec3(0., .33, .67))); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        float t = uTime * (1. - .8 * uCalm);
        vec3 p = vObjPos * 7.;
        // domain-warped bands that travel nose to tail, like a cuttlefish's passing clouds
        vec3 w = p + 1.6 * vec3(gn(p * .6 + t * .3), gn(p * .6 - t * .25), gn(p * .6 + 7.));
        float wave = sin(w.x * 1.1 - t * 2.4 + gn(w) * 3.5), band = smoothstep(-.1, .85, wave);
        float zebra = smoothstep(.25, .75, sin(w.y * 4.2 + w.x * 1.3 + gn(w * 1.4) * 5.) * .5 + .5) * band;   // the fine dark-and-light ripple inside each cloud
        float dots = smoothstep(.66, .8, gn(vObjPos * 62.)) * (.3 + .7 * band);                      // chromatophores, opening as a cloud passes
        vec3 iri = spectrum(w.x * .13 + w.y * .09 + t * .05);
        float fres = pow(1. - abs(dot(normalize(vWN), normalize(vWV))), 2.2);
        float dark = 1. - smoothstep(.04, .16, dot(diffuseColor.rgb, vec3(.33)));                   // her eyes, nose and hooves stay solid and black
        vec3 glow = (iri * (band * .24 + zebra * .7 + dots * .75) + vec3(1., .78, .92) * fres * 1.1) * (1. - dark * .92);
        totalEmissiveRadiance += glow * (.6 + .4 * uPulse);
        diffuseColor.a = clamp(.4 + .5 * fres + .16 * zebra + .5 * dark, 0., .97);
      }`);
  };
  m.customProgramCacheKey = () => 'shrine-ghost-skin-3';
  return m;
}

// ---- the aura: a shell pushed out along the normals, back faces only, rainbow at the rim, breathing ----
export function ghostAura(shared) {
  return new T.ShaderMaterial({
    uniforms: { uTime: shared.uTime, uCalm: shared.uCalm, uPulse: shared.uPulse },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.BackSide,
    vertexShader: `uniform float uTime; uniform float uCalm; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      #include <common>
      #include <skinning_pars_vertex>
      void main(){ float breathe = .013 + .005 * sin(uTime * (1.4 - uCalm)) ;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec3 p = transformed + normalize(objectNormal) * breathe; vP = position;
        vec4 wp = modelMatrix * vec4(p, 1.); vN = normalize(mat3(modelMatrix) * objectNormal); vV = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform float uTime; uniform float uPulse; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.6);
        vec3 c = .55 + .45 * cos(6.2831 * (vP.y * 1.4 + vP.x * .5 - uTime * .12 + vec3(0., .33, .67)));
        gl_FragColor = vec4(c * f * (.45 + .55 * uPulse), f * .4); }`,
  });
}

// ---- motes rising off the aura ----
export function ghostMotes(n, radius, shared) {
  const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - .5) * radius * 2; pos[i * 3 + 1] = Math.random() * radius; pos[i * 3 + 2] = (Math.random() - .5) * radius; seed[i] = Math.random(); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('seed', new T.BufferAttribute(seed, 1));
  const m = new T.ShaderMaterial({ uniforms: { uTime: shared.uTime, uSize: { value: 16 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float uTime; uniform float uSize; attribute float seed; varying float vA; varying float vS;
      void main(){ float k = fract(seed + uTime * (.06 + seed * .05)); vec3 p = position; p.y += k * 1.4; p.x += sin(uTime + seed * 30.) * .08;
        vA = sin(k * 3.1416); vS = seed; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = uSize * (.4 + seed) / -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying float vS; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
      vec3 c = .6 + .4 * cos(6.2831 * (vS + vec3(0., .33, .67))); gl_FragColor = vec4(c, (1. - d * 2.) * vA * .8); }` });
  const pts = new T.Points(g, m); pts.frustumCulled = false; return pts;
}

// ---- the third eye: a tall almond set into the forehead, wet violet iris, slit pupil, pink lid; blinks out of step ----
export function thirdEye(size = .06) {
  const geo = new T.PlaneGeometry(2, 2.6, 10, 12), gp = geo.attributes.position;
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), y = gp.getY(i); gp.setZ(i, .3 - .3 * x * x - .2 * y * y); }   // domed, so it sits in the brow
  const u = { uLook: { value: new T.Vector2() }, uShut: { value: 0 } };
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vQ; uniform vec2 uLook; uniform float uShut;
      void main(){
        float k = max(0., 1. - vQ.y * vQ.y / 1.1), w = .62 * k * (1. - uShut);              // half-width of the opening at this height
        float open = smoothstep(.02, -.03, abs(vQ.x) - w) * step(.001, k);
        vec2 q = vQ - uLook * vec2(.2, .3); float r = length(q);
        vec3 ball = mix(vec3(.74, .62, .68), vec3(.52, .32, .42), smoothstep(.0, .5, abs(vQ.x) / max(w, .01) * .5));
        float ang = atan(q.y, q.x), fib = .5 + .5 * sin(ang * 46. + sin(ang * 13.) * 2.);
        vec3 iris = mix(vec3(.78, .62, 1.), vec3(.30, .10, .78), smoothstep(.08, .46, r)) * (.75 + .4 * fib);
        iris += vec3(.2, .5, .6) * smoothstep(.2, 0., abs(r - .22));
        ball = mix(ball, iris, smoothstep(.5, .46, r));
        ball = mix(ball, vec3(.03, .0, .07), smoothstep(.5, .47, r) * smoothstep(.4, .47, r) * .8);       // dark ring
        ball = mix(ball, vec3(.02, .0, .05), smoothstep(.02, -.02, abs(q.x) - .11 * sqrt(max(0., 1. - q.y * q.y / .16))) * step(abs(q.y), .4));
        ball += smoothstep(.1, .05, length(vQ - vec2(.15, .26))) + .5 * smoothstep(.06, .03, length(vQ - vec2(-.14, -.24)));   // wet glints
        ball *= .72 + .28 * smoothstep(0., .22, w - abs(vQ.x));                             // the lid's shadow
        float edge = abs(vQ.x) - w, body = 1. - smoothstep(.55, 1.2, length(vQ * vec2(1.2, .86)));
        vec3 lid = mix(vec3(.24, .05, .13), vec3(.72, .50, .47), smoothstep(.0, .16, edge));
        float a = max(open, body * (1. - smoothstep(.02, .5, edge)) * .8);
        gl_FragColor = vec4(mix(lid, ball, open), a);
        #include <colorspace_fragment>
      }` });
  const g = new T.Group(), mesh = new T.Mesh(geo, m); mesh.position.z = .12; g.add(mesh); g.scale.setScalar(size);
  let blinkT = 2 + Math.random() * 3, hold = 0;
  const local = new T.Vector3();
  return {
    group: g,
    // lookAt: a world point to follow (or null); bow: 0..1 how closed for a bow; dt seconds
    update(dt, lookAt, bow = 0, calm = false) {
      blinkT -= dt; if (blinkT <= 0) { hold = .14; blinkT = calm ? 6 : 1.8 + Math.random() * 4; }
      if (hold > 0) hold -= dt;
      u.uShut.value += (Math.max(bow, hold > 0 ? 1 : 0) - u.uShut.value) * Math.min(1, dt * 18);
      let x = 0, y = 0; if (lookAt) { local.copy(lookAt); g.worldToLocal(local); const d = local.length() || 1; x = Math.max(-1, Math.min(1, local.x / d * 1.4)); y = Math.max(-1, Math.min(1, local.y / d * 1.4)); }
      u.uLook.value.x += (x - u.uLook.value.x) * Math.min(1, dt * 6); u.uLook.value.y += (y - u.uLook.value.y) * Math.min(1, dt * 6);
    },
    get shut() { return u.uShut.value; },
  };
}

// written first, colourless: the world shows through the deer, but its own far legs don't
const depthOnly = new T.MeshBasicMaterial({ colorWrite: false, transparent: true });

// Turn any deer object (a loaded model or the built one) into a ghost: swap every mesh's material for the ghost skin,
// give it an aura shell, and hang the third eye where `eyeAt` says (in the object's own space, or on a bone).
export function haunt(obj, { shared, eyeParent, eyeAt, eyeSize = .06, motes = 40, auraShells = true } = {}) {
  const shells = [];
  obj.traverse(o => {
    if (!o.isMesh || o.userData.noGhost) return;
    const base = Array.isArray(o.material) ? o.material[0] : o.material;
    o.material = ghostSkin(base, shared); o.castShadow = false; o.renderOrder = 2;
    const depth = o.isSkinnedMesh ? new T.SkinnedMesh(o.geometry, depthOnly) : new T.Mesh(o.geometry, depthOnly);
    if (o.isSkinnedMesh) depth.bind(o.skeleton, o.bindMatrix); depth.renderOrder = 1; depth.userData.noGhost = true; shells.push([o, depth]);
    if (auraShells) { const shell = o.isSkinnedMesh ? new T.SkinnedMesh(o.geometry, ghostAura(shared)) : new T.Mesh(o.geometry, ghostAura(shared));
      if (o.isSkinnedMesh) shell.bind(o.skeleton, o.bindMatrix); shell.renderOrder = 3; shell.userData.noGhost = true; shells.push([o, shell]); }
  });
  for (const [o, s] of shells) { s.frustumCulled = o.frustumCulled = false; s.position.copy(o.position); s.quaternion.copy(o.quaternion); s.scale.copy(o.scale); o.parent.add(s); }
  const eye = thirdEye(eyeSize); eye.group.traverse(o => { o.userData.noGhost = true; o.renderOrder = 4; });
  (eyeParent ?? obj).add(eye.group); if (eyeAt) eye.group.position.copy(eyeAt);
  let mote = null; if (motes) { mote = ghostMotes(motes, .9, shared); mote.userData.noGhost = true; obj.add(mote); }
  return { eye, mote };
}

export const ghostShared = () => ({ uTime: { value: 0 }, uCalm: { value: 0 }, uPulse: { value: 0 } });
