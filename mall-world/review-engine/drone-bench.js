// Civilian scout assembly, a virtual game kit. No powered assembly or flight here.
const groups = [
  ['Mechanical tray', ['Airframe','Motor set ×4','Propeller set ×4']],
  ['Electronics recycling box', ['ESC','Flight controller','IMU','Battery module']],
  ['Optics and radio tray', ['Radio module','Camera module','GNSS receiver']]
];
const kit = [
  ['Airframe','Build mat',0, 'The frame holds the four arms square and gives every part a fixed place. Find the two marks for the nose.'],
  ['Motor set ×4','Arm ends',0, 'Motors spin the rotors. Four individually controlled motors let a quad tilt and turn.'],
  ['ESC','Lower deck',1, 'The electronic speed controller translates flight-controller commands into changes in motor speed. It is not the flight controller.'],
  ['Flight controller','Center deck',0,'The flight controller compares what you ask the aircraft to do with what it senses, then adjusts the motors. Its idea of “forward” has to match the frame.'],
  ['IMU','Sensor shelf',2,'The inertial measurement unit senses changes in rotation and acceleration. Many real flight controllers have one built in; this fictional kit shows it separately.'],
  ['Radio module','Tail rail',1,'The radio carries pilot commands and basic status. Think of it as the link to the pilot, not the brain doing the balancing.'],
  ['Camera module','Nose mount',0,'The camera is the scout’s eye. It shows the pilot what is ahead, but it does not keep the craft level.'],
  ['GNSS receiver','Top shelf',3,'Satellite navigation provides outdoor position information. The IMU still senses motion, and a basic manually flown quad does not need satellite navigation.'],
  ['Battery module','Battery saddle',0,'The battery stores energy. Weight distribution matters, so this virtual pack sits near the center. The game’s test is unpowered.'],
  ['Propeller set ×4','Rotor hubs',0,'Propellers turn rotation into thrust. Opposing rotor directions help balance twist. These virtual props are mounted last; the bench never spins them.']
];
export const DRONE_BENCH_KEY = 'mw-drone-workbench-v1';
export const DRONE_BENCH_PARTS = kit.map(([name])=>name);
const labels=['↑ Toward nose','→ Toward right','↓ Toward tail','← Toward left'];
function prefix(raw) {
 const kept=[];
 for(const [id] of kit){if(!Array.isArray(raw)||raw[kept.length]!==id)break;kept.push(id);}
 return kept;
}
export function createDroneBenchState(raw={}){
 return {
  opened:groups.map(([name])=>name).filter(n=>Array.isArray(raw?.opened)&&raw.opened.includes(n)),
  manual:raw?.manual===true,
  seated:prefix(raw?.seated),
  checked:raw?.checked===true&&prefix(raw?.seated).length===kit.length
 };
}
// Selection, angle, and slot are deliberately separate. Wrong fits never spend a module.
export function testDroneFit(state, available, selected, turn, slot) {
 const next=kit[state.seated.length];if(!next)return 'All modules are seated.';
 if(!state.manual)return 'Read the assembly card first.';
 if(!selected||!available.includes(selected))return 'Open a recovered box and pick up a part.';
 if(!groups.some(([name,parts])=>state.opened.includes(name)&&parts.includes(selected)))return 'Open the recovered container first.';
 if(next[0]!==selected)return 'Set that part aside. The card is asking for '+next[0]+'.';
 if(next[1]!==slot)return 'That mount doesn’t fit. The card shows the '+next[1]+'.';
 if(next[2]!==turn)return 'Rotate the part until its marker matches the card.';
 return '';
}
// The walkthrough names one next tap. Pure, so the desk text, the glow and the tests read one answer.
export function droneBenchNext({state,available=[],picked='',turn=0,slot='',fastening=false,secured=0}){
 const next=kit[state.seated.length], kitIndex=state.seated.length;
 if(state.checked)return {text:'Done. Every motor hums. Close the bench.',target:'done'};
 if(!next)return {text:'Tap Run unpowered fit check.',target:'check'};
 if(fastening)return {text:'Tap Turn driver to secure motor mount '+Math.min(4,secured+1)+' of 4.',target:'driver'};
 if(!available.includes(next[0]))return {text:'The '+next[0]+' is not on the desk. Recover its box on Boba’s walk, or retrieve it from storage.',target:'none'};
 if(!state.manual)return {text:'Open the assembly card.',target:'card'};
 const g=groups.findIndex(([,parts])=>parts.includes(next[0]));
 if(!state.opened.includes(groups[g][0]))return {text:'Tap the '+groups[g][0]+' to lay out its parts.',target:'box:'+g};
 if(picked!==next[0])return {text:'Pick up the '+next[0]+'.',target:'part:'+kitIndex};
 if(slot!==next[1])return {text:'Choose '+next[1]+' in the Mount menu.',target:'slot'};
 if(turn!==next[2])return {text:'Tap Rotate until the marker reads '+labels[next[2]]+'.',target:'rotate'};
 return {text:'Tap Dry fit.',target:'dry'};
}
// Auto-build: does every step the card asks for with the parts on the desk. Pure, so tests and the button share it.
export function autoBuildDroneBench(raw, available=[]){
 const state=createDroneBenchState(raw);state.manual=true;
 for(const [name,parts] of groups)if(!state.opened.includes(name)&&parts.some(p=>available.includes(p)))state.opened.push(name);
 const steps=[];
 while(state.seated.length<kit.length){const [part]=kit[state.seated.length];if(!available.includes(part))return {state,steps,missing:part};state.seated.push(part);steps.push(part);}
 return {state,steps,missing:''};
}
const layout= [
 [0,0,0],[0,.2,0],[0,.17,.02],[0,.33,.02],[-.43,.34,.22],
 [0,.32,.68],[0,.22,-.8],[.41,.42,.22],[0,.32,.37],[0,.46,0]
];
const pad=[[-1.38,-1.08],[1.38,-1.08],[-1.38,1.08],[1.38,1.08]];
const boxPoints=[[-3.7,-1.25],[-3.7,.04],[-3.7,1.33]];
const trayPoints=[[2.65,-1.5],[3.77,-1.5],[2.65,-.83],[3.77,-.83],[2.65,-.16],[3.77,-.16],[2.65,.51],[3.77,.51],[2.65,1.18],[3.77,1.18]];
const styles = '.drone-bench{border:1px solid #817097;border-radius:14px;padding:clamp(10px,3vw,17px);background:#191523;color:#f8edf5;display:grid;gap:10px}.drone-bench p{margin:0}.drone-bench h3,.drone-bench h4{margin:0}.drone-bench .db-label{font:700 11px ui-monospace,monospace;letter-spacing:.12em;color:#e9c5ef}.drone-bench .db-view{position:relative;height:clamp(175px,41vw,340px);border:1px solid #68577a;border-radius:9px;overflow:hidden;background:#2e2938;display:grid;place-items:center;color:#e8d9ec;font-size:12px}.drone-bench canvas{position:absolute!important;inset:0!important;display:block;width:100%;height:100%;touch-action:pan-y}.drone-bench .db-floor-label{position:absolute;bottom:6px;left:8px;z-index:1;pointer-events:none;background:#1e1923db;color:#fbebfc;border-radius:4px;padding:3px 6px;font:10px ui-monospace,monospace}.drone-bench .db-nudge{display:grid;gap:3px;border-left:2px solid #d8ed87;padding:6px 8px;background:#262332}.drone-bench .db-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.drone-bench .db-row button,.drone-bench select{font:12px system-ui;border-radius:7px;color:#fff0fa;background:#332b41;border:1px solid #8c7499;min-height:44px;padding:6px 9px;touch-action:manipulation}.drone-bench button[aria-pressed=true]{border-color:#dbf28e;background:#3a4533;color:#ebffc7}.drone-bench button:disabled{opacity:.62}.drone-bench :focus-visible{outline:2px solid #effba6;outline-offset:2px}.drone-bench .db-status{padding:8px;border-radius:6px;background:#2b2335;color:#f6d5f0;min-height:38px}.drone-bench .db-explainer{color:#f0d9f3;font-size:13px}.drone-bench progress{width:100%;accent-color:#d8ed87}.drone-bench details{border:1px solid #665470;border-radius:7px;padding:8px}.drone-bench details summary{cursor:pointer;color:#e9c7df}.drone-bench details p{margin-top:4px}.drone-bench .db-inspect{display:grid;gap:4px}.drone-bench [hidden]{display:none!important}.drone-bench .db-nextbar{position:sticky;top:var(--desk-head,76px);z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:7px 8px 7px 11px;border-radius:8px;background:#2f3a22;border:1px solid #d8ed87}.drone-bench .db-next{flex:1 1 12em;margin:0;color:#f2ffd6;font:600 14px/1.35 system-ui}.drone-bench .db-auto{min-height:44px;margin-left:auto;font:600 13px system-ui;border-radius:8px;color:#fff0fa;background:#332b41;border:1px solid #8c7499;padding:8px 14px;touch-action:manipulation}.drone-bench .db-auto:disabled{opacity:.6}.drone-bench .db-glow{scroll-margin-top:64px;outline:2px solid #d8ed87;outline-offset:2px;animation:db-glow 1.4s ease-in-out infinite}@keyframes db-glow{50%{box-shadow:0 0 0 5px #d8ed8755}}@media (prefers-reduced-motion:reduce){.drone-bench .db-glow{animation:none;box-shadow:0 0 0 3px #d8ed8766}}';
function makeView(host, T, hooks) {
 const scene=new T.Scene();
 scene.background=new T.Color('#272331');
 const cam=new T.OrthographicCamera(-5,5,2.5,-2.5,.05,60);
 cam.position.set(2.65,6.2,8.7);cam.lookAt(0,0,0);
 let renderer;
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});}
 catch{return null;}
 renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio||1));
 if(T.SRGBColorSpace)renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.domElement.setAttribute('aria-hidden','true');
 host.prepend(renderer.domElement);host.querySelector('.db-loading').hidden=true;
 scene.add(new T.HemisphereLight('#d8d2ff','#47322d',2.7));
 const key=new T.DirectionalLight('#ffd8c6',2.1);key.position.set(-4,6,1);scene.add(key);
 const fill=new T.DirectionalLight('#b8beff',1.5);fill.position.set(6,3,-4);scene.add(fill);
 const materials=new Map(), geometries=new Set(), hits=new Map();
 const paint=(color,metal=0,rough=.55)=>{
  const id=[color,metal,rough].join('/');
  if(!materials.has(id))materials.set(id,new T.MeshStandardMaterial({color,metalness:metal,roughness:rough}));
  return materials.get(id);
 };
 const add=(p,geo,c,x,y,z,metal=0)=>{const m=new T.Mesh(geo,paint(c,metal));geometries.add(geo);p.add(m);m.position.set(x,y,z);return m;};
 const block=(p,x,y,z,w,h,d,c,metal=0)=>add(p,new T.BoxGeometry(w,h,d),c,x,y,z,metal);
 const cyl=(p,x,y,z,r,h,c,metal=0)=>add(p,new T.CylinderGeometry(r,r,h,18),c,x,y,z,metal);
 const o=(x=0,y=0,z=0,parent=scene)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const film='#add958', aluminum='#77869a', board='#2b7868', blk='#222c39', copper='#d8854e';
 const wood='#5b3b44', mat='#35404a';
 block(scene,0,-.17,0,9.5,.28,5.4,wood);
 block(scene,0,-.014,0,4.58,.05,4.42,mat);
 for(let x=-2;x<=2;x+=.25)block(scene,x,.015,0,.009,.006,4.1,x===0?'#809387':'#475762');
 for(let z=-2;z<=2;z+=.25)block(scene,0,.015,z,4.1,.006,.009,z===0?'#809387':'#475762');
 for(const x of [-2.16,2.16])for(const z of [-2.05,2.05])block(scene,x,.027,z,.16,.008,.035,film);
 const outline=o();
 for(const [x,z] of pad)cyl(outline,x,.021,z,.27,.015,'#7e8f81');
 block(outline,0,.021,0,1.39,.014,1.16,'#697b71');
 block(outline,0,.032,-1.83,.09,.018,.28,film);
 for(const [x,z] of trayPoints){
  block(scene,x,.008,z,.9,.055,.52,'#3e383f');
  block(scene,x,.038,z+.26,.83,.016,.019,'#9a7f88');
 }
 const cases=boxPoints.map(([x,z],i)=>{
  const c=o(x,0,z), lid=o(0,.23,-.51,c), tone=['#bd8a6f','#889987','#8b87ac'][i];
  block(c,0,.11,0,1.7,.19,1.02,'#312b36');
  block(c,0,.21,0,1.61,.05,.92,tone);
  block(c,0,.23,0,1.39,.025,.73,'#24262b');
  block(lid,0,0,.5,1.71,.12,1.02,tone);
  block(lid,-.38,.066,.5,.68,.009,.13,aluminum);
  block(lid,.4,.066,.5,.29,.01,.07,film);
  hits.set(c,()=>hooks.open(i));
  return {c,lid};
 });
 function shape(parent,i,assembled){
  const g=o(0,0,0,parent);
  if(i===0){
   block(g,0,.07,0,1.41,.12,1.25,blk,.38);
   block(g,0,.144,0,1.19,.04,1.04,'#374051',.35);
   for(const [x,z] of pad){
    const arm=block(g,x/1.96,.07,z/1.96,Math.hypot(x,z),.12,.22,'#242d37',.3);arm.rotation.y=-Math.atan2(z,x);
    cyl(g,x,.09,z,.25,.13,blk,.27);cyl(g,x,.159,z,.075,.008,aluminum,.42);
   }
   for(const x of [-.53,.53])for(const z of [-.44,.44])cyl(g,x,.169,z,.031,.009,aluminum,.53);
   block(g,0,.17,-.58,.24,.01,.044,film);
  }
  else if(i===1||i===9){
   const points=assembled?pad:[[-.34,-.16],[.34,-.16],[-.34,.16],[.34,.16]];
   for(const [x,z] of points){
    if(i===1){
     cyl(g,x,.068,z,.21,.137,aluminum,.69);cyl(g,x,.147,z,.17,.04,blk,.42);cyl(g,x,.188,z,.048,.09,copper,.54);
     for(let s=0;s<6;s++){const a=s*Math.PI/3;cyl(g,x+Math.cos(a)*.155,.169,z+Math.sin(a)*.155,.024,.012,copper,.32);}
    }else{
     cyl(g,x,.015,z,.11,.04,copper,.38);
     for(const side of [-1,1]){const m=block(g,x+side*.24,.023,z+side*.045,.42,.025,.101,'#272e39',.12);m.rotation.y=-.17;}
    }
   }
  }else if(i===2||i===3||i===4||i===5){
   const f=i===4?.67:i===5?.83:1;
   block(g,0,.026,0,.71*f,.045,.46*f,board,.24);
   block(g,-.04,.087,0,.28*f,.08,.24*f,blk,.14);
   for(let j=0;j<(i===4?3:5);j++){
    block(g,(-.26+j*.116)*f,.053,.173*f,.05*f,.026,.074,copper,.78);
    block(g,(-.26+j*.116)*f,.052,-.16*f,.047*f,.02,.03,aluminum,.44);
   }
   block(g,.18*f,.072,-.145*f,.106*f,.037,.075,film,.2);
   if(i===5)block(g,0,.062,.31,.45,.034,.12,blk);
  }else if(i===6){
   block(g,0,.15,0,.45,.28,.28,blk,.32);const l=cyl(g,0,.17,-.14,.112,.19,aluminum,.52);l.rotation.x=Math.PI/2;
   const glare=cyl(g,0,.17,-.244,.085,.02,'#435a88',.38);glare.rotation.x=Math.PI/2;
  }else if(i===7){
   block(g,0,.03,0,.42,.05,.40,board);block(g,0,.075,0,.33,.06,.32,'#d4c7b9',.18);block(g,0,.11,0,.16,.009,.16,copper,.3);
  }else if(i===8){
   block(g,0,.11,0,.73,.21,.48,'#4b4c67',.23);block(g,.13,.221,0,.29,.013,.39,'#a59ab8');
   block(g,-.35,.109,0,.09,.125,.195,'#d7964d',.18);
  }
  return g;
 }
 const ready=kit.map((_,i)=>{
  const [x,y,z]=layout[i], g=shape(scene,i,true);
  g.position.set(x,y+.035,z);g.visible=false;return g;
 });
 const tray=kit.map((_,i)=>{
  const [x,z]=trayPoints[i], st=o(x,.043,z);const g=shape(st,i,false);
  g.scale.setScalar(i===0?.21:i===1?.52:.73);st.visible=false;hits.set(st,()=>hooks.select(i));return st;
 });
 const work=o(0,.25,.05);const ghost=kit.map((_,i)=>{const g=shape(work,i,false);g.scale.setScalar(i===0?.61:i===1?.8:1);g.visible=false;return g;});
 const mounts=kit.map((_,i)=>{
  const [x,,z]=layout[i], n=o(x,.022,z);
  const ring=add(n,new T.TorusGeometry(i===0?.96:i===1||i===9?.54:.31,.029,8,38),'#c9e975',0,i===0?.03:.37,0);ring.rotation.x=-Math.PI/2;
  if(i===1||i===9){ring.visible=false;for(const [u,v] of pad){const q=add(n,new T.TorusGeometry(.28,.023,8,24),'#c9e975',u,i===9?.49:.27,v);q.rotation.x=-Math.PI/2;}}
  n.visible=false;hits.set(n,()=>hooks.mount(i));return n;
 });
 
 const selMark=block(work,0,.15,-.52,.13,.026,.12,film);
 const driver=o(), handle=cyl(driver,0,.66,0,.094,.36,'#a777a5',.15);
 for(const x of [-.065,.065])block(handle,x,0,0,.012,.29,.104,'#644869');
 cyl(driver,0,.389,0,.039,.197,aluminum,.75);
 cyl(driver,0,.267,0,.022,.09,aluminum,.75);
 driver.visible=false;hits.set(driver,()=>hooks.tighten());
 let disposed=false, data=null, raf=0;
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const ray=new T.Raycaster(), pointer=new T.Vector2();
 let began;
 function down(e){began=[e.clientX,e.clientY];}
 function up(e){
  if(!began||Math.hypot(e.clientX-began[0],e.clientY-began[1])>7){began=null;return;}began=null;
  const box=renderer.domElement.getBoundingClientRect();
  pointer.set((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2);
  ray.setFromCamera(pointer,cam);
  for(const hit of ray.intersectObjects([...hits.keys()].filter(g=>g.visible),true)){
   let root=hit.object;while(root&&!hits.has(root))root=root.parent;
   if(root){hits.get(root)();break;}
  }
 }
 const dom=renderer.domElement;dom.addEventListener('pointerdown',down);dom.addEventListener('pointerup',up);
 function size(){
  const {width,height}=host.getBoundingClientRect();
  if(!width||!height)return;
  const aspect=width/height, fw=Math.max(10.2,5.3*aspect);cam.left=-fw/2;cam.right=fw/2;
  cam.bottom=-fw/(2*aspect);cam.top=fw/(2*aspect);cam.updateProjectionMatrix();
  renderer.setSize(width,height,false);
 }
 const observer=new ResizeObserver(size);observer.observe(host);size();
 function tick(){
  if(disposed)return;
  if(data){
   const {state,next,available,picked,turn,slot,secured,fastening}=data;
   cases.forEach(({c,lid},i)=>{
    const [nm,parts]=groups[i];c.visible=parts.some(p=>available.includes(p)||state.seated.includes(p));
    const target=state.opened.includes(nm)?-1.78:0;
    lid.rotation.x=reduce?target:lid.rotation.x*.85+target*.15;
   });
   
   ready.forEach((g,i)=>{g.visible=state.seated.includes(kit[i][0])||(fastening&&i===1);});
   driver.visible=fastening;
   const targetPad=pad[Math.min(secured,3)], theta=-secured*Math.PI*.52;
   const steer=reduce?1:.30;
   driver.position.x+=(targetPad[0]-driver.position.x)*steer;
   driver.position.z+=(targetPad[1]-driver.position.z)*steer;
   handle.rotation.y+=(theta-handle.rotation.y)*steer;
   tray.forEach((g,i)=>{const name=kit[i][0];g.visible=available.includes(name)&&!state.seated.includes(name)&&name!==picked&&groups.some(([n,parts])=>state.opened.includes(n)&&parts.includes(name));});
   ghost.forEach((g,i)=>{g.visible=!fastening&&kit[i][0]===picked;});
   mounts.forEach((g,i)=>{g.visible=!!picked&&i===next;});
   const goal=-turn*Math.PI/2;work.rotation.y=reduce?goal:work.rotation.y*.76+goal*.24;
   selMark.visible=!!picked&&!fastening;
   const align=slot&&next>=0&&kit[next][1]===slot;
   const dest=align?layout[next]:[0,0,0];
   const f=reduce?1:.2;
   work.position.x+=(dest[0]-work.position.x)*f;
   work.position.y+=((align?.86:.28)-work.position.y)*f;
   work.position.z+=(dest[2]-work.position.z)*f;
  }
  renderer.render(scene,cam);raf=requestAnimationFrame(tick);
 }
 raf=requestAnimationFrame(tick);
 return {
  sync(s){data=s;},
  destroy(){
   disposed=true;cancelAnimationFrame(raf);observer.disconnect();
   dom.removeEventListener('pointerdown',down);dom.removeEventListener('pointerup',up);dom.remove();
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
   renderer.dispose();renderer.forceContextLoss?.();
  }
 };
}
export function mountDroneBench({getInventory=()=>[],onComplete=()=>{},storage}={}){
 if(storage===undefined){try{storage=globalThis.localStorage}catch{}}
 let state;try{state=createDroneBenchState(JSON.parse(storage?.getItem(DRONE_BENCH_KEY)||'{}'))}catch{state=createDroneBenchState()}
 let root=null,view=null,epoch=0;let building=false;
 let lastTarget='',picked='',turn=0,slot='',showManual=true,notice='',fastening=false,secured=0;
 const inv=()=>{const a=getInventory();return Array.isArray(a)?a.filter(x=>DRONE_BENCH_PARTS.includes(x)):[];};
 const save=()=>{try{storage?.setItem(DRONE_BENCH_KEY,JSON.stringify(state))}catch{}};
 const stylesMounted=()=>!!document.querySelector('style[data-drone-bench]');
 const q=(s)=>root.querySelector(s);
 const open=i=>{if(building)return;
  const [name,contents]=groups[i], incoming=inv();
  if(!contents.some(p=>incoming.includes(p)))return say('This box is not on the desk. Recover it on the Wilshire sidewalk, or retrieve its modules from storage.');
  if(!state.opened.includes(name)){state.opened.push(name);save();}
  say(name+' opened. Its recovered parts are on the right of the mat.');
 };
 const select=i=>{if(building)return;
  const [name]=kit[i];
  if(fastening)return say('Secure the four motor mounts before picking up another part.');
  if(!inv().includes(name)||state.seated.includes(name))return;
  if(!groups.some(([box,parts])=>state.opened.includes(box)&&parts.includes(name)))return say('Open the box first.');
  picked=name;turn=0;slot='';say('Picked up '+name+'. Inspect its job and check the assembly card.');
 };
 const rotate=()=>{if(building)return;
  if(!picked||fastening)return;
  turn=(turn+1)%4;const next=kit[state.seated.length];say('Part marker: '+labels[turn]+(next&&picked===next[0]?(turn===next[2]?' · matches the card.':' · the card wants '+labels[next[2]]+'.'):''));
 };
 const chooseSlot=name=>{if(building||fastening)return;slot=name;say(name?'Selected mount: '+name+'. Confirm Dry fit to seat the part.':'Select a mount.');};
 const fit=()=>{if(building)return;
  const fail=testDroneFit(state,inv(),picked,turn,slot);

  if(fail)return say(fail);
  if(picked==='Motor set ×4'){fastening=true;secured=0;say('The motors fit. Turn the driver at each of the four arm ends to secure the set.');return;}
  seat();
 };
 const tighten=()=>{if(building)return;
  if(!fastening)return;
  if(!inv().includes('Motor set ×4')){fastening=false;secured=0;picked='';slot='';return say('The motor set is no longer on the desk.');}
  secured++;
  if(secured===4){fastening=false;seat();return;}
  say('Motor mount '+secured+' secured. Move to the next one ('+secured+'/4).');
 };
 function seat(){
  state.seated.push(picked);const just=picked;picked='';slot='';turn=0;save();
  say(just+' seated. '+(state.seated.length===kit.length?'All parts in place. Run the unpowered fit check.':'Look at the next instruction.'));
 }
 const finish=()=>{
  if(state.checked||state.seated.length!==kit.length)return;
  state.checked=true;save();say('Fit check passed. Every motor hums.');
  onComplete({seated:[...state.seated]});
 };
 const autoBuild=async()=>{
  if(state.checked||building)return;
  if(fastening){fastening=false;secured=0;}
  const plan=autoBuildDroneBench(state,inv());
  state.manual=true;state.opened=plan.state.opened;save();
  building=true;picked='';slot='';turn=0;
  const rm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches;q('.db-view')?.scrollIntoView?.({block:'center',behavior:rm?'auto':'smooth'});
  const stamp=epoch, delay=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion:reduce)').matches?0:380;
  for(const part of plan.steps){
   picked=part;redraw();
   await new Promise(r=>setTimeout(r,delay));
   if(stamp!==epoch){building=false;return;}
   state.seated.push(part);picked='';save();
   say(part+' seated · auto-build '+state.seated.length+' / '+kit.length+'.');
  }
  building=false;
  if(plan.missing)return say('Auto-build stopped: the '+plan.missing+' is not on the desk. Recover its box on Boba’s walk, or retrieve it from storage.');
  finish();
 };
 function say(line){notice=line;redraw();}
 function redraw(){
  if(!root)return;
  const available=inv(), next=kit[state.seated.length];
  q('.db-progress').value=state.seated.length;
  q('.db-count').textContent=state.seated.length+' / '+kit.length+' modules seated';
  q('.db-opening').textContent=state.opened.length?'Parts laid out. Select one to lift it over the build mat.':'Open a recovered container to lay out its parts.';
  q('.db-card h4').textContent=state.checked?'Fit check passed':next?'Step '+(state.seated.length+1)+' of '+kit.length+' · '+next[0]:'Unpowered fit check';
  q('.db-step').textContent=next?next[1]+' · '+labels[next[2]]:'Check the frame, mark orientation, and four rotor hubs. Nothing spins here.';
  q('.db-detail').textContent=next?next[3]:'Assembly is complete. Eyes Above is ready for its first flight.';
  for(const b of root.querySelectorAll('[data-box]')){
   const [name,parts]=groups[+b.dataset.box], owned=parts.some(p=>available.includes(p));
   b.textContent=name+(state.opened.includes(name)?' · laid out':owned?' · open':' · not on desk');
   b.setAttribute('aria-pressed',String(state.opened.includes(name)));b.disabled=!owned;
  }
  for(const b of root.querySelectorAll('[data-part]')){
   const [name]=kit[+b.dataset.part], seated=state.seated.includes(name);
   const opened=groups.some(([n,parts])=>state.opened.includes(n)&&parts.includes(name));
   b.hidden=!seated&&!(available.includes(name)&&opened);b.disabled=seated;
   b.textContent=name+(seated?' ✓':'');b.setAttribute('aria-pressed',String(name===picked));
  }
  q('.db-inspect').hidden=!picked||fastening;
  q('.db-driver').hidden=!fastening;
  q('.db-driver button').textContent='Turn driver · mount '+Math.min(4,secured+1)+' of 4';
  q('.db-inspect h4').textContent=picked;
  q('.db-explainer').textContent=kit.find(([p])=>p===picked)?.[3]||'';
  q('.db-angle').textContent=picked?'Part marker: '+labels[turn]:'';
  q('.db-slot').value=slot;
  q('.db-dry').disabled=!picked||!slot;
  q('.db-check').hidden=state.seated.length!==kit.length;
  q('.db-check').disabled=state.checked;
  q('.db-check').textContent=state.checked?'Fit check passed':'Run unpowered fit check';
  q('.db-status').textContent=notice||(!available.length&&!state.seated.length?'Find your salvage boxes on Boba’s walk, or retrieve modules you stowed in Zeptoverse.':'Start with the recovered boxes and the assembly card.');
  const n=building?{text:'Building: '+(picked||'fit check')+' · '+state.seated.length+' / '+kit.length+'. Watch the mat.',target:'none'}:droneBenchNext({state,available,picked,turn,slot,fastening,secured});
  q('.db-next').textContent='Next: '+n.text;
  q('.db-auto').hidden=state.checked;q('.db-auto').disabled=building||!available.length;q('.db-auto').textContent=building?'Building…':'Build it for me';
  for(const el of root.querySelectorAll('.db-glow'))el.classList.remove('db-glow');
  const glow={card:'.db-card summary',rotate:'.db-rotate',slot:'.db-slot',dry:'.db-dry',driver:'.db-driver button',check:'.db-check'};
  const sel=n.target.startsWith('box:')?'[data-box="'+n.target.slice(4)+'"]':n.target.startsWith('part:')?'[data-part="'+n.target.slice(5)+'"]':glow[n.target];
  const el=sel&&q(sel);if(el){el.classList.add('db-glow');if(n.target!==lastTarget&&n.target!=='card'){const r=el.getBoundingClientRect();if(r.top<70||r.bottom>innerHeight-8)el.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});}}
  lastTarget=n.target;
  view?.sync({state,available,next:next?state.seated.length:-1,picked,turn,slot,secured,fastening});
 }
 function unmount(){
  epoch++;building=false;lastTarget='';view?.destroy();view=null;root?.remove();root=null;picked='';slot='';turn=0;notice='';fastening=false;secured=0;
 }
 function mount(element){
  unmount();
  if(!element?.append)return;
  const stamp=epoch;
  if(!stylesMounted()){
   const css=document.createElement('style');css.dataset.droneBench='';css.textContent=styles;document.head.append(css);
  }
  root=document.createElement('section');root.className='drone-bench';root.setAttribute('aria-label','Drone workbench');
  root.innerHTML='<p class="db-label">CRYNET // FABRICATION TERMINAL · DRONE_001</p><h3>Scout drone workbench</h3><p>Take the recovered boxes to the mat. Open them, inspect a part, read the card, then dry-fit it yourself.</p><progress class="db-progress" aria-label="Drone assembly progress" max="10"></progress><p class="db-count"></p><div class="db-nextbar"><p class="db-next"></p><button type="button" class="db-auto">Build it for me</button></div><div class="db-view" aria-label="Isometric workbench"><span class="db-loading">Preparing bench view…</span><span class="db-floor-label">← BOXES · BUILD MAT · PARTS →</span></div><p class="db-opening"></p><div class="db-row db-boxes" aria-label="Recovered containers"></div><details class="db-card"><summary>Read the assembly card</summary><h4></h4><p class="db-step"></p><p class="db-detail"></p><p class="db-label">VIRTUAL KIT · DO NOT POWER ON AT THE BENCH</p></details><div class="db-row db-parts" aria-label="Parts laid out"></div><div class="db-inspect db-nudge"><h4></h4><p class="db-explainer"></p><p class="db-angle"></p><div class="db-row"><button type="button" class="db-rotate">Rotate part 90°</button><label>Mount <select class="db-slot" aria-label="Select a mount"><option value="">Choose a mount</option></select></label><button type="button" class="db-dry">Dry fit</button></div></div><div class="db-driver db-nudge" hidden><h4>Secure the four motor mounts</h4><p>Tap the driver on the mat, or use this button. A mount stays put only after you secure it.</p><div class="db-row"><button type="button">Turn driver</button></div></div><div class="db-row"><button type="button" class="db-check" hidden>Run unpowered fit check</button></div><p class="db-status" role="status" aria-live="polite"></p>';
  element.append(root);
  for(const [i] of groups.entries()){const b=document.createElement('button');b.type='button';b.dataset.box=i;b.onclick=()=>open(i);q('.db-boxes').append(b);}
  for(const [i,material] of kit.entries()){
   const b=document.createElement('button');b.type='button';b.dataset.part=i;b.onclick=()=>select(i);q('.db-parts').append(b);
   q('.db-slot').add(new Option(material[1],material[1]));
  }
  const card=q('.db-card');card.open=showManual;
  card.addEventListener('toggle',()=>{if(root?.contains(card)){showManual=card.open;if(card.open&&!state.manual){state.manual=true;save();say('Assembly card read. Select the needed part from the tray.');}}});
  q('.db-rotate').onclick=rotate;q('.db-slot').onchange=e=>chooseSlot(e.target.value);q('.db-dry').onclick=fit;q('.db-check').onclick=finish;q('.db-driver button').onclick=tighten;q('.db-auto').onclick=autoBuild;
  redraw();
  import('three').then(T=>{
   if(!root||stamp!==epoch)return;
   view=makeView(q('.db-view'),T,{open,select,mount:i=>chooseSlot(kit[i][1]),tighten});
   if(!view)q('.db-loading').textContent='3D unavailable. Use the complete touch and keyboard controls below.';
   redraw();
  }).catch(()=>{if(root&&stamp===epoch)q('.db-loading').textContent='3D unavailable. Use the complete touch and keyboard controls below.';});
 }
 return {mount,unmount,state:()=>createDroneBenchState(state),get complete(){return state.checked}};
}
