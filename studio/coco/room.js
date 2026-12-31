import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {VRMLoaderPlugin,VRMUtils} from '../../studio-room/vendor/three-vrm.module.min.js';
// Motion modules from Claude's Studio work at 7257dcc5. Kept local until the shared player ships.
import {createTracking} from './motion/tracking.js';
import {vrmArms,createArmFilter} from './motion/arm-solver.js';
import {poseAt} from './motion/arm-poses.js';

export async function mount(bytes){
  const $=id=>document.getElementById(id);
  const loader=new GLTFLoader();
  loader.register(parser=>new VRMLoaderPlugin(parser));
  const vrm=(await loader.parseAsync(bytes,'')).userData.vrm;
  const bone=name=>vrm.humanoid.getNormalizedBoneNode(name);
  const canvas=$('stage'),scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,8);
  scene.add(vrm.scene,new T.HemisphereLight(0xfff3ff,0xffdada,1.72));
  vrm.scene.traverse(o=>{if(o.isMesh)o.frustumCulled=false});
  for(const [color,power,x,y,z] of [[0xffefe6,2.25,-2,3,4],[0xd9d8ff,.95,3,1,2],[0xffccdf,3,-2,2,-3]]){
    const light=new T.DirectionalLight(color,power);
    light.position.set(x,y,z);scene.add(light);
  }
  const listeners=new AbortController();
  const on=(el,kind,fn)=>el.addEventListener(kind,fn,{signal:listeners.signal});
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let angle=0,target=0,full=false,grab=null,loop=0,last=performance.now();
  let waveAt=still?-1e4:last-750,winkAt=-1e4,nodAt=-1e4;
  bone('leftUpperArm').rotation.z=-1.22;
  bone('rightUpperArm').rotation.z=1.22;
  const solver=vrmArms(vrm.scene,bone,{faceY:1.02,height:1.46});
  const filter=createArmFilter();
  let hands=false,peaceAt=-1e4;
  function setHands(on){
    hands=on;
    $('hands').setAttribute('aria-pressed',String(on));
    $('hands').textContent=on?'Stop hands':'Track hands';
    if(!on)filter.reset();
  }
  const tracker=createTracking((state,text)=>{
    $('message').textContent=text;
    $('camera').textContent=tracker.active?'Stop camera':'Start face tracking';
    $('center').hidden=$('hands').hidden=!tracker.active;
    if(!tracker.active){setHands(false);tracker.setArms(false)}
  },undefined,{onArms(text,state){
    if(state==='error')setHands(false);
    $('handsInfo').textContent=text;
  }});
  on($('hands'),'click',()=>{setHands(!hands);tracker.setArms(hands)});
  on($('peace'),'click',()=>{peaceAt=performance.now();waveAt=-1e4});
  const resize=()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    const aspect=w/h,span=Math.max((full?1.57:1.00)/(1-64/Math.max(h,160)),(full?1.19:1.04)/aspect);
    const center=full?.744:.997;
    const dy=span*25/h;
    camera.position.set(0,center+dy,3);
    Object.assign(camera,{top:span/2,bottom:-span/2,left:-span*aspect/2,right:span*aspect/2});
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    $('frame').textContent=full?'Close up':'Full body';
  };
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  on(canvas,'pointerdown',e=>{canvas.setPointerCapture(e.pointerId);grab=[e.clientX,target]});
  on(canvas,'pointermove',e=>{if(grab)target=grab[1]+(e.clientX-grab[0])*5/canvas.clientWidth});
  on(canvas,'lostpointercapture',()=>grab=null);
  on($('reset'),'click',()=>{target=0;angle=Math.atan2(Math.sin(angle),Math.cos(angle))});
  on($('frame'),'click',()=>{full=!full;resize()});
  on($('camera'),'click',()=>tracker.active?tracker.stop():tracker.start());
  on($('center'),'click',()=>tracker.recenter());
  on(document,'visibilitychange',()=>{if(document.hidden)tracker.stop()});
  on(canvas,'webglcontextlost',()=>{tracker.stop();$('message').textContent='3D paused. Lock and reopen to restart.'});
  on($('wave'),'click',()=>{waveAt=performance.now();peaceAt=-1e4});
  on($('wink'),'click',()=>winkAt=performance.now());
  on($('nod'),'click',()=>nodAt=performance.now());
  const smooth=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t)};
  function draw(now){
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
    const t=now*.001,w=(now-waveAt)*.001,n=(now-nodAt)*.001;
    const wave=smooth(w*2.8)*smooth((2.2-w)*2.8);
    const nod=n>0&&n<1.2?Math.sin(n*9)*Math.sin(n*Math.PI/1.2):0;
    const wink=smooth((now-winkAt)/110)*smooth((670-now+winkAt)/180);
    const p=tracker.pose(now),idle=tracker.active||still?0:1;
    angle+=(target-angle)*(still?1:1-Math.exp(-12*dt));vrm.scene.rotation.y=angle;
    bone('spine').rotation.set(0,p.yaw*.14,-p.roll*.09-.12*p.leanX);
    bone('head').rotation.set(-p.pitch+.22*nod,p.yaw*.86+.08*idle*Math.sin(t*1.45),-p.roll-.15*wave+.04*idle*Math.cos(t*1.45)+nod*.27-.15*wink,'YXZ');
    const peace=(now-peaceAt)/1000;
    const arms=filter.update(hands?tracker.arms(now):null,now);
    if(wave>0){
      const palm=poseAt("wave-right",w*1000).R;
      palm.wrist=[-.59,.24,.54]; palm.weight=wave; arms.R=palm;
    }
    if(peace>=0 && peace<2.3){
      const sign=poseAt('peace',peace*1000).R;
      sign.wrist=[-.58,.24,.56];
      sign.weight=smooth(peace*3)*smooth((2.3-peace)*3);
      arms.R=sign;
    }
    solver.apply(arms);
    if(wave>0){
      bone('rightUpperArm').rotation.set(0,.59*wave,1.22-1.19*wave,'ZYX');
      bone('rightLowerArm').rotation.set(-1.41*wave,0,(-1.24+.12*Math.sin(10*w))*wave,'ZXY');
      bone('rightHand').rotation.set(0,.29*wave*Math.sin(w*10),0);
    }
    const blink=idle*Math.max(0,1-Math.abs(t%4.6-4.35)/.11);
    const mouth=tracker.active?p.jaw:.21+.40*wave+.21*wink;
    for(const [id,value] of Object.entries({blinkLeft:Math.max(blink,p.blinkL,wink),blinkRight:Math.max(blink,p.blinkR),aa:mouth,ee:p.wide*.5,ou:p.pucker*.65,happy:Math.max(wink*.6,p.smile)}))vrm.expressionManager.setValue(id,value);
    vrm.lookAt.yaw=p.gazeX*22;vrm.lookAt.pitch=-p.gazeY*19;
    vrm.update(dt);
    renderer.render(scene,camera);
    loop=requestAnimationFrame(draw);
  }
  draw(last);
  return ()=>{
    cancelAnimationFrame(loop);tracker.stop();listeners.abort();observer.disconnect();
    VRMUtils.deepDispose(vrm.scene);renderer.clear();renderer.dispose();
    canvas.replaceWith(canvas.cloneNode(false));
  };
}
