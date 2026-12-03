// dream-iridescence.js — the rainbow over the dark coast (KT's reference, 2 Dec: night palms, a rainbow, city lights smeared
// to light-trails, "I pray my iridescence haunts you"). In game it is the sign that the ground is holding: it fades in over the
// coast strip as reality integrity rises or after the Server Hall strike, and its colours slowly shift like a thin film.
// REAL: a rainbow is sunlight bent and reflected inside raindrops; iridescence (soap film, mother-of-pearl, beetle shell) is
// thin-film interference, not pigment. STORY: it is the one colour the Watchers' picture cannot render. Wording is [ph] for Astra.
import * as T from 'three';

export const IRIS_COPY = {
  seen: 'A rainbow, over a coast that has no sun. The Watchers’ picture has no colour for this.',                     // [ph]
  real: 'REAL · iridescence is thin-film interference: light bouncing between layers, not paint. STORY · it cannot be rendered by something that only watches.',
};
const CX = 690, SPAN = 150;

export function mountIridescence({ scene, player, morning, deck, servers }) {
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, fog: false,
    uniforms: { uT: { value: 0 }, uO: { value: 0 }, uF: { value: 0 } },
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 vUv;uniform float uT,uO,uF;
      vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
      void main(){float band=vUv.y;float shimmer=.5+.5*sin(uT*.6+vUv.x*14.+band*6.);float h=.78*mix(1.-band,band,uF)+.04*sin(uT*.3+vUv.x*5.);
        float edge=smoothstep(0.,.18,band)*smoothstep(1.,.82,band)*smoothstep(0.,.08,vUv.x)*smoothstep(1.,.92,vUv.x);
        gl_FragColor=vec4(hue(h)*(.75+.25*shimmer),edge*uO*mix(.9,.45,uF));}`,
  });
  const arc = new T.Mesh(new T.RingGeometry(95, 120, 96, 1, 0, Math.PI), mat);   // uv.y runs inner to outer
  const rig = new T.Group(); rig.position.set(CX, -4, 0); scene.add(rig);   // camera far plane is 200: the rainbow rides 170 m ahead of KT
  arc.frustumCulled = false; arc.renderOrder = 5; rig.add(arc);
  // REAL: a second, fainter rainbow outside the first has its colours reversed (light reflects twice inside the drops).
  const mat2 = mat.clone(); mat2.uniforms = { uT: mat.uniforms.uT, uO: mat.uniforms.uO, uF: { value: 1 } };
  const arc2 = new T.Mesh(new T.RingGeometry(132, 156, 96, 1, 0, Math.PI), mat2); arc2.frustumCulled = false; arc2.renderOrder = 5; rig.add(arc2);
  // stardust caught on the arc, like the long-exposure sparkle in the reference
  const N = 220, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const a = Math.random() * Math.PI, r = 100 + Math.random() * 110; pos[i * 3] = Math.cos(a) * r * .9; pos[i * 3 + 1] = Math.sin(a) * r * .9 + Math.random() * 20; pos[i * 3 + 2] = (Math.random() - .5) * 20; }
  const dustG = new T.BufferGeometry(); dustG.setAttribute('position', new T.BufferAttribute(pos, 3));
  const dust = new T.Points(dustG, new T.PointsMaterial({ color: '#fff3e0', size: 1.8, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); dust.frustumCulled = false; rig.add(dust);
  let said = false;
  return {
    get opacity() { return mat.uniforms.uO.value; },
    update(dt, time) {
      const limbo = morning.phase === 'limbo', near = Math.abs(player.pos.x - CX) < SPAN + 130 && player.pos.z < 60;
      const want = limbo && near ? Math.max(0, Math.min(1, (deck.integrity - 45) / 45)) * .8 + (servers?.struck ? .35 : 0) : 0;
      const o = mat.uniforms.uO.value; mat.uniforms.uO.value = o + (Math.min(1, want) - o) * Math.min(1, dt * .6); mat.uniforms.uT.value = time;
      rig.position.z = player.pos.z - 170; rig.visible = mat.uniforms.uO.value > .01; dust.material.opacity = mat.uniforms.uO.value * (.55 + .35 * Math.sin(time * 1.7)); 
      if (!said && mat.uniforms.uO.value > .35) { said = true; morning.say(IRIS_COPY.seen, 8); }
    },
  };
}
