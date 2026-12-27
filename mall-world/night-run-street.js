// night-run-street.js — the boulevard the Night Run drives down (KT, 23 Dec: driving should be "100x better", GTA-weighty and cinematic).
// Three things make it a place and not a corridor:
//   1. The road bends. Every material in the scene is shifted by one shared curve, so the street, cars, lamps and reflections turn
//      and rise together. Near the car the shift is nothing, so lanes, traffic and hits still work in plain x and z.
//   2. The asphalt is wet. The street is drawn once more, upside down, into a small picture that the road smears and mirrors.
//   3. The windows are rooms. Each one is traced back to a floor, ceiling and walls behind the glass (interior mapping, after
//      Joost van Dongen, 2008), so they shift as you pass. In the blackout they go dark row by row.
// Asphalt and concrete: Poly Haven, CC0.
import * as T from 'three';

export const street = { uBend: { value: new T.Vector4() }, uDist: { value: 0 }, uDark: { value: -1e4 }, uWet: { value: 1 }, uMirror: { value: null }, uMirrorPV: { value: new T.Matrix4() }, uFlash: { value: 0 }, uRain: { value: 1 }, uTime: { value: 0 }, uLamp: { value: 0 }, uVary: { value: 0 }, uHead: { value: new T.Vector3() } };

/* ---------- 1. the bend ---------- */
const BEND = `
  uniform vec4 uBend;
  vec3 bendRoad(vec3 w){float s=-w.z,q=s*s*.5,c=s*s*s/6.;w.x+=uBend.x*q+uBend.y*c;w.y+=uBend.z*q+uBend.w*c;return w;}`;
const PROJECT = `
  vec4 mvPosition=vec4(transformed,1.);
  #ifdef USE_BATCHING
    mvPosition=batchingMatrix*mvPosition;
  #endif
  #ifdef USE_INSTANCING
    mvPosition=instanceMatrix*mvPosition;
  #endif
  vec4 bentW=modelMatrix*mvPosition;bentW.xyz=bendRoad(bentW.xyz);
  mvPosition=viewMatrix*bentW;gl_Position=projectionMatrix*mvPosition;`;
export function bend(shader) {
  let v = shader.vertexShader; const line = v.includes('#include <project_vertex>');
  if (!line && !/vec4 mvPosition = modelViewMatrix/.test(v)) return;
  shader.uniforms.uBend = street.uBend; v = v.replace('#include <common>', '#include <common>' + BEND);
  shader.vertexShader = line ? v.replace('#include <project_vertex>', PROJECT) : v.replace(/vec4 mvPosition = modelViewMatrix[^;]*;/, 'vec4 mvPosition = modelMatrix[3];mvPosition.xyz=bendRoad(mvPosition.xyz);mvPosition=viewMatrix*mvPosition;');
}
export const straight = m => { m.onBeforeCompile = () => {}; m.customProgramCacheKey = () => 'straight'; return m; };   // sky and skyline: too far away to bend
export function installBend() { T.Material.prototype.onBeforeCompile = bend; }

// Curvature by distance: long sweepers with a few tighter ones, and slow crests. The street turns less in the tunnel.
let heading = 0; const curve = d => .00085 * Math.sin(d / 150) + .0006 * Math.sin(d / 67 + 1.3), hill = d => .00026 * Math.sin(d / 118 + .7) + .00012 * Math.sin(d / 49);
export const road = { curve: 0, heading: 0, amount: 1 };
export function moveRoad(dist, dz, dt, amount) {
  road.amount += (amount - road.amount) * (1 - Math.exp(-dt * .7)); const a = road.amount, e = 4, c = curve(dist), h = hill(dist);
  street.uBend.value.set(a * c, a * (curve(dist + e) - c) / e, a * h, a * (hill(dist + e) - h) / e);
  road.curve = a * c; heading += a * c * dz; road.heading = heading; street.uDist.value = dist % 4800;
}
export function bendPoint(p) { const b = street.uBend.value, s = -p.z, q = s * s / 2, c = s * s * s / 6; p.x += b.x * q + b.y * c; p.y += b.z * q + b.w * c; return p; }

