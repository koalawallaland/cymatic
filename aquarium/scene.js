// Original virtual goldfish gallery. Same geometry and simulation in Mall World
// and the independent browser entrance. No real animals or copied exhibit assets.
import * as T from 'three';
export const EXHIBITS=[
 {id:'moon',name:'Moon basin',subtitle:'Ryukin · gold & pearl',x:0,z:-5,r:1.68,p:[0,1.8,-2.42],look:[0,1.65,-5],desc:'High-backed, flowing-finned goldfish inspired by the ryukin form. A calm orbit around the moon.'},
 {id:'lantern',name:'Lantern tide',subtitle:'Comets · flowing tails',x:-4.9,z:-1.25,r:1.21,p:[-2.75,1.78,-.45],look:[-4.9,1.67,-1.25],desc:'Slender comet-shaped fish with long single tails. Watch them follow the current.'},
 {id:'prism',name:'Opal chamber',subtitle:'Shubunkin · multicolored scales',x:4.9,z:-1.25,r:1.21,p:[2.75,1.78,-.45],look:[4.9,1.67,-1.25],desc:'Pearl, ink, copper and blue markings reinterpret the calico varieties. The glass and metal carry gentle angle-reactive iridescence.'},
 {id:'garden',name:'Water garden',subtitle:'Fantails · quiet pond',x:0,z:2.8,r:1.18,p:[0,1.72,5.05],look:[0,.76,2.8],desc:'A shallow virtual garden for slow observation. Tap the water to make a ripple; feed the fish a tiny virtual morsel.'}
];
export const ARRIVAL={p:[0,2,7.25],look:[0,1.5,-4.8]};
export const PALETTES=[{id:'pearl',name:'Moon pearl',color:'#9ccff6',glow:'#77c8e2'},{id:'rose',name:'Rose lantern',color:'#f4a8bf',glow:'#d971aa'},{id:'jade',name:'Jade current',color:'#82d3b6',glow:'#67cda6'},{id:'gold',name:'Amber dusk',color:'#e5c998',glow:'#f3b16e'}];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function aquariumStep(f,dt,t,food,disturbance){
 // Bounded orbital movement with varied depth, hunger-independent feeding.
 const desired=f.phase+dt*f.speed;f.phase=desired;
 let x=Math.cos(desired)*f.radius,z=Math.sin(desired)*f.radius,y=f.base+Math.sin(t*.53+f.seed)*f.wave;
 if(food){const d=Math.hypot(x-food.x,z-food.z);const k=clamp(food.life/5,0,.65);
   x+=(food.x-x)*k;z+=(food.z-z)*k;y+=(food.y-y)*k*.8;}
 if(disturbance){const dx=x-disturbance.x,dz=z-disturbance.z,d=Math.hypot(dx,dz);if(d>0&&d<.8){const k=.1*(1-d/.8)*disturbance.life;x+=dx/d*k;z+=dz/d*k;}}
 const scale=Math.min(1,f.limit/Math.max(.001,Math.hypot(x,z)));x*=scale;z*=scale;y=clamp(y,f.minY,f.maxY);
 const dx=x-f.x,dz=z-f.z,dy=y-f.y;const a=1-Math.exp(-dt*3.3);
 f.x+=(x-f.x)*a;f.z+=(z-f.z)*a;f.y+=(y-f.y)*a;
 if(Math.hypot(dx,dz)>.0003)f.yaw=Math.atan2(-dz,dx);return f;
}
export function buildAquarium({scene,colliders=[],cx=0,cz=0,visible=true,quality='medium'}={}){
 const G=new T.Group();G.name='Ginza · Lantern Tide';G.position.set(cx,0,cz);G.visible=visible;scene.add(G);
 const m=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.57,...opts});
 const lacquer=m('#181522',{roughness:.23,metalness:.18}),floor=m('#231f2b',{roughness:.27,metalness:.48}),walnut=m('#362232',{roughness:.65}),ivory=m('#cbb6a6',{roughness:.38}),gold=m('#9c6d47',{metalness:.74,roughness:.31}),trim=new T.MeshPhysicalMaterial({color:'#c9bdc9',metalness:.77,roughness:.24,iridescence:.7,iridescenceIOR:1.45,iridescenceThicknessRange:[110,360],clearcoat:.5});
 const shadow=m('#0c111e'),red=m('#72404a'),sand=m('#a8a69b',{roughness:.75});
 const lightGlass=m('#8acde0',{emissive:'#5a91b9',emissiveIntensity:.75,roughness:.22,transparent:true,opacity:.85});
 const add=(geo,mat,x,y,z,parent=G)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o;};
 const box=(x,y,z,w,h,d,mat,solid=false,parent=G)=>{const o=add(new T.BoxGeometry(w,h,d),mat,x,y,z,parent);if(solid)colliders.push({minX:cx+x-w/2,maxX:cx+x+w/2,minZ:cz+z-d/2,maxZ:cz+z+d/2});return o;};
 const cyl=(x,y,z,r1,r2,h,mat,parent=G,seg=56,open=false)=>add(new T.CylinderGeometry(r1,r2,h,seg,1,open),mat,x,y,z,parent);
 const ring=(x,y,z,r,t,mat,parent=G)=>{const o=add(new T.TorusGeometry(r,t,8,64),mat,x,y,z,parent);o.rotation.x=Math.PI/2;return o;};
 const sphereGeo=new T.SphereGeometry(1,quality==='low'?14:20,quality==='low'?10:14);
 const globe=(x,y,z,a,b,c,mat,parent=G)=>{const o=add(sphereGeo,mat,x,y,z,parent);o.scale.set(a,b,c);return o;};
 const lamp=(x,y,z,color,intensity,dist,parent=G)=>{const l=new T.PointLight(color,intensity,dist,2);l.position.set(x,y,z);parent.add(l);return l;};
 const plaque=(text,sub,x,y,z,w,parent=G,yaw=0)=>{const c=document.createElement('canvas');c.width=768;c.height=192;const g=c.getContext('2d');g.fillStyle='#171522';g.fillRect(0,0,768,192);g.strokeStyle='#b99371';g.lineWidth=3;g.strokeRect(8,8,752,176);g.textAlign='center';g.fillStyle='#e8b98d';g.font='23px monospace';g.fillText(sub.toUpperCase(),384,58);g.fillStyle='#fff1df';g.font='38px Georgia';g.fillText(text,384,127);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;const o=add(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:tx,toneMapped:false}),x,y,z,parent);o.rotation.y=yaw;return o;};
 // Black lacquer architecture, brass inlays, tall screens, and a star window.
 box(0,-.14,0,16,.28,17,floor);box(-8,2.8,0,.22,5.6,17,lacquer,true);box(8,2.8,0,.22,5.6,17,lacquer,true);box(0,2.8,-8.5,16,5.6,.22,lacquer,true);box(0,2.8,8.5,16,5.6,.22,lacquer,true);box(0,5.6,0,16,.1,17,lacquer);
 for(const s of [-1,1]){
  box(s*7.74,.15,0,.22,.3,16.6,walnut);
  for(const z of [-6.7,-2.4,1.9,6.2]){
   box(s*7.53,2.7,z,.25,5.4,.25,gold,true);box(s*7.51,.26,z,.56,.52,.56,lacquer);box(s*7.48,4.85,z,.53,.2,.53,trim);
   // Tall luminous lattice screens behind the fish, not a copied installation.
   const x=s*7.81;box(x,2.68,z+1.37,.035,3.4,2.35,shadow);
   for(let j=-4;j<=4;j++)box(x-s*.035,2.68,z+1.37+j*.23,.05,3.45,.035,gold);
   for(let k=0;k<4;k++)box(x-s*.044,1.24+k*.94,z+1.37,.06,.035,2.34,gold);
  }
  for(const z of [-6.7,6.2]){const l=globe(s*6.95,3.55,z,.34,.52,.34,m('#d6a2ac',{emissive:'#b96285',emissiveIntensity:.6}));ring(s*6.95,3.1,z,.28,.04,gold);ring(s*6.95,4.02,z,.28,.04,gold);box(s*6.95,4.75,z,.03,1.3,.03,gold);}
 }
 for(const z of [-7.2,-3.7,.2,4.2,7.4]){
  box(0,5.2,z,15.3,.36,.22,walnut);box(0,5.00,z,15.05,.055,.055,gold);
  for(const x of [-5,0,5]){box(x,4.89,z,.95,.12,.65,lightGlass);box(x,4.98,z,1.08,.14,.79,walnut);}
 }
 for(let x=-6;x<=6;x+=2)box(x,.007,0,.012,.006,16.4,gold);
 for(let z=-7;z<=7;z+=2)box(0,.009,z,15.6,.006,.012,walnut);
 for(const x of [-2.15,2.15])box(x,.015,0,.045,.014,16.2,trim);
 for(const s of [-1,1]){box(s*4.6,2.65,-8.26,3.6,4.6,.07,shadow);for(let j=0;j<12;j++)box(s*4.6-1.65+j*.3,2.65,-8.17,.04,4.6,.04,gold);}
 const moonDisk=add(new T.CircleGeometry(1.91,80),new T.MeshBasicMaterial({color:'#e8c9b3',toneMapped:false}),0,3.73,-8.27);
 const moonRing=add(new T.TorusGeometry(2.02,.045,8,80),trim,0,3.73,-8.12);
 for(let i=0;i<58;i++){const a=i*2.399963,r=2.8*Math.sqrt((i+.5)/58);if(r<2.1)continue;add(new T.CircleGeometry(i%7===0?.026:.011,8),new T.MeshBasicMaterial({color:'#cbd3ee',toneMapped:false}),r*Math.cos(a),3.07+r*Math.sin(a),-8.27);}
 plaque('LANTERN TIDE','GINZA · SIMULATED AQUARIUM',0,4.9,8.27,3.2,G,Math.PI);
 // The first-person view has aquarium rails and physical collision footprints.
 const tankData=new Map(),allFish=[],pelletMat=new T.MeshBasicMaterial({color:'#f4865d'}),ripMat=new T.MeshBasicMaterial({color:'#d2f5f6',transparent:true,opacity:.4,depthWrite:false});
 const scaleMat=new T.MeshPhysicalMaterial({color:'#f8e2cb',metalness:.22,roughness:.34,iridescence:.58,iridescenceIOR:1.36,iridescenceThicknessRange:[80,250],clearcoat:.43});
 const eyeWhite=m('#fff6d3'),eyeBlack=m('#140e20',{roughness:.2}),darkFin=m('#743349',{roughness:.54,side:T.DoubleSide,transparent:true,opacity:.8});
 const fishColors=[['#d66035','#f4b37d'],['#f5d9b6','#f2a25e'],['#eee2d6','#e2c4be'],['#ec945b','#f8d5aa'],['#586480','#c9b8da'],['#b73c37','#ef936b']];
 function finShape(points,material,parent,pos,scale=[1,1,1]){const s=new T.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();const o=add(new T.ShapeGeometry(s),material,...pos,parent);o.scale.set(...scale);return o;}
 function makeFish(tank,i){
  const type=tank.id==='prism'?'calico':tank.id==='moon'?'ryukin':tank.id==='garden'?'fantail':'comet',g=new T.Group();g.name=type+' · '+(i+1);tank.g.add(g);
  const [col,finCol]=fishColors[(i+(tank.id==='prism'?3:0))%fishColors.length],body=scaleMat.clone();body.color.set(col);
  const fin=m(finCol,{side:T.DoubleSide,transparent:true,opacity:.84,roughness:.62});const s=type==='ryukin'?.27:type==='comet'?.24:.25;
  globe(.04,.0,0,.26,type==='comet'?.118:.175,.12,body,g);
  globe(.215,-.017,0,.135,.11,.104,body,g);
  globe(.302,-.032,0,.041,.034,.048,fin,g);
  for(const side of [-1,1]){globe(.23,.04,side*.087,.042,.046,.028,eyeWhite,g);globe(.247,.041,side*.111,.026,.033,.013,eyeBlack,g);globe(.256,.051,side*.121,.008,.009,.007,eyeWhite,g);}
  const tail=new T.Group();tail.position.set(-.19,0,0);g.add(tail);
  finShape([[0,0],[-.15,.095],[-.37,.24],[-.28,.035],[-.4,-.18],[-.14,-.07]],fin,tail,[0,0,0],type==='comet'?[1.25,.82,1]:[1,1.05,1]);
  const tail2=finShape([[0,0],[-.13,.1],[-.34,.2],[-.28,0],[-.34,-.18],[-.12,-.07]],fin,tail,[0,0,0]);tail2.rotation.x=type==='comet'?.24:.64;
  finShape([[.1,.1],[-.015,.24],[-.18,.15],[-.19,.07]],fin,g,[0,0,0]);
  const fins=[];for(const side of [-1,1]){const f=finShape([[.07,0],[-.09,-.12],[-.18,-.12],[-.03,.015]],fin,g,[.04,-.05,side*.085]);f.rotation.x=side*.8;fins.push(f);}
  if(type==='calico')for(let j=0;j<5;j++){const a=j*2.39,patch=globe(-.115+j*.06,.065*Math.sin(a),.105*Math.cos(a),.056,.055,.025,j%2?darkFin:fin,g);}
  g.scale.setScalar(s/.25*(.8+(i%4)*.11));
  const phase=2*Math.PI*i/tank.count,rad=tank.r*(.42+(i%3)*.12),base=tank.low? .48+(i%3)*.12:1.10+(i%4)*.25;
  const f={g,tail,fins,seed:i*1.79+ tank.r,phase,radius:rad,speed:.22+.045*(i%4),base,wave:.09,limit:tank.r-.31,minY:tank.low?.35:.78,maxY:tank.low?.88:2.52,x:Math.cos(phase)*rad,z:Math.sin(phase)*rad,y:base,yaw:0};allFish.push(f);tank.fish.push(f);g.position.set(f.x,f.y,f.z);return f;
 }
 function tank(e,i){
  const g=new T.Group();g.name=e.name;g.position.set(e.x,0,e.z);G.add(g);
  const r=e.r,low=e.id==='garden',h=low?.87:2.22,bottom=low?.25:.65,level=bottom+h,seg=e.id==='prism'?12:64;
  const housing=m('#332636',{metalness:.48,roughness:.3}),em=m('#88d4eb',{emissive:'#59bde5',emissiveIntensity:.81}),water=new T.MeshPhysicalMaterial({color:'#7fbee3',roughness:.1,metalness:.01,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false,iridescence:.35,iridescenceThicknessRange:[100,360]});
  // Solid sculpted stand, transparent separate water wall, and rings of brass.
  cyl(0,.12,0,r+.17,r+.28,.24,lacquer,g,seg);cyl(0,bottom/2+.12,0,r+.09,r+.11,bottom-.1,housing,g,seg);
  ring(0,bottom+.015,0,r+.04,.055,trim,g);ring(0,bottom-.06,0,r+.08,.04,gold,g);
  cyl(0,bottom+.025,0,r-.06,r-.06,.055,sand,g,48);
  const glass=cyl(0,bottom+h/2,0,r,r,h,water,g,seg,true);glass.renderOrder=6;
  const top=add(new T.CircleGeometry(r-.01,64),water,0,level-.014,0,g);top.rotation.x=-Math.PI/2;top.renderOrder=5;
  ring(0,level,0,r,.034,trim,g);ring(0,level-.045,0,r,.013,em,g);
  // Fine gold vertical fillets and base illumination imply craftsmanship.
  for(let j=0;j<(low?8:12);j++){const a=j*2*Math.PI/(low?8:12);cyl(Math.cos(a)*(r+.005),bottom+h/2,Math.sin(a)*(r+.005),.012,.012,h,gold,g,8);}
  const glow=lamp(0,bottom+.25,0,'#8ccfff',low?11:22,5,g);
  for(let j=0;j<7;j++){const a=j*2.399963,rr=r*.76*Math.sqrt((j+.5)/7);const stone=globe(rr*Math.cos(a),bottom+.07,rr*Math.sin(a),.12+.04*(j%3),.065,.11,ivory,g);}
  if(low){for(let j=0;j<5;j++){const a=j*2.399963,rr=r*.68;const x=Math.cos(a)*rr,z=Math.sin(a)*rr;const leaf=add(new T.CircleGeometry(.23,12),m('#5b8f72',{roughness:.8}),x,level+.005,z,g);leaf.rotation.x=-Math.PI/2;if(j%2===0)for(let k=0;k<7;k++){const a=k*2*Math.PI/7;globe(x+Math.cos(a)*.065,level+.054,z+Math.sin(a)*.065,.055,.036,.055,m('#d49cb0'),g);}}}
  if(e.id==='moon'){const halo=add(new T.TorusGeometry(1.96,.038,8,72),trim,0,2.5,-.17,g);halo.rotation.y=0;}
  const b=low?1.1:2.3;colliders.push({minX:cx+e.x-r-.19,maxX:cx+e.x+r+.19,minZ:cz+e.z-r-.19,maxZ:cz+e.z+r+.19});
  plaque(e.name,'APPROACH · OBSERVE',0,bottom*.52,r+.12,Math.min(1.6,r*1.78),g);
  const data={...e,g,water,em,glow,level,bottom,low,fish:[],count:low?5:e.id==='moon'?8:6,food:null,disturbance:null,particles:[],ripples:[],feedCooldown:0,palette:0};
  tankData.set(e.id,data);for(let j=0;j<data.count;j++)makeFish(data,j);
  return data;
 }
 EXHIBITS.forEach(tank);
 // Discreet return arch and two original gallery benches.
 for(const s of [-1,1]){box(s*5.5,.31,5.45,2.2,.61,1.0,walnut,true);box(s*5.5,.66,5.45,2.2,.16,1.05,red);for(const x of [s*5.5-.86,s*5.5+.86])box(x,.34,5.45,.13,.68,1.04,gold);}
 const returnWall=box(0,1.5,8.26,1.75,2.6,.12,shadow);for(const s of [-1,1])box(s*.94,1.55,8.13,.12,3.1,.15,trim);box(0,3.11,8.13,2,.13,.13,trim);
 const doorRing=add(new T.TorusGeometry(.35,.032,8,48),lightGlass,0,1.57,8.13);plaque('RETURN','GALLERY EXIT',0,3.43,8.07,1.65,G,Math.PI);
 lamp(0,4.7,5,'#e7bfd0',35,11);lamp(0,4.6,-5,'#ace0e8',48,11);lamp(-5,3.65,0,'#d1accc',38,10);lamp(5,3.65,0,'#8faee8',38,10);
 function setPalette(id,which){const d=tankData.get(id),p=PALETTES.find(v=>v.id===which);if(!d||!p)return false;d.water.color.set(p.color);d.em.color.set(p.glow);d.em.emissive.set(p.glow);d.glow.color.set(p.glow);d.palette=PALETTES.indexOf(p);return true;}
 function ripple(id,x=0,z=0){const d=tankData.get(id);if(!d||Math.hypot(x,z)>d.r)return false;if(d.ripples.length>=4){const old=d.ripples.shift();old.o.geometry.dispose();old.o.material.dispose();d.g.remove(old.o);}const o=ring(x,d.level+.016,z,.17,.012,ripMat.clone(),d.g);o.renderOrder=8;d.ripples.push({o,t:0});d.disturbance={x,z,life:1};return true;}
 function feed(id,x=.06,z=0){const d=tankData.get(id);if(!d||d.feedCooldown>0)return false;const mag=Math.hypot(x,z);if(mag>d.r*.65){x*=d.r*.65/mag;z*=d.r*.65/mag;}d.feedCooldown=8;d.food={x,z,y:d.level-.17,life:5.5};for(let i=0;i<5;i++){const o=globe(x+(i%3-1)*.10,d.level-.035,z+(i-2)*.054,.025,.018,.025,pelletMat,d.g);d.particles.push({o,t:0});}ripple(id,x,z);return true;}
 function update(dt,t,quiet=false){if(!G.visible)return;const step=Math.min(.05,Math.max(0,dt));for(const d of tankData.values()){
  d.feedCooldown=Math.max(0,d.feedCooldown-step);if(d.food&&(d.food.life-=step)<=0)d.food=null;if(d.disturbance&&(d.disturbance.life-=step)<=0)d.disturbance=null;
  for(const f of d.fish){aquariumStep(f,quiet?step*.4:step,t,d.food,d.disturbance);f.g.position.set(f.x,f.y,f.z);f.g.rotation.y=f.yaw;f.tail.rotation.y=Math.sin(t*3.8+f.seed)*.36;f.fins.forEach((x,j)=>x.rotation.z=Math.sin(t*2.5+f.seed+j)*.18);}
  for(let i=d.particles.length-1;i>=0;i--){const p=d.particles[i];p.t+=step;p.o.position.y-=step*.045;if(p.t>5.2){d.g.remove(p.o);d.particles.splice(i,1);}}
  for(let i=d.ripples.length-1;i>=0;i--){const r=d.ripples[i];r.t+=step;r.o.scale.setScalar(1+r.t*2.1);r.o.material.opacity=.56*Math.max(0,1-r.t/1.65);if(r.t>1.65){d.g.remove(r.o);r.o.geometry.dispose();r.o.material.dispose();d.ripples.splice(i,1);}}
 }}
 return {group:G,tanks:tankData,allFish,setPalette,ripple,feed,update,getCooldown:id=>tankData.get(id)?.feedCooldown??0};
}
