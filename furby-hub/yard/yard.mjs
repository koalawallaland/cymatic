// The backyard: sun, scanned props from Poly Haven (CC0), grass that bends round Boba, and the things he can wreck.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const rnd = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296))(7);
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
export const SPOTS = {home:[0,-.85], bin:[1.75,-1.15], pot:[-1.75,-1.7], mud:[1.45,-3.0], dig:[-.85,-2.5], paper:[2.55,-2.3], sock:[-.55,-3.75]};
export const shadowed = o => { o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };

export async function createYard({scene, lite}) {
  scene.fog = new T.Fog('#cfe3ea', 14, 46);
  const sky = new T.Mesh(new T.SphereGeometry(60, 32, 20), new T.ShaderMaterial({side:T.BackSide, depthWrite:false, fog:false, uniforms:{t:{value:0}},
    vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.80,.88,.90),vec3(.22,.46,.78),pow(y,.55));vec3 sun=normalize(vec3(-4.,5.,3.5));float s=max(dot(v,sun),0.);c+=vec3(1.,.82,.55)*(pow(s,600.)*3.+pow(s,8.)*.18);
    vec2 q=v.xz/(y+.12);float k=smoothstep(.48,.78,fbm(q*1.1+t*.004));c=mix(c,vec3(1.,.985,.96)*(.86+.14*fbm(q*2.+3.)),k*smoothstep(.02,.2,y));gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }`})); scene.add(sky);
  scene.add(new T.HemisphereLight('#dcecff', '#7d8a4c', 1.55));
  const sun = new T.DirectionalLight('#ffe9c6', 3.1); sun.position.set(-4, 5.2, 3.6); sun.target.position.set(0, 0, -2); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); Object.assign(sun.shadow.camera, {left:-4.6, right:4.6, top:4.2, bottom:-4.2, near:.5, far:14}); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.radius = 3; scene.add(sun, sun.target);

  // Ground: soil and short turf, with a bare muddy patch.
  const turf = cv(1024, 1024, (g, w, h) => { g.fillStyle = '#5c6b2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const x = rnd()*w, y = rnd()*h, l = 4 + rnd()*13, a = rnd()*6.3; g.strokeStyle = `hsl(${68+rnd()*30} ${35+rnd()*25}% ${17+rnd()*23}%)`; g.lineWidth = .8 + rnd()*1.3; for (const ox of [0, x > w-20 ? -w : 0]) { g.beginPath(); g.moveTo(x+ox, y); g.lineTo(x+ox+Math.cos(a)*l, y+Math.sin(a)*l); g.stroke(); } } for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(${70+rnd()*40},${48+rnd()*25},${25+rnd()*15},.5)`; g.beginPath(); g.arc(rnd()*w, rnd()*h, 1+rnd()*4, 0, 7); g.fill(); } });
  turf.wrapS = turf.wrapT = T.RepeatWrapping; turf.repeat.set(26, 26);
  const ground = new T.Mesh(new T.CircleGeometry(30, 48), new T.MeshStandardMaterial({map:turf, roughness:1})); ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);
  const grid = Array.from({length:4096}, rnd), vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x-i, g = y-j, a = f*f*(3-2*f), b = g*g*(3-2*g), G = (u, v) => grid[(u&63)+(v&63)*64]; return (G(i,j)*(1-a)+G(i+1,j)*a)*(1-b)+(G(i,j+1)*(1-a)+G(i+1,j+1)*a)*b; }, soft = (x, y) => vn(x/46, y/46)*.45 + vn(x/17, y/17)*.33 + vn(x/6, y/6)*.22;
  const blob = (rough, col, r0, r1, edge) => cv(512, 512, g => { const im = g.createImageData(512, 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const u = (x-256)/256, v = (y-256)/256, a = Math.atan2(v, u), r = Math.hypot(u, v) * (1 + .07*Math.sin(a*3+1) + .05*Math.sin(a*7+2) + .03*Math.sin(a*13)), k = (y*512+x)*4, n = soft(x, y), q = n*.8 + rnd()*.2; for (let c = 0; c < 3; c++) im.data[k+c] = col[c]*(.62+.6*q*rough); im.data[k+3] = 255*(1 - T.MathUtils.smoothstep(r, r0, r1)); } g.putImageData(im, 0, 0); });
  const decal = (tex, x, z, r, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(r*2, r*2), new T.MeshStandardMaterial({map:tex, transparent:true, depthWrite:false, roughness:1, polygonOffset:true, polygonOffsetFactor:-2, ...o})); m.rotation.x = -Math.PI/2; m.position.set(x, .006, z); m.receiveShadow = true; scene.add(m); return m; };
  decal(blob(1, [98,66,40], .62, .95), ...SPOTS.mud, 1.0);
  const wet = decal(blob(.5, [58,37,22], .55, .72), ...SPOTS.mud, .78, {roughness:.12, metalness:.1}); wet.position.y = .009;

  // Grass: tufts of blades, swept by the wind, pressed down where he stands and thinned on the bare patches.
  const N = lite ? 9000 : 22000, bg = new T.BufferGeometry(), vp = [], vu = [], vi = [];
  for (let b = 0; b < 6; b++) { const a = b*1.05 + rnd(), r = rnd()*.035, x = Math.cos(a)*r, z = Math.sin(a)*r, w = .0028 + rnd()*.0022, hgt = .55 + rnd()*.45, lean = .25 + rnd()*.45, dx = Math.cos(a*2.3), dz = Math.sin(a*2.3), n = vp.length/3; for (const [k, ww] of [[0,1],[.5,.8]]) for (const s of [-1,1]) { vp.push(x - dz*w*ww*s + dx*lean*k*k*.6*.1, hgt*k, z + dx*w*ww*s + dz*lean*k*k*.6*.1); vu.push(k, b); } vp.push(x + dx*lean*.06, hgt, z + dz*lean*.06); vu.push(1, b); vi.push(n,n+1,n+2, n+1,n+3,n+2, n+2,n+3,n+4); }
  bg.setAttribute('position', new T.Float32BufferAttribute(vp, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(vu, 2)); bg.setAttribute('normal', new T.Float32BufferAttribute(vp.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); bg.setIndex(vi);
  const G = {uT:{value:0}, uDog:{value:new T.Vector4(0,0,0,0)}, uFlat:{value:Array.from({length:8}, () => new T.Vector3(0,0,0))}};
  const gm = new T.MeshLambertMaterial({side:T.DoubleSide}); gm.onBeforeCompile = s => { Object.assign(s.uniforms, G);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;uniform vec4 uDog;uniform vec3 uFlat[8];varying float vK;').replace('#include <begin_vertex>', `vec3 transformed=position; vK=uv.x; vec3 at=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
      float press=0.; vec2 away=vec2(0.); vec2 ax=vec2(sin(uDog.w),cos(uDog.w)); vec2 dd=at.xz-uDog.xy; float al=clamp(dot(dd,ax),-.30,.30); vec2 q=dd-ax*al; float dl=length(q); press=smoothstep(.24,.06,dl)*uDog.z; away=q/(dl+.01);
      for(int i=0;i<8;i++){ vec2 e=at.xz-uFlat[i].xy; float l=length(e), k=smoothstep(uFlat[i].z,uFlat[i].z*.5,l); if(k>press){press=k;away=e/(l+.01);} }`)
     .replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.); mvPosition=instanceMatrix*mvPosition; float hh=mvPosition.y; mvPosition.y*=1.-.86*press; mvPosition.xz+=away*press*hh*.8+vec2(sin(uT*1.6+at.x*1.3+at.z*.7),cos(uT*1.2+at.z*1.6))*uv.x*uv.x*.014*(1.-press); mvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.42,.46,.34),vec3(1.22,1.16,.92),vK);'); };
  const grass = new T.InstancedMesh(bg, gm, N), o = new T.Object3D, col = new T.Color; let n = 0;
  while (n < N) { const r = Math.pow(rnd(), .72)*8.2, a = rnd()*6.283, x = Math.cos(a)*r, z = Math.sin(a)*r - 1.8; if (z < -6.3 || Math.abs(x) > 6.4) continue; const md = Math.hypot(x-SPOTS.mud[0], z-SPOTS.mud[1]); if (md < .72 && rnd() < .985) continue; const patch = .5 + .5*Math.sin(x*1.7+Math.sin(z*2.1))*Math.cos(z*1.3); o.position.set(x, 0, z); o.rotation.y = rnd()*6.3; const s = .9 + r*.1; o.scale.set(s*1.3, (.045 + rnd()*.05 + patch*.02)*(1 + r*.04), s*1.3); o.updateMatrix(); grass.setMatrixAt(n, o.matrix); grass.setColorAt(n++, col.setHSL(.20 + rnd()*.055 + patch*.012, .42 + rnd()*.18, .27 + rnd()*.13)); }
  grass.receiveShadow = true; grass.frustumCulled = false; scene.add(grass);
  // Clover and daisies
  const dz = new T.InstancedMesh(new T.CircleGeometry(.014, 9), new T.MeshLambertMaterial({map:cv(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0,0,64,64); g.fillStyle = '#f4b92f'; g.beginPath(); g.arc(32,32,13,0,7); g.fill(); }), side:T.DoubleSide}), 90);
  for (let i = 0; i < 90; i++) { const a = rnd()*6.3, r = 1.2 + rnd()*5; o.position.set(Math.cos(a)*r, .075 + rnd()*.02, Math.max(-6, Math.sin(a)*r - 2)); o.rotation.set(-Math.PI/2 + rnd()*.5 - .25, 0, rnd()*3); o.scale.setScalar(.8 + rnd()*.6); o.updateMatrix(); dz.setMatrixAt(i, o.matrix); } scene.add(dz);

  // Fence of weathered boards, a hedge behind it and two trees.
  const boardTex = cv(256, 1024, (g, w, h) => { g.fillStyle = '#a98560'; g.fillRect(0,0,w,h); for (let i = 0; i < 420; i++) { const x = rnd()*w; g.strokeStyle = `rgba(${rnd()<.5?'60,38,22':'214,182,142'},${.05+rnd()*.17})`; g.lineWidth = .6 + rnd()*2.4; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x+rnd()*14-7, h*.3, x+rnd()*14-7, h*.6, x+rnd()*8-4, h); g.stroke(); } for (let i = 0; i < 4; i++) { const x = 30+rnd()*196, y = rnd()*h; for (let r = 15; r > 2; r -= 3) { g.strokeStyle = 'rgba(66,40,22,.45)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, r*.7, r*1.7, 0, 0, 7); g.stroke(); } } const s = g.createLinearGradient(0, h*.8, 0, h); s.addColorStop(0, 'rgba(50,48,26,0)'); s.addColorStop(1, 'rgba(50,48,26,.55)'); g.fillStyle = s; g.fillRect(0,0,w,h); });
  const wood = new T.MeshStandardMaterial({map:boardTex, roughness:.92}), boards = new T.InstancedMesh(new T.BoxGeometry(.148, 1.75, .022), wood, 340); let bi = 0;
  const run = (x0, z0, x1, z1) => { const L = Math.hypot(x1-x0, z1-z0), k = Math.floor(L/.156), a = Math.atan2(z1-z0, x1-x0); for (let i = 0; i < k && bi < 340; i++) { const f = (i+.5)/k; o.position.set(x0+(x1-x0)*f, .875 + rnd()*.022, z0+(z1-z0)*f); o.rotation.set(rnd()*.014-.007, -a, rnd()*.012-.006); o.scale.set(1,1,1); o.updateMatrix(); boards.setMatrixAt(bi, o.matrix); boards.setColorAt(bi++, col.setHSL(.08, .12+rnd()*.1, .74+rnd()*.24)); } };
  run(-6.6,-6.5,6.6,-6.5); run(-6.6,5,-6.6,-6.5); run(6.6,-6.5,6.6,5); boards.count = bi; boards.receiveShadow = true; scene.add(boards);
  const leaf = cv(256, 256, g => { for (let i = 0; i < 150; i++) { const a = rnd()*6.3, r = Math.sqrt(rnd())*104, x = 128+Math.cos(a)*r, y = 128+Math.sin(a)*r; g.save(); g.translate(x, y); g.rotate(rnd()*6.3); g.fillStyle = `hsl(${84+rnd()*28} ${32+rnd()*20}% ${19+rnd()*25}%)`; g.beginPath(); g.moveTo(-14,0); g.quadraticCurveTo(0,-9,14,0); g.quadraticCurveTo(0,9,-14,0); g.fill(); g.restore(); } });
  const lm = new T.MeshLambertMaterial({map:leaf, alphaTest:.45, side:T.DoubleSide}), cards = lite ? 620 : 1300, leaves = new T.InstancedMesh(new T.PlaneGeometry(1, 1), lm, cards); let li = 0;
  const clump = (x, y, z, rx, ry, rz, k, s) => { for (let i = 0; i < k && li < cards; i++) { const a = rnd()*6.3, b = Math.acos(rnd()*2-1), r = .72 + rnd()*.3; o.position.set(x+Math.sin(b)*Math.cos(a)*rx*r, y+Math.cos(b)*ry*r, z+Math.sin(b)*Math.sin(a)*rz*r); o.rotation.set(rnd()*3, rnd()*6, rnd()*3); o.scale.setScalar(s*(.7+rnd()*.7)); o.updateMatrix(); leaves.setMatrixAt(li, o.matrix); const top = .55 + .45*Math.cos(b); leaves.setColorAt(li++, col.setScalar(.62 + .6*top)); } };
  const K = cards/1300; for (let x = -7; x <= 7; x += 1.55) clump(x, 1.7, -7.6, 1.1, .75, .55, 46*K, .75); clump(-4.6, 4.1, -7.6, 1.9, 1.4, 1.5, 260*K, .85); clump(4.9, 3.7, -8.2, 2.1, 1.35, 1.5, 270*K, .85); clump(-8, 2.4, -2, .7, 1.2, 2.6, 130*K, .9); clump(8, 2.2, -1.5, .7, 1.1, 2.6, 130*K, .9); leaves.count = li; leaves.frustumCulled = false; scene.add(leaves);
  const bark = new T.MeshStandardMaterial({color:'#6a5140', roughness:1}); for (const [x, z] of [[-4.6,-7.6],[4.9,-8.2]]) { const t = new T.Mesh(new T.CylinderGeometry(.12, .22, 3.6, 10), bark); t.position.set(x, 1.8, z); scene.add(t); }

  // The back of the house, behind you: cream siding, a sliding door and a step.
  const house = cv(1024, 384, (g, w, h) => { g.fillStyle = '#eee3cf'; g.fillRect(0,0,w,h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(90,70,50,.28)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, y+2, w, 2); } const pane = (x, y, a, b) => { g.fillStyle = '#fff'; g.fillRect(x-9, y-9, a+18, b+18); const s = g.createLinearGradient(x, y, x+a, y+b); s.addColorStop(0, '#8fb0bd'); s.addColorStop(.45, '#40545c'); s.addColorStop(1, '#26343b'); g.fillStyle = s; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(x+a*.2, y); g.lineTo(x+a*.5, y); g.lineTo(x+a*.2, y+b); g.lineTo(x, y+b); g.fill(); }; pane(420, 100, 84, 274); pane(520, 100, 84, 274); pane(130, 120, 130, 120); pane(770, 120, 130, 120); });
  const wall = new T.Mesh(new T.PlaneGeometry(13.2, 3.4), new T.MeshStandardMaterial({map:house, roughness:.8})); wall.rotation.y = Math.PI; wall.position.set(0, 1.7, 4.6); scene.add(wall);
  const deck = new T.Mesh(new T.BoxGeometry(3.4, .14, 1.1), wood); deck.position.set(0, .07, 4.05); deck.receiveShadow = true; scene.add(deck);

  // Clothesline with washing. The first sock is the one he wants.
  const line = new T.Group(); scene.add(line); const Z = SPOTS.sock[1] - .22, sag = x => 1.33 - .13*(1 - (x/2.1)**2);
  for (const x of [-2.1, 2.1]) { const p = new T.Mesh(new T.CylinderGeometry(.032, .038, 1.5, 12), wood); p.position.set(x - .55, .75, Z); p.castShadow = true; line.add(p); }
  line.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:13}, (_, i) => { const x = -2.1 + i*.35; return new T.Vector3(x-.55, sag(x), Z); })), 40, .004, 6), new T.MeshStandardMaterial({color:'#efe9dc', roughness:.9})));
  const cloths = [], cloth = (x, shape, tex, col2) => { const sg = new T.ShapeGeometry(shape, 18); const p = sg.attributes.position, u = sg.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i)*2, p.getY(i)*2); const m = new T.Mesh(sg, new T.MeshStandardMaterial({color:col2, map:tex, roughness:1, side:T.DoubleSide})); m.position.set(x-.55, sag(x), Z); m.castShadow = true; line.add(m); for (const s of [-1,1]) { const pin = new T.Mesh(new T.BoxGeometry(.012,.055,.016), wood); pin.position.set(s*.04, .004, 0); pin.name = 'pin'; m.add(pin); } m.userData.w = rnd()*6; cloths.push(m); return m; };
  const shp = pts => { const s = new T.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); s.closePath(); return s; };
  const stripes = (a, b) => { const t = cv(64, 64, g => { g.fillStyle = a; g.fillRect(0,0,64,64); g.fillStyle = b; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 8); }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 6); return t; };
  const sockS = shp([[-.05,0],[.05,0],[.052,-.2],[.052,-.25,.10,-.27],[.17,-.29,.165,-.335],[.15,-.375,.08,-.365],[-.05,-.35,-.052,-.24]]), tee = shp([[-.13,0],[0,-.07,.13,0],[.30,-.09],[.25,-.19],[.17,-.15],[.18,-.54],[-.18,-.54],[-.17,-.15],[-.25,-.19],[-.30,-.09]]), towel = shp([[-.24,0],[.24,0],[.24,-.62],[-.24,-.62]]);
  const sock = cloth(0, sockS, stripes('#fff', '#ff7fae'), '#fff'); cloth(.3, sockS, stripes('#fff', '#ff7fae'), '#fff'); cloth(-.95, tee, null, '#ffd25a'); cloth(1.15, towel, stripes('#f4fbff', '#7fc4de'), '#fff'); 

  // Scanned props
  const L = new GLTFLoader(), prop = async (name, x, z, h, yaw = 0) => { const g = await L.loadAsync(new URL(`../../mall-world/assets/polyhaven/props/${name}.glb`, import.meta.url).href), b = new T.Box3().setFromObject(g.scene), s = b.getSize(new T.Vector3()), k = h/s.y, c = b.getCenter(new T.Vector3()), r = new T.Group; g.scene.scale.multiplyScalar(k); g.scene.position.set(-c.x*k, -b.min.y*k, -c.z*k); r.add(shadowed(g.scene)); r.position.set(x, 0, z); r.rotation.y = yaw; scene.add(r); return r; };
  const [bin, pot, crate] = await Promise.all([prop('metal_trash_can', ...SPOTS.bin, .62, .4), prop('potted_plant_01', ...SPOTS.pot, .62, 1), prop('wooden_crate_01', SPOTS.paper[0]+.22, SPOTS.paper[1]-.1, .34, .5)]);
  const roll = new T.Group, paperM = new T.MeshStandardMaterial({color:'#fbfaf6', roughness:1, side:T.DoubleSide}); const pr = new T.Mesh(new T.CylinderGeometry(.056,.056,.1,28), paperM), core = new T.Mesh(new T.CylinderGeometry(.02,.02,.102,18), new T.MeshStandardMaterial({color:'#b08d62', roughness:1})); roll.add(pr, core); shadowed(roll); roll.position.set(SPOTS.paper[0]+.12, .39, SPOTS.paper[1]-.03); scene.add(roll);

  // Hole and mound for digging
  const hole = decal(blob(.35, [26,16,10], .5, .8), ...SPOTS.dig, .3); hole.position.y = .012; hole.visible = false;
  const mg = new T.SphereGeometry(1, 64, 32), mp = mg.attributes.position; for (let i = 0; i < mp.count; i++) { const f = 1 + .16*Math.sin(mp.getX(i)*9+mp.getZ(i)*5)*Math.cos(mp.getZ(i)*8) + .16*soft(mp.getX(i)*90+200, mp.getZ(i)*90+mp.getY(i)*60+200) + rnd()*.05; mp.setXYZ(i, mp.getX(i)*f, Math.max(0, mp.getY(i))*f, mp.getZ(i)*f); } mg.computeVertexNormals();
  const mound = new T.Mesh(mg, new T.MeshStandardMaterial({color:'#a58a76', map:blob(1, [98,66,40], 3, 4), roughness:1})); mound.castShadow = mound.receiveShadow = true; mound.visible = false; scene.add(mound);
  const spill = decal(blob(1, [74,48,30], .45, .95), 0, 0, .34); spill.visible = false; spill.position.y = .013;

  // Flying bits: dirt, grass, water.
  const M = 170, bits = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({roughness:1}), M), B = Array.from({length:M}, () => ({life:0, p:new T.Vector3, v:new T.Vector3, s:0})); bits.frustumCulled = false; bits.castShadow = true; let bn = 0; for (let i = 0; i < M; i++) bits.setColorAt(i, col.set('#fff'));
  const fling = (p, v, colr, size, spread = .5) => { const b = B[bn]; b.p.copy(p); b.v.set(v.x+(Math.random()-.5)*spread, v.y+(Math.random()-.3)*spread, v.z+(Math.random()-.5)*spread); b.life = 1.6 + Math.random()*1.2; b.s = size*(.5+Math.random()*.9); bits.setColorAt(bn, col.set(colr).offsetHSL(0, 0, Math.random()*.08-.04)); bits.instanceColor.needsUpdate = true; bn = (bn+1)%M; };
  let flat = 0;
  return {G, grass, sun, cloths, sock, bin, pot, roll, pr, hole, mound, spill, paperM, fling, line, sag,
    press(x, z, r) { G.uFlat.value[flat].set(x, z, r); flat = (flat+1) % 8; },
    update(t, dt) { sky.material.uniforms.t.value = t; G.uT.value = t; for (const c of cloths) if (c.parent === line) c.rotation.x = Math.sin(t*1.3+c.userData.w)*.10 + .05*Math.sin(t*3.1+c.userData.w*2);
      for (let i = 0; i < M; i++) { const b = B[i]; if (b.life > 0) { b.life -= dt; b.v.y -= 7*dt; b.p.addScaledVector(b.v, dt); if (b.p.y < .012) { b.p.y = .012; b.v.multiplyScalar(.15); } } o.position.copy(b.p); o.rotation.set(i, i*2+b.p.x*9, b.p.z*9); o.scale.setScalar(b.life > 0 ? b.s*Math.min(1, b.life*2) : 0); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); } bits.instanceMatrix.needsUpdate = true; }};
}