/* ---------- lamplight ----------
   The street lamps stand every 12 m on alternate sides, so any point can work out the lamp on either side of it and light itself (the cone ends before a third could reach).
   No light objects and no pools of glow laid on the ground: the light falls on the grain of the road, the pavement and the walls.
   Row numbers match reaper-chase.html (25 rows, 12 m apart, the first at z = 60). uLamp is 0 anywhere without those lamps. */
const LAMPS = `
  uniform float uLamp;
  vec3 lampLight(vec3 w,vec3 n){if(uLamp<=0.||w.y>7.)return vec3(0.);float base=floor((60.+uDist-w.z)/12.),s=0.;
    for(int a=0;a<2;a++){float i=base+float(a),z=60.+uDist-i*12.;vec3 d=vec3(mod(mod(i,25.),2.)<.5?-5.35:5.35,7.1,z)-w;float r2=dot(d,d),r=sqrt(r2);
      s+=max(dot(n,d)/r,0.)*smoothstep(.5,.98,d.y/r)/(r2+3.)*smoothstep(-2.,2.,z-uDark);}
    return vec3(1.,.63,.33)*s*uLamp;}`;

/* ---------- textures ---------- */
const loader = new T.TextureLoader(), P = new URL('./assets/polyhaven/tex/', import.meta.url).href;
const tex = (n, k, aniso, srgb) => { const t = loader.load(P + n + '/' + k + '.jpg'); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };

