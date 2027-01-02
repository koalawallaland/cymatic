import * as T from 'three';
import {loadKTModel} from './rig-lab/kt-model.js?v=arms1';
import {createKoalaRig} from '../mall-world/review-engine/dream-models.js?v=live5';
import {createTracking} from './tracking.js?v=2';
import {HANDS} from '../mall-world/review-engine/kt-springs.js?v=2';
import {createArmFilter, ktArms} from './arm-solver.js?v=1';
import {poseAt, lengthOf} from './arm-poses.js?v=1';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// KT's paint shares a texture atlas. Mask the olive cloth, copper strands and
// blue irises separately, in rest coordinates so the colours follow the rig.
function ktPalette(rig) {
  const uniforms = {};
  const controls = [['Hair','#ac745e'], ['Eyes','#70cdf0'], ['Jacket','#676a52']].map(([name,initial]) => {
    const u = uniforms['studio'+name] = {value:new T.Vector4(0,0,0,0)};
    return {name, initial, set(hex) {
      const c = new T.Color(hex);
      u.value.set(c.r,c.g,c.b,hex === initial ? 0 : 1);
    }};
  });
  rig.root.traverse(o => {
    const m = o.material;
    if (!o.isSkinnedMesh || !m?.isMeshToonMaterial || !m.map) return;
    const part = m.name;
    m.customProgramCacheKey = () => 'studio-' + part;
    m.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = 'varying vec3 studioRest;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nstudioRest = position;');
      const masks = part === 'M_KT_FaceParts' ? `
        float iris = smoothstep(.01,.07,c.b-c.r);
        diffuseColor.rgb = mix(c, studioEyes.rgb * lum / .31 + vec3(max(0.,lum-.36)), iris*studioEyes.a);
      ` : part === 'M_KT_Zip' ? `
        diffuseColor.rgb = mix(c, studioJacket.rgb * lum / .08, studioJacket.a);
      ` : `
        vec3 p = studioRest;
        float warm = c.r/max(.001,c.g);
        float cloth = (1.-smoothstep(1.04,1.35,warm))*smoothstep(.001,.018,c.g-c.b)
                      * smoothstep(.67,.76,p.y)*(1.-smoothstep(1.60,1.68,p.y));
        float face = (1.-smoothstep(.062,.078,abs(p.x)))*smoothstep(1.65,1.67,p.y)
                     *(1.-smoothstep(1.78,1.81,p.y))*smoothstep(.01,.025,p.z);
        // The fringe overlaps the brow in the painted atlas.
        vec2 brow = vec2(p.x,p.y-1.728);
        float scalp = .0825*sqrt(max(.02,1.-dot(brow*brow,vec2(147.,50.))));
        face *= 1.-smoothstep(scalp+.006,scalp+.013,p.z)*smoothstep(1.72,1.735,p.y);
        float hair = smoothstep(1.58,2.05,warm)*(1.-smoothstep(.29,.43,c.g))
                     *smoothstep(.91,1.03,p.y)*(1.-face);
        diffuseColor.rgb = mix(c,studioJacket.rgb*lum/.08,cloth*studioJacket.a);
        diffuseColor.rgb = mix(diffuseColor.rgb,studioHair.rgb*lum/.125,hair*studioHair.a);
      `;
      shader.fragmentShader = 'uniform vec4 studioHair, studioEyes, studioJacket; varying vec3 studioRest;\n'
        + shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          { vec3 c = diffuseColor.rgb; float lum = dot(c,vec3(.213,.715,.072)); ${masks} }`);
    };
  });
  return controls;
}

function materialPalette(root, koala) {
  const seen = new Set(), controls = new Map();
  const names = {a99a90:'Fur', f7e8d5:'Belly', efaea7:'Ears', '6b3d24':'Eyes', '4f3530':'Nose'};
  root.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [o.material].flat()) {
      if (!m?.color || seen.has(m) || m.isOutline) continue;
      seen.add(m);
      const hex = m.color.getHexString();
      const name = koala ? names[hex] : m.name || 'Material '+(controls.size+1);
      if (!name) continue;
      // The loader may clone one material for every mesh that uses it.
      const key = name+'#'+hex;
      if (!controls.has(key)) {
        const colors = [];
        controls.set(key,{name,initial:'#'+hex,colors,set:value=>colors.forEach(c=>c.set(value))});
      }
      controls.get(key).colors.push(m.color);
    }
  });
  return [...controls.values()];
}

export function createStage(onFailure) {
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
  const scene = new T.Scene(), camera = new T.OrthographicCamera();
  renderer.setClearColor(0,0);
  scene.add(new T.HemisphereLight(0xffeaff,0xaca0bd,2.15));
  for (const [color,power,x,y,z] of [[0xfff1ea,2.15,2,3,4],[0xd9d8ff,1.15,-3,1.5,1],[0xffd1ed,1.2,-2,2,-3]]) {
    const key = new T.DirectionalLight(color,power);
    key.position.set(x,y,z);
    scene.add(key);
  }

  let current, framing = 'fullBody', last = 0, visible = false, pending = 0;
  const rigs = new Map();
  const filter = createArmFilter();
  let arms = null, rehearsal = null;   // arms: this frame's answer from the filter
  // ?rehearse=wave-left plays a review pose (arm-poses.js lists them); &at=900 holds that moment.
  const review = new URLSearchParams(location.search);
  if (lengthOf(review.get('rehearse'))) rehearsal = {name:review.get('rehearse'), at:review.has('at') ? +review.get('at') || 0 : undefined};
  const tracking = createTracking((state, message) => {
    const on = !['off','error'].includes(state);
    $('trackFace').textContent = on ? 'Stop tracking' : 'Start face tracking';
    $('trackFace').setAttribute('aria-pressed',String(on));
    $('recenter').disabled = !on || state === 'starting';
    $('faceState').textContent = message;
    $('faceState').dataset.state = state;
  }, undefined, {onArms(message, state) {
    $('armState').textContent = message;
    if (state === 'error') $('trackArms').checked = false;
  }});
  $('trackArms').checked = false;
  $('trackArms').onchange = () => tracking.setArms($('trackArms').checked);
  $('trackFace').onclick = () => tracking.active ? tracking.stop() : tracking.start();
  $('recenter').onclick = () => tracking.recenter();
  renderer.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    if (visible) onFailure();
  });

  function palette() {
    const panel = $('colors');
    panel.replaceChildren();
    for (const entry of current.palette) {
      const label = document.createElement('label'), input = document.createElement('input');
      input.type = 'color';
      input.value = entry.value ?? entry.initial;
      input.oninput = () => {entry.value = input.value; entry.set(input.value);};
      label.append(input,document.createTextNode(entry.name));
      panel.append(label);
    }
  }
  $('resetLook').onclick = () => {
    for (const item of current.palette) {
      item.value = item.initial;
      item.set(item.initial);
    }
    if (current.mic) current.mic.visible = $('headset').checked = true;
    palette();
  };
  $('headset').onchange = () => {current.mic.visible = $('headset').checked;};
  const shots = ['fullBody', 'waistUp', 'closeUp'];
  for (const id of shots) {
    $(id).onclick = () => {
      framing = id;
      for (const name of shots) $(name).setAttribute('aria-pressed', String(name === id));
    };
  }

  function label() {
    $('sourceLabel').textContent = $('rigChoice').selectedOptions[0].textContent;
  }
  async function select(key, file) {
    const token = ++pending;
    $('rigNote').textContent = 'Loading avatar…';
    try {
      let next = rigs.get(key);
      if (file) {
        const {loadVRM} = await import('./vrm-avatar.js?v=2');
        next = await loadVRM(file);
        if (token !== pending) { next.dispose(); return; }
        next.palette = materialPalette(next.root,false);
        $('vrmChoice').hidden = false;
      } else if (!next && key === 'kt') {
        next = await loadKTModel(undefined,{desk:false});
        next.palette = ktPalette(next);
        next.solver = ktArms(next,HANDS);
      } else if (!next && key === 'koala') {
        next = createKoalaRig();
        next.height = 1.08;
        next.faceY = .65;
        next.palette = materialPalette(next.root,true);
      }
      if (token !== pending) return;
      if (current) scene.remove(current.root);
      if (file) rigs.get('vrm')?.dispose();
      rigs.set(key,next);
      current = next;
      current.key = key;
      filter.reset();
      scene.add(next.root);
      $('rigChoice').value = key;
      $('ktExtras').hidden = key !== 'kt';
      if (!next.solver && $('trackArms').checked) { $('trackArms').checked = false; tracking.setArms(false); }
      $('trackArms').disabled = !next.solver;
      $('trackArms').parentNode.title = next.solver ? '' : 'This avatar has no arms to move yet.';
      $('rigNote').textContent = key === 'vrm' ? 'Expressions depend on your VRM rig.' : '';
      palette();
      if (visible) label();
    } catch (err) {
      if (token !== pending) return;
      if (!current) throw err;
      $('rigChoice').value = current.key;
      $('rigNote').textContent = err?.name === "AvatarError" ? err.message : file ? 'Couldn’t open this avatar. Choose a self-contained .vrm file.' : 'Couldn’t load that avatar. Try again.';
    }
  }
  $('rigChoice').onchange = e => select(e.target.value);
  $('vrmFile').onchange = e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) select('vrm',file);
  };

  function draw(ctx,t,w,h,zoom,offset,mirror) {
    const dt = Math.min(.1,Math.max(0,(t-last)/1000));
    last = t;
    const pose = tracking.pose(t);
    const seen = rehearsal ? poseAt(rehearsal.name,rehearsal.at ?? (t-(rehearsal.from ??= t)) % (lengthOf(rehearsal.name)*1000)) : tracking.arms?.(t);
    arms = filter.update(seen,t);
    if (current.solver && (seen || arms.L || arms.R || current.posed)) {
      current.posed = !!(arms.L || arms.R);
      pose.arms = () => current.solver.apply(arms);
    }
    const koala = current.key === 'koala';
    if (koala && !tracking.active) current.idle(t/1000,calm.matches);
    else {
      if (koala) current.root.position.y = .06;
      current.update(pose,dt);
    }
    const height = current.height, aspect = w/h;
    const close = framing === 'closeUp';
    const span = height * (close ? (koala ? .84 : .32) : 1.10);
    const width = koala ? (close ? .49 : 1.03) : (close ? .21 : .52);
    let half = Math.max(span,height*width/aspect)/zoom/2;
    let focus = close ? current.faceY - (koala ? 0 : height*.04) : Math.max(height*.5,height-half*.94);
    if (framing === 'waistUp') {
      // Compose from rest dimensions so a raised hand never pumps the camera.
      // Wide heads need extra cheek space. Preserve the top edge in portrait.
      const crown = T.MathUtils.clamp(1 - current.faceY / height, .08, .42);
      const vertical = Math.max(.62, crown * 2.25 + .20);
      const horizontal = koala ? 1.03 : Math.max(.69, crown * 2.55);
      const spanAtRest = height * Math.max(vertical, horizontal / aspect);
      const center = height - .42 * spanAtRest;
      half = spanAtRest / (2 * zoom);
      focus = center + (current.faceY - center) * (1 - 1 / zoom);
    }
    camera.position.set(0,focus,height*3);
    Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half,near:.001,far:height*8});
    camera.updateProjectionMatrix();
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w,h,false);
    renderer.render(scene,camera);
    ctx.save();
    ctx.translate(w*(.5+offset),0);
    if (mirror) ctx.scale(-1,1);
    ctx.drawImage(renderer.domElement,-w/2,0);
    ctx.restore();
  }
  return {
    async init(){ await select('kt'); },
    show(){ visible = true; label(); if (renderer.getContext().isContextLost()) onFailure(); },
    hide(){ visible = false; $('trackArms').checked = false; tracking.setArms(false); if (tracking.active) tracking.stop(); },
    draw,
    // For review: play a rehearsal pose, or hold one moment of it (at, in ms). Null goes back to the camera.
    rehearse(name,at){ rehearsal = name ? {name,at} : null; if (at !== undefined) filter.reset(); },
    get arms(){ return arms; }, get rig(){ return current; }, get camera(){ return camera; },
    // What the framing may rely on: resting size, and how far a hand can get from the middle.
    bounds(){ const a = current.solver && Object.values(current.solver.arms); return {height:current.height,faceY:current.faceY,reach:a?.length ? Math.max(...a.map(k => Math.abs(k.S.x)+k.length+k.handLen)) : 0}; }
  };
}
