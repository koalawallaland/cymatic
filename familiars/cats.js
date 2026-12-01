// Original lightweight companions, with coat markings confirmed by KT; halo colors remain symbolic.
export const FAMILIARS = [
  { id:'lenore', name:'Lenore', title:'The silent guardian', color:0x17161a, trim:0x463940, wing:0xeae8ff, halo:0xe3d8ff, eye:0xabba82, scale:.97, chestPatch:false },
  { id:'ponyo', name:'Ponyo', title:'The little firefly', color:0x17161a, trim:0x473940, wing:0xfff0e6, halo:0xffd991, eye:0xaeba82, scale:1.06, chestPatch:true },
];
export const DAEMON_KEY='cymatic.kitty-daemons.visible.v1';
export function readVisibility(storage) {
  try { return (storage??globalThis.localStorage)?.getItem(DAEMON_KEY)!=='off'; } catch { return true; }
}
export function saveVisibility(visible,storage) {
  try { (storage??globalThis.localStorage)?.setItem(DAEMON_KEY,visible?'on':'off'); } catch {}
}
export function makeCat(THREE, spec) {
  const group=new THREE.Group();group.name='kitty-daemon-'+spec.id;
  const model=new THREE.Group();group.add(model);model.scale.setScalar(spec.scale);
  const fur=new THREE.MeshStandardMaterial({color:spec.color,roughness:.72,emissive:spec.color,emissiveIntensity:.23});
  const trim=new THREE.MeshStandardMaterial({color:spec.trim,roughness:.78,emissive:spec.trim,emissiveIntensity:.1});
  const wingMat=new THREE.MeshStandardMaterial({color:spec.wing,roughness:.56,metalness:.08,emissive:spec.wing,emissiveIntensity:.31});
  const face=new THREE.MeshBasicMaterial({color:0x716b76});
  const iris=new THREE.MeshStandardMaterial({color:spec.eye,roughness:.35,emissive:spec.eye,emissiveIntensity:.12});
  const pupil=new THREE.MeshBasicMaterial({color:0x111215});
  const whiteFur=new THREE.MeshStandardMaterial({color:0xfff8f5,roughness:.8,emissive:0xffeee8,emissiveIntensity:.1});
  const pearl=new THREE.MeshBasicMaterial({color:0xfff9f1});
  const nose=new THREE.MeshBasicMaterial({color:spec.trim});
  const haloMat=new THREE.MeshBasicMaterial({color:spec.halo});
  const sphere=new THREE.SphereGeometry(1,12,8);
  function oval(parent,material,x,y,z,sx,sy,sz){
    const o=new THREE.Mesh(sphere,material);o.position.set(x,y,z);o.scale.set(sx,sy,sz);parent.add(o);return o;
  }
  function tube(parent,mat,points,r=.012){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    const t=new THREE.Mesh(new THREE.TubeGeometry(curve,18,r,6,false),mat);parent.add(t);return t;
  }
  // Seated, feline-shaped body with oversized little paws.
  oval(model,fur,0,.29,-.025,.23,.29,.26);
  if(spec.chestPatch){
    // A small white tuft at the upper chest, never a bib or white belly.
    const patch=oval(model,whiteFur,0,.382,.212,.063,.046,.025);patch.name='white-chest-patch';patch.rotation.z=-.16;
    const tuft=oval(model,whiteFur,-.025,.365,.221,.031,.027,.016);tuft.name='white-chest-tuft';
  }
  for(const side of [-1,1]){
    oval(model,fur,side*.15,.14,-.06,.15,.14,.20);
    oval(model,fur,side*.105,.075,.20,.095,.07,.15);
  }
  const head=new THREE.Group();head.position.set(0,.56,.11);model.add(head);
  oval(head,fur,0,0,0,.25,.21,.21);
  for(const side of [-1,1]){
    const ear=new THREE.Mesh(new THREE.ConeGeometry(.125,.24,4),fur);ear.position.set(side*.17,.19,-.01);ear.rotation.z=side*-.23;ear.rotation.y=Math.PI/4;head.add(ear);
    const inner=new THREE.Mesh(new THREE.ConeGeometry(.073,.145,4),trim);inner.position.set(side*.174,.191,.046);inner.rotation.copy(ear.rotation);head.add(inner);
    oval(head,iris,side*.112,.018,.184,.049,.043,.026);
    oval(head,pupil,side*.112,.018,.207,.016,.035,.009);
    oval(head,pearl,side*.112-.012,.035,.215,.009,.010,.006);
    oval(head,fur,side*.052,-.061,.192,.075,.056,.045);
    for(let i=0;i<2;i++) tube(head,face,[[side*.103,-.065+i*.019,.226],[side*.18,-.065+i*.03,.224],[side*.257,-.05+i*.035,.18]],.004);
  }
  oval(head,nose,0,-.044,.235,.032,.023,.014);
  tube(head,face,[[-.047,-.093,.224],[-.023,-.107,.236],[0,-.091,.239],[.023,-.107,.236],[.047,-.093,.224]],.006);
  const tail=new THREE.Group();tail.position.set(.13,.16,-.19);model.add(tail);
  tube(tail,fur,[[0,0,0],[.17,.045,-.12],[.29,.14,-.075],[.31,.29,.015],[.22,.35,.08]],.065);
  const wings=[];
  for(const side of [-1,1]){
    const wing=new THREE.Group();wing.position.set(side*.15,.40,-.12);model.add(wing);wings.push(wing);
    for(let k=0;k<4;k++){
      const f=oval(wing,wingMat,side*(.15+k*.032),.10-k*.064,-k*.017,.094,.19-k*.009,.052);
      f.rotation.z=-side*(.75+k*.20);
    }
  }
  const halo=new THREE.Mesh(new THREE.TorusGeometry(.182,.015,8,32),haloMat);halo.rotation.x=-Math.PI/2;halo.position.set(0,.89,.095);model.add(halo);
  const star=new THREE.Mesh(new THREE.OctahedronGeometry(.035),haloMat);star.position.set(0,.99,.12);model.add(star);
  return {group,model,head,wings,tail,star,spec,animate(time,quiet=false){
    const t=quiet?0:time+(spec.id==='lenore'?1.7:0);
    model.position.y=quiet?0:.045*Math.sin(t*1.8);
    head.rotation.z=quiet?0:Math.sin(t*.8)*.055;
    tail.rotation.y=quiet?0:Math.sin(t*1.2)*.22;
    wings.forEach((wing,i)=>{wing.rotation.y=(i?1:-1)*(.18+(quiet?0:.18*Math.sin(t*2.4)));});
    star.rotation.y=t*.6;
  }};
}
export function companionTarget(player,camera,index,colliders=[]){
  const yaw=player.yaw, side=index===0?-1:1;
  const aspect=Math.max(.25,camera.aspect||1);
  const spread=Math.min(.85, .45+aspect*.23);
  // Keep out of the player's collision shape, and try shorter distances near walls.
  for(const d of [3.05,2.55,2.05,1.55]){
    const x=player.pos.x-Math.sin(yaw)*d+Math.cos(yaw)*spread*side;
    const z=player.pos.z-Math.cos(yaw)*d-Math.sin(yaw)*spread*side;
    if(!colliders.some(b=>x>b.minX-.28&&x<b.maxX+.28&&z>b.minZ-.28&&z<b.maxZ+.28))return [x,z];
  }
  return null;
}
export function mountCompanions({THREE,scene,player,camera,world,active=()=>true}) {
  const cats=FAMILIARS.map(spec=>makeCat(THREE,spec));
  cats.forEach(cat=>scene.add(cat.group));
  let visible=readVisibility();
  let initialized=false;
  const button=document.createElement('button');
  button.type='button';button.id='kitty-daemon-toggle';button.title='Show or hide Ponyo and Lenore';button.className='kitty-daemon-toggle';
  function sync(){button.setAttribute('aria-pressed',String(visible));button.textContent=visible?'♡ Familiars on':'♡ Familiars off';cats.forEach(c=>{c.group.visible=visible});}
  function toggle(){visible=!visible;saveVisibility(visible);initialized=false;sync();}
  sync();document.body.append(button);
  button.addEventListener('click',toggle);
  document.addEventListener('keydown',e=>{if(e.code==='KeyK'&&!e.repeat&&!e.target.matches?.('input,textarea,select,button'))toggle();});
  window.addEventListener('storage',e=>{if(e.key===DAEMON_KEY){visible=readVisibility();initialized=false;sync();}});
  return {update(dt,time,quiet=false){
    button.hidden=!active();
    if(!visible)return;
    for(const [index,cat] of cats.entries()){
      const target=companionTarget(player,camera,index,world.colliders);
      if(!target){cat.group.visible=false;continue;}
      cat.group.visible=true;
      const [x,z]=target;
      const pos=cat.group.position;
      const y=Math.max(.07,player.pos.y-1.6+.13);
      if(!initialized||Math.hypot(pos.x-x,pos.z-z)>6||quiet)pos.set(x,y,z);
      else {const lerp=1-Math.exp(-5*dt);pos.x+=(x-pos.x)*lerp;pos.z+=(z-pos.z)*lerp;pos.y+=(y-pos.y)*lerp;}
      cat.group.rotation.y=Math.atan2(camera.position.x-pos.x,camera.position.z-pos.z);
      cat.animate(time,quiet||!active());
    }
    initialized=true;
  }};
}