/* ---------- 2. the wet road ---------- */
export function makeRoad(aniso, { taps = 6, fine = true } = {}) {
  const TILE = 5, maps = [tex('asphalt_02', 'diff', aniso, true), tex('asphalt_02', 'nor', aniso), tex('asphalt_02', 'rough', aniso)]; for (const m of maps) m.repeat.set(14 / TILE, 480 / TILE);
  const mat = new T.MeshStandardMaterial({ map: maps[0], normalMap: maps[1], roughnessMap: maps[2], color: 0x8a84a0, roughness: .78, metalness: 0, normalScale: new T.Vector2(1.1, 1.1), envMapIntensity: .35 });
  mat.defines = { STANDARD: '', TAPS: taps, ...(fine ? { FINE: '' } : {}) };
  mat.onBeforeCompile = sh => {
    bend(sh); Object.assign(sh.uniforms, street);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uMirrorPV;varying vec4 vMir;varying vec3 vFlat;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvec4 fw=modelMatrix*vec4(transformed,1.);vFlat=fw.xyz;vec3 up=bendRoad(fw.xyz);up.y=2.*fw.y-up.y;vMir=uMirrorPV*vec4(up,1.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uMirror;uniform float uDist,uWet,uTime,uRain;varying vec4 vMir;varying vec3 vFlat;float gWet,gPaint,gPud,gTar;
      float rh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+1.),f.x),f.y);}
      float ln(float x,float at,float w,float aa){return 1.-smoothstep(w-aa,w+aa,abs(x-at));}
      uniform float uDark;uniform vec3 uHead;` + LAMPS)
      .replace('#include <map_fragment>', `#include <map_fragment>
      vec2 rp=vec2(vFlat.x,vFlat.z-uDist);float aa=max(fwidth(rp.x),.006),far=smoothstep(60.,190.,-vFlat.z);
      float worn=smoothstep(.18,.62,rn(rp*vec2(5.,2.3))*.6+rn(rp*17.)*.4+.14);
      float dash=smoothstep(.0,.06,.42-abs(fract(rp.y/12.)-.5)*1.6+.0);dash=step(.62,fract(rp.y/12.));
      float white=(ln(rp.x,-3.,.075,aa)+ln(rp.x,3.,.075,aa))*dash+ln(rp.x,-6.15,.06,aa)+ln(rp.x,6.15,.06,aa);
      float cw=mod(-rp.y,240.);white=max(white,step(118.,cw)*step(cw,121.6)*step(.5,fract(rp.x/1.25))*step(abs(rp.x),6.));white=max(white,step(114.6,cw)*step(cw,115.1)*step(0.,rp.x)*step(rp.x,6.));
      float yell=(ln(rp.x,-.16,.055,aa)+ln(rp.x,.16,.055,aa))*(1.-step(113.,cw)*step(cw,123.));
      gPaint=clamp(max(white,yell),0.,1.)*mix(worn,.75,far);
      // patches, tar seams and the two darker tracks tyres polish into each lane
      float track=exp(-pow(abs(abs(mod(rp.x+7.5,3.)-1.5)-.78)*3.2,2.));diffuseColor.rgb*=mix(1.,.72,track)*(.72+.5*rn(rp*.21));
      float seam=ln(rp.x+.12*sin(rp.y*.7),4.35,.03,aa)+ln(rp.x+.1*sin(rp.y*.5+2.),-1.9,.025,aa);gTar=clamp(seam,0.,1.)*(1.-far);
      // where the road was dug up and filled: squarer, darker, finer asphalt with a tarred edge
      vec2 pc=vec2(floor((rp.x+6.)/3.),floor(rp.y/8.)),pf=vec2(fract((rp.x+6.)/3.)*3.,fract(rp.y/8.)*8.);float ph=rh(pc+17.);
      vec2 pq=abs(pf-vec2(1.5,4.+(rh(pc+5.)-.5)*2.))-vec2(.65+.6*rh(pc+9.),.8+1.9*rh(pc+23.));float sd=max(pq.x,pq.y)+(rn(rp*5.)-.5)*.07,dug=step(.68,ph)*step(abs(rp.x),6.);
      float fill=dug*(1.-smoothstep(-aa,aa,sd));gTar=max(gTar,dug*(1.-smoothstep(.02,.045+aa,abs(sd)))*(1.-far));diffuseColor.rgb*=mix(1.,.62+.1*ph,fill);
      #ifdef FINE
        // hairline cracks, only on the tired stretches
        float ck=abs(rn(rp*vec2(.85,.37)+8.)-.5+(rn(rp*4.3)-.5)*.1);gTar=max(gTar,.8*smoothstep(.016+aa*.4,.004,ck)*smoothstep(.46,.6,rn(rp*vec2(.16,.07)+2.))*(1.-fill)*(1.-far));
      #endif
      diffuseColor.rgb*=1.-.66*gTar;
      diffuseColor.rgb=mix(diffuseColor.rgb,yell>white?vec3(.62,.36,.06):vec3(.6,.58,.54),gPaint);
      float pud=rn(rp*vec2(.33,.16)+3.)*.62+rn(rp*vec2(1.1,.5))*.28+rn(rp*3.1)*.1;
      // standing water has an edge: a dark damp margin, then a skin of water that hides the grain
      pud+=track*.055-fill*.03;float afar=smoothstep(6.,62.,-vFlat.z);gPud=smoothstep(.5-.15*afar,.575+.17*afar,pud)*uWet*(1.-.3*afar);float damp=smoothstep(.36,.54,pud);gWet=uWet*mix(.36+.2*damp+.34*afar,1.,gPud);
      diffuseColor.rgb*=mix(1.,.55,max(damp*.7,gPud)*uWet);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.34,max(gWet*.55,gTar*.7)),.06,gPud);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,nonPerturbedNormal,gPud*.93));')
      .replace('#include <opaque_fragment>', `
      {vec3 V=normalize(vViewPosition);vec2 uv=vMir.xy/vMir.w;float graze=1.-clamp(dot(V,normalize(vNormal)),0.,1.),fr=.03+.9*pow(graze,4.5);
       vec2 jig=(normal-nonPerturbedNormal).xz*mix(.07,.02,gWet);float rip=0.,D=length(vViewPosition);
       if(uRain>.5&&vFlat.z>-26.){vec2 q=rp*2.6,i=floor(q);float t=fract(uTime*1.4+rh(i));vec2 c=vec2(rh(i+3.),rh(i+7.))*.5+.25;float d=length(fract(q)-c);rip=sin((d-t*.42)*46.)*smoothstep(.07,0.,abs(d-t*.42))*(1.-t)*smoothstep(26.,6.,-vFlat.z)*(.35+.65*gPud);}
       // water mirrors; wet grain only smears. Both lose focus the farther off they are. The blur is the picture's own smaller copies, so few looks are enough.
       uv+=jig+rip*.012;float away=smoothstep(5.,70.,D),sp=mix(.17,.022,gPud)*(.75+.7*away),lod=mix(2.5,.3,gPud)+away*1.3*(1.-.5*gPud);vec3 m=vec3(0.);float wt=0.,j=rh(gl_FragCoord.xy*.37);
       for(int k=0;k<TAPS;k++){float o=(float(k)+j)/float(TAPS),w=1.-o*.75;m+=min(textureLod(uMirror,uv+vec2((fract(j*7.3+float(k)*.618)-.5)*sp*.1,(o-.3)*sp),lod).rgb,vec3(7.))*w;wt+=w;}
       float grit=mix(.55+.9*clamp(roughnessFactor*1.2-.25,0.,1.),1.,gPud);
       outgoingLight+=m/wt*fr*mix(.24,1.75,gWet)*grit*(1.-gPaint*.4)*uWet;
       vec3 wn=normalize(vec3(0.,1.,0.)+(inverseTransformDirection(normal-nonPerturbedNormal,viewMatrix))*1.4);// headlights: two overlapping pools that widen up the road and catch the grain (uHead: where the car is, which way it points, how bright)
       float hs=-vFlat.z,hx=vFlat.x-uHead.x+uHead.y*hs,hw=.75+.115*hs;vec2 hp=vec2(hx-.62,hx+.62)/hw;hp=exp(-hp*hp);
       vec3 beam=vec3(1.,.92,.76)*(hp.x+hp.y)*uHead.z*smoothstep(2.6,8.,hs)*exp(-hs*.05)*(.5+.75*dot(wn,normalize(vec3(0.,.75,.66))));
       outgoingLight+=diffuseColor.rgb*(lampLight(vFlat,wn)+beam*(1.-.45*gPud));}
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'wetroad';
  const mesh = new T.Mesh(new T.PlaneGeometry(14, 480, 4, 160), mat); mesh.rotation.x = -Math.PI / 2; mesh.position.z = -200; mesh.frustumCulled = false;
  return { mesh, scroll: dz => { for (const m of maps) m.offset.y = (m.offset.y + dz / TILE) % 1; } };
}

/* the street upside down */
export function makeMirror(renderer, scene, { size = 512, every = 1 } = {}) {
  const rt = new T.WebGLRenderTarget(size, size, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }), cam = new T.PerspectiveCamera(), flip = new T.Matrix4().makeScale(1, -1, 1), clear = new T.Color(); street.uMirror.value = rt.texture; let n = 0;
  const bias = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), handed = new T.Matrix4().makeScale(1, -1, 1);
  return { rt, draw(camera, hide) {
    if (n++ % every) return; camera.updateMatrixWorld();
    // mirror the camera under the road; a second flip in its own space keeps triangles the right way round
    cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false; cam.matrixWorld.copy(flip).multiply(camera.matrixWorld).multiply(handed); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.projectionMatrix.copy(camera.projectionMatrix); cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse); cam.far = camera.far; cam.near = camera.near;
    street.uMirrorPV.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const b = street.uBend.value, z = b.z, w = b.w, was = hide.map(o => o.visible), fog = scene.fog.density; b.z = -z; b.w = -w; for (const o of hide) o.visible = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); b.z = z; b.w = w; scene.fog.density = fog; hide.forEach((o, i) => { o.visible = was[i]; });
  }, dispose() { rt.dispose(); street.uWet.value = 0; } };
}

/* ---------- 3. buildings with rooms ---------- */
export function facadeMaterial(kind, aniso) {
  const wall = tex(kind === 1 ? 'concrete_wall_008' : kind === 2 ? 'precast_concrete_wall' : 'white_plaster_02', 'diff', aniso, true);
  const m = new T.MeshStandardMaterial({ color: [0x6a5a78, 0x586078, 0x74586a][kind], roughness: .85, metalness: 0, envMapIntensity: .4 });
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = sh => {
    bend(sh); Object.assign(sh.uniforms, { uDark: street.uDark, uFlash: street.uFlash, uDist: street.uDist, uLamp: street.uLamp, uVary: street.uVary, uWall: { value: wall }, uKind: { value: kind } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vCell;varying vec3 vW,vWN;flat varying float vSeed;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\nvCell=uv;vW=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);vSeed=fract(modelMatrix[3].x*.731+modelMatrix[3].y*3.17)*7.;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uWall;uniform float uDark,uFlash,uKind,uDist,uVary;varying vec2 vCell;varying vec3 vW,vWN;flat varying float vSeed;vec3 gRoom;float gGlass;
      float fh(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3))+vSeed)*43758.5453);}
      vec3 lamp(float h){return h<.62?vec3(1.,.7,.42):h<.76?vec3(1.,.5,.76):h<.9?vec3(.7,.68,1.):vec3(.5,1.,.84);}` + LAMPS)
      .replace('#include <map_fragment>', `
      vec3 n=normalize(vWN),up=vec3(0.,1.,0.);gRoom=vec3(0.);gGlass=0.;vec3 w3=texture2D(uWall,vCell*vec2(.55,.5)).rgb;diffuseColor.rgb*=w3*1.25;
      if(abs(n.y)<.5){vec3 t=cross(up,n),V=normalize(vW-cameraPosition);vec2 c=floor(vCell),f=fract(vCell);bool shop=c.y<.5;
        vec2 lo=shop?vec2(.06,.1):uKind>1.5?vec2(.07,.3):vec2(.17,.24),hi=shop?vec2(.94,.76):uKind>1.5?vec2(.93,.8):vec2(.83,.86),e=fwidth(vCell)*.8+.004;
        vec2 in2=smoothstep(lo-e,lo+e,f)*(1.-smoothstep(hi-e,hi+e,f));gGlass=in2.x*in2.y;
        // stains under sills, a string course at each floor, a deeper band over the shops
        diffuseColor.rgb*=1.-.4*smoothstep(.12,0.,abs(f.x-.5)-.3)*smoothstep(lo.y,0.,f.y);diffuseColor.rgb*=.7+.5*smoothstep(0.,.05,f.y);
        float frame=max(1.-smoothstep(.0,.028,abs(f.x-.5)),shop?0.:1.-smoothstep(.0,.02,abs(f.y-.58)));vec2 edge=smoothstep(vec2(.045),vec2(.02),min(f-lo,hi-f));frame=max(frame,max(edge.x,edge.y))*gGlass;
        vec3 d=vec3(dot(V,t)/4.2,dot(V,up)/3.6,-dot(V,n)/(shop?7.:3.6));vec3 p=vec3(f,0.),k=(step(0.,d)-p)/(d+sign(d)*1e-5+1e-6);float m=min(min(k.x,k.y),k.z);bool sideW=k.x<=k.y&&k.x<=k.z,flat_=!sideW&&k.y<=k.z,backW=!sideW&&!flat_;vec3 q=p+d*m;
        float h=fh(c),on=step(shop?.12:.6,h);float gone=smoothstep(-6.,6.,uDark-vW.z);on*=mix(1.,step(.965,h)*.5,gone);
        vec3 L=lamp(fh(c+9.1)),wallC=mix(vec3(.75,.66,.6),vec3(.6,.55,.75),fh(c+4.));
        float lit=flat_?(d.y>0.?1.5:.5):backW?.85:.6;lit*=.55+.45*q.y;                          // ceiling bright, floor dim
        if(backW){float s=step(q.y,.18+.34*fh(c+2.+floor(q.x*4.)))*step(.25,fh(c+5.+floor(q.x*4.)));wallC=mix(wallC,wallC*.22,s);if(shop){float sh=step(.5,fract(q.y*6.));wallC*=.7+.6*sh*fh(floor(vec2(q.x*14.,q.y*6.))+c);}}
        if(sideW){                                              // from the driver's seat you mostly see side walls: give them doors, shelves, pictures and falling light
          float s=floor(q.z*(shop?5.:3.)),u=fract(q.z*(shop?5.:3.)),hh=fh(c+vec2(s,11.));
          if(shop){float row=floor(q.y*4.),yy=fract(q.y*4.),bay=floor(q.z*3.),it=floor(q.z*46.),item=fh(vec2(it,row)+c),tall=.45+.3*fh(vec2(bay,row+5.)+c)+.12*item;   // shelves: rows of goods that keep to one height, a lit lip above each
            float goods=smoothstep(tall+.03,tall,yy)*step(.12,fract(q.z*46.));vec3 pc=mix(lamp(item),vec3(.8,.72,.7),.55)*(.35+.65*item);wallC=q.y<.86?mix(vec3(.2,.16,.2)*(1.+1.6*yy),pc,goods*.85)+step(.94,yy)*.5:wallC*1.1;wallC*=.35+.65*step(.05,fract(q.z*3.));}
          else{float pic=step(.25,u)*step(u,.75)*step(.42,q.y)*step(q.y,.76)*step(.4,hh);wallC=mix(wallC,lamp(hh)*.35,pic);wallC*=1.-.75*step(q.y,.3*hh+.1)*step(.2,hh);}
          lit*=1.25-.75*q.z;}
        lit*=1.15-.45*q.z;
        if(flat_&&d.y>0.)wallC+=smoothstep(.2,.05,length(q.xz-.5))*2.5;
        float curtain=shop?0.:step(.45,fh(c+7.))*smoothstep(.02,.0,min(f.x-lo.x-.16*fh(c+8.),hi.x-.17*fh(c+3.)-f.x));wallC=mix(wallC,vec3(.8,.7,.72)*(.7+.3*sin(f.x*120.)),curtain*.9);
        float far=smoothstep(45.,130.,length(vW-cameraPosition));vec3 room=mix(wallC*lit,vec3(.62),far);
        float fr=pow(1.-abs(dot(V,n)),3.);gRoom=(room*L*on*(shop?1.15:.95)*mix(mix(.5,1.35,fh(c+1.)),mix(.38,2.4,pow(fh(c+1.),2.2)),uVary)*(1.-fr*.55)+vec3(.022,.014,.04)*(1.-on)+vec3(.045,.025,.075)*mix(1.,.3,gone)*mix(1.,.25+1.1*fh(c+6.),uVary)*fr*(.25+.75*f.y*f.y)+uFlash*vec3(.5,.45,.75)*fr)*gGlass*(1.-frame*.92);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.01,.018),gGlass);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.025,.04),frame);
        if(shop)diffuseColor.rgb*=.6;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.12,gGlass);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=gRoom+diffuseColor.rgb*lampLight(vW,normalize(vWN));');
  };
  m.customProgramCacheKey = () => 'rooms'; return m;
}
// The pavement: lamplight from the same rule as the road, what the shop windows spill out, and slabs that dried at different speeds.
export const pavement = aniso => {
  const o = { map: tex('concrete_pavement', 'diff', aniso, true), normalMap: tex('concrete_pavement', 'nor', aniso), roughness: .42, color: 0x8078a0, envMapIntensity: .5 }; for (const k of ['map', 'normalMap']) o[k].repeat.set(1.4, 192);
  const m = new T.MeshStandardMaterial(o); m.onBeforeCompile = sh => {
    bend(sh); for (const k of ['uDist', 'uDark', 'uLamp']) sh.uniforms[k] = street[k];
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlat;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvFlat=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vFlat;uniform float uDist,uDark;float ph(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}` + LAMPS)
      .replace('#include <map_fragment>', '#include <map_fragment>\nvec2 sl=vec2(vFlat.x,vFlat.z-uDist);float slab=ph(floor(sl/vec2(1.2,1.25)));diffuseColor.rgb*=.86+.2*slab;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.42,.48,slab);')
      .replace('#include <opaque_fragment>', `float bay=ph(vec2(floor(sl.y/4.2),step(0.,sl.x))),shut=smoothstep(-6.,6.,uDark-vFlat.z);
      outgoingLight+=diffuseColor.rgb*(.5*lampLight(vFlat,normalize(vec3(0.,1.,0.)+inverseTransformDirection(normal-nonPerturbedNormal,viewMatrix)))+min(uLamp,1.)*(1.-shut)*mix(vec3(7.,4.2,2.6),vec3(5.5,2.6,4.6),bay)*bay*bay*exp(-(10.5-abs(vFlat.x))*.75));
      #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'wetpavement'; return m; };
