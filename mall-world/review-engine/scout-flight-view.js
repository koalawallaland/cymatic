import {loadScout,disposeScout} from './scout-model.js?v=1';

// A small 3D arcade view of the existing survey, not a second set of flight rules.
export async function createScoutFlightView(host,isCurrent) {
  const T=await import('three');
  if(!isCurrent())return null;
  const scout=await loadScout(T,.84);
  if(!isCurrent()){disposeScout(scout);return null;}
  let renderer;
  try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});}
  catch(e){disposeScout(scout);throw e;}
  const scene=new T.Scene();
  scene.background=new T.Color('#534961');
  scene.fog=new T.FogExp2('#60546a',.052);
  const camera=new T.PerspectiveCamera(39,1,.05,75);
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.domElement.setAttribute('aria-hidden','true');
  host.replaceChildren(renderer.domElement);host.hidden=false;host.dataset.scoutModel='meshy';
  scene.add(new T.HemisphereLight('#f1dcff','#565271',2.55));
  const sunset=new T.DirectionalLight('#ffe4cd',2.25);sunset.position.set(3,9,7);scene.add(sunset);
  const geos=new Set(),mats=new Map();
  const material=(color,lit=false)=>{
    const id=color+lit;if(!mats.has(id))mats.set(id,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:.88}));
    return mats.get(id);
  };
  const mesh=(geometry,mat,x,y,z)=>{
    const item=new T.Mesh(geometry,mat);geos.add(geometry);item.position.set(x,y,z);scene.add(item);return item;
  };
  const box=(x,y,z,w,h,d,color,lit=false)=>mesh(new T.BoxGeometry(w,h,d),material(color,lit),x,y,z);
  const ground=(x,z,y,w,d,color)=>box(x,y-.04,z,w,.08,d,color);
  ground(0,0,-.18,38,32,'#3e3a50');
  ground(0,-1.75,-.055,27,2.55,'#29283a');
  ground(0,-.15,.00,26,.65,'#99928e');
  ground(0,-3.40,.00,26,.65,'#ab9893');
  ground(3.4,0,-.041,2.7,20,'#29283a');
  for(let x=-12;x<12;x+=1.45)ground(x,-1.72,-.005,.54,.038,'#cbb5a1');
  const block=(x,z,w,d,h,color)=>{
    box(x,h/2,z,w,h,d,color);
    box(x,h+.04,z,w+.13,.13,d+.13,'#817186');
    for(let row=.53;row<h-.20;row+=.61){
      for(let col=-w/2+.30,i=0;col<w/2-.22;col+=.52,i++){
        box(x+col,row,z+d/2+.02,.24,.22,.042,i%3===1?'#eac695':'#4a415e',i%3===1);
      }
    }
  };
  block(-5.6,-5.03,3.4,1.9,2.7,'#a58c9c');
  block(-1.95,-5.21,2.6,2.05,1.7,'#a48489');
  block(.72,-5.13,2.15,1.6,2.15,'#b193a9');
  block(6.05,-5.25,2.1,1.9,2.6,'#806b91');
  block(8.85,-5.37,2.8,2.3,3.25,'#6f6788');
  block(-5.4,1.26,3.2,1.7,1.8,'#9b879a');
  const sx=-1.7,sz=2.55,tx=1.7,tz=-.85;
  box(sx,1.0,5.46,5.2,2.0,2.9,'#b2a0a3');
  box(sx,1.81,3.56,2.5,.14,2.22,'#ded0ba');
  for(const x of [sx-1.18,sx+1.18]){
    box(x,2.10,3.55,.085,.50,2.22,'#d1b7a7');
    for(let z=2.6;z<4.55;z+=.40)box(x,2.06,z,.046,.43,.045,'#665473');
  }
  box(sx,2.12,2.46,2.44,.10,.075,'#d1b7a7');
  box(sx,2.29,4.01,1.52,.80,.12,'#59435b');
  box(sx,2.31,3.93,1.24,.65,.04,'#c69884',true);
  const pad=mesh(new T.RingGeometry(.38,.43,40),material('#dcc7a5',true),sx,1.892,sz+.2);pad.rotation.x=-Math.PI/2;
  const marker=mesh(new T.RingGeometry(.44,.53,36),material('#e6c8fa',true),tx,.02,tz);marker.rotation.x=-Math.PI/2;
  const pin=mesh(new T.OctahedronGeometry(.22),material('#fbcaff',true),tx,.75,tz);
  scene.add(scout);
  scout.position.set(sx,1.89,sz+.2);
  const target=scout.position.clone(),look=new T.Vector3(sx,.9,.3),eye=new T.Vector3(3.7,6.4,8.2);
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let aim=.25,bank=0,frame,scanned=false,settle=0,last=null;
  function size(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  const observer=new ResizeObserver(size);observer.observe(host);size();
  function draw(now){
    const f=reduce?1:1-Math.exp(-Math.min(.05,last===null?.016:(now-last)/1000)*9);
    last=now;scout.position.lerp(target,f);
    const a=Math.atan2(Math.sin(aim-scout.rotation.y),Math.cos(aim-scout.rotation.y));
    scout.rotation.y+=a*f;scout.rotation.z+=(bank-scout.rotation.z)*f;
    bank*=.89;pin.position.y=.66+(reduce?0:.10*Math.sin(now/720));
    pin.rotation.y=reduce?.5:now/900;
    const x=scout.position.x,z=scout.position.z;
    eye.lerp(new T.Vector3(x+3.65,5.55,z+5.55),f*.60);
    look.lerp(new T.Vector3(x+.12,.88,z-1.18),f*.71);
    camera.position.copy(eye);camera.lookAt(look);
    pin.visible=!scanned;marker.visible=true;
    renderer.render(scene,camera);frame=requestAnimationFrame(draw);
  }
  frame=requestAnimationFrame(draw);
  return { update(s){
    const x=(s.x-2)*1.7,z=(s.z-1.5)*1.7;
    const dx=x-target.x,dz=z-target.z;
    if(Math.abs(dx)+Math.abs(dz)>.31){
      aim=Math.atan2(dx,dz);bank=Math.max(-.21,Math.min(.21,-dx*.12));
    }
    target.set(x,s.phase==='flying'?2.85:1.89,z+(s.phase==='flying'?0:.20));
    scanned=s.scan;
  }, destroy(){
    cancelAnimationFrame(frame);observer.disconnect();disposeScout(scout);
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());renderer.dispose();renderer.forceContextLoss?.();
    host.replaceChildren();host.hidden=true;delete host.dataset.scoutModel;
  }};
}
