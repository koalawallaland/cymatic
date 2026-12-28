import * as T from 'three';
import { material, mesh, models } from '@mall/dream-models';
import { surf } from './dream-surfaces.js?v=look8';
import { poolWater, waterTime } from './dream-grounds.js?v=look11';

export const destinations = {
  airport: ['Sunset Terminal',150,0], aircraft: ['The plane at the gate',150,78],
  pools: ['The Mall · Poolrooms',719,-336.4],   // under the plaza, off the food court (dream-poolhall.js)
  standard: ['The Standard · Downtown LA',330,0],
  ahwahnee: ['The Ahwahnee · Great Lounge',420,0],
  victorian: ['The Del · The Victorian',510,0], cabanas: ['The Del · The Cabanas',510,72],
  views: ['The Del · The Views',510,144], village: ['The Del · Beach Village',510,216],
  shore: ['The Del · Shore House',510,288], delgrounds: ['The Del · Grounds & Beach',510,360], jiufen: ['Jiufen · 九份',600,0],
  shrine: ['Pink Shrine',600,72],
  plaza: ['The Plaza · Concourse Escalator',708,-230],
};

export function buildDreamMap(scene, world) {
  const B=world.box;
  const cream=material('#ead1cc'), mauve=material('#b180ae'), red=material('#ae2d58');
  const stone=material('#66525e'), wood=material('#754c4e'), teal=material('#3b999b');
  const glass=material('#a0d2e0',{transparent:true,opacity:.20,depthWrite:false});
  const lamp=material('#ffd4a0',{emissive:'#e68cb3',emissiveIntensity:.38});
  const water=poolWater(material('#2f9fb4',{roughness:.12,metalness:.1})), pane=material('#ffdcae',{emissive:'#ffb870',emissiveIntensity:1.05});
  const dark=material('#282439');
  // Scanned surfaces: polished stone in the terminal, parquet in the lounge, paving outdoors, plaster on the houses.
  const terrazzo=surf(material('#ead1cc',{roughness:.4}),'marble_01',{size:3.4}), paving=surf(material('#ead1cc'),'concrete_pavement',{size:4}), plaster=surf(material('#ead1cc'),'white_plaster_02',{size:3});
  const parquet=surf(material('#754c4e',{roughness:.45}),'herringbone_parquet',{size:2.6,relief:.4}), timber=surf(material('#754c4e'),'herringbone_parquet',{size:4,picture:.5,relief:.2}), deck=surf(material('#ae2d58'),'concrete_pavement',{size:4}), rock=surf(material('#66525e'),'concrete_pavement',{size:3.2});
  const apron=surf(material('#282439'),'asphalt_02',{size:5}), aisle=surf(material('#b180ae'),'velour_velvet',{size:1.1}), seat=surf(material('#b180ae'),'velour_velvet',{size:.8,picture:.7}), path=surf(material('#b180ae'),'concrete_pavement',{size:3.2});
  const planes=[];
  const signs=(label,x,y,z,w=9)=>world.sign(label,x,y,z,0,w);
  function floor(x,z,m=paving) {
    B(x,-.12,z,46,.24,42,m);
    for(const side of [-1,1]){
      B(x+side*23,.35,z,.28,.7,42,m,true);
      B(x,.35,z+side*21,46,.7,.28,m,true);
    }
  }
  function basin(x,z,w,d) {
    B(x,.004,z,w,.012,d,water);   // under the mirror dream-look.js lays over it
    for(const side of [-1,1]){
      B(x+side*w/2,.06,z,.36,.12,d,mauve);
      B(x,.06,z+side*d/2,w,.12,.36,mauve);
    }
    for(let i=0;i<3;i++) B(x-w/2+.3+i*.22,.025+i*.035,z+d/2-.6,.23,.07,1.1,cream);
  }
  function pitchedRoof(x,y,z,w,d) {
    const roof=new T.Mesh(new T.ConeGeometry(1,1,4),red);
    roof.position.set(x,y,z);
    roof.rotation.y=Math.PI/4;
    roof.scale.set(w/Math.SQRT2,1.8,d/Math.SQRT2);
    scene.add(roof);
  }
  function house(x,z,w,d,h) {
    B(x,h/2,z,w,h,d,plaster,true);
    pitchedRoof(x,h+.89,z,w+1,d+1);
    world.batch(()=>{for(let offset=-w/2+1;offset<w/2;offset+=2) { B(x+offset,h*.61,z+d/2+.05,.65,.98,.12,pane); B(x+offset,h*.61,z+d/2+.02,.86,1.2,.09,mauve); B(x+offset,h*.61,z+d/2+.12,.05,.98,.04,mauve); B(x+offset,h*.61+.1,z+d/2+.12,.65,.05,.04,mauve); };},{touch:false});
  }
  function jet(x,y,z,speed) {
    const plane=new T.Group();
    const tube=new T.SphereGeometry(1,20,12);
    const box=new T.BoxGeometry(1,1,1);
    mesh(plane,tube,cream,0,0,0,[.52,.55,5.6]);
    mesh(plane,tube,dark,0,.22,-4.7,[.32,.13,.43]);
    for(const side of [-1,1]){
      mesh(plane,box,cream,side*2.4,-.06,.5,[4.9,.12,1.25]).rotation.y=-side*.30;
      mesh(plane,box,mauve,side*.92,.04,3.87,[1.9,.08,.7]).rotation.y=-side*.33;
      mesh(plane,tube,stone,side*1.78,-.32,-.06,[.28,.28,.74]);
      for(let i=0;i<7;i++) mesh(plane,box,dark,side*.51,.12,-3+i*.76,[.035,.12,.18]);
    }
    mesh(plane,box,red,0,.68,4.1,[.09,1.45,.92]).rotation.x=.22;
    plane.position.set(x,y,z);scene.add(plane);
    planes.push({plane,x,z,speed});
  }

  floor(150,0,terrazzo);
  B(150,3.8,4,46,.22,29,plaster);
  B(150,1.55,-10.3,44,3.1,.12,glass,true);
  world.batch(()=>{for(let i=-4;i<=4;i++) B(150+i*5,1.9,-10.1,.15,3.8,.22,stone);});
  B(150,.01,-32,76,.08,20,apron);
  world.batch(()=>{for(let i=-5;i<=5;i++) B(150+i*6,.07,-33,3,.02,.12,lamp);
  for(const x of [142,157]) for(let i=0;i<4;i++) B(x+i*.8,.49,-6,.72,.14,.8,seat,true);},{touch:false});
  signs('GATE 22 · BOARDING',150,2.85,-9.95,10);
  jet(144,1,-24,0);jet(154,5,-39,3);jet(156,9,-50,4.3);

  floor(150,78,apron);
  B(150,2.9,72.5,5,.13,16,plaster);
  B(150,.025,72.5,5,.05,16,aisle);
  for(const side of [-1,1]){
    B(150+side*2.55,1.45,72.5,.14,2.9,16,glass,true);
    world.batch(()=>{for(let i=0;i<7;i++){
      B(150+side*1.63,.45,68+i*1.45,1.1,.65,.67,stone,true).visible=false;   // what you bump into; dream-grounds.js draws the seat
      B(150+side*2.57,1.7,68+i*1.45,.15,.53,.72,pane);
    }},{touch:false});
  }
  signs('FLIGHT 222',150,2.15,65,4);
  jet(161,4,62,2);

  floor(330,0,deck);
  basin(333,-7,20,10);
  B(320,1.4,-12,6,2.8,5,rock,true);
  for(let i=0;i<3;i++){
    const pod=new T.Mesh(new T.SphereGeometry(1,24,16),red);
    pod.position.set(323+i*4,.65,2.5);pod.scale.set(1.45,.63,1.13);scene.add(pod);
    B(323+i*4,.43,3.12,1.4,.29,1.0,cream,true);
  }
  world.batch(()=>{for(let i=0;i<16;i++){
    const h=3+(i*13%20);
    B(298+i*4,h/2-7,-30-(i%3)*5,3.1,h,4,stone);
  }},{touch:false});
  signs('THE STANDARD · ROOFTOP',330,2.8,-16,12);

  floor(420,0,parquet);
  B(420,6,-1,38,.35,34,timber);
  world.batch(()=>{for(let i=-3;i<=3;i++){
    B(420+i*5,5.6,-1,.53,.65,34,timber);
    B(420+i*5,2.7,-17,3.7,4.8,.2,glass,true);
    B(420+i*5,4.9,-16.8,3.6,.7,.15,pane);
  }});
  for(const side of [-1,1]){
    B(420+side*18,1.85,-6,2.4,3.7,5,rock,true);
    B(420+side*16.7,1.04,-6,.15,1.3,2.7,dark);
    B(420+side*16.56,.63,-6,.16,.32,2,material('#ff9a4a',{emissive:'#ff7a28',emissiveIntensity:2.2}));
    B(420+side*8,.53,-5,4,1.06,1.8,seat,true);
  }
  signs('THE AHWAHNEE · GREAT LOUNGE',420,3.3,-16.6,14);

  for(const key of ['victorian','cabanas','views','village','shore']){
    const [label,x,z]=destinations[key];
    floor(x,z);
    signs(label.toUpperCase(),x,3.2,z-13,15);
    if(key==='victorian'){
      house(x,z-16,23,7,5.6);
      for(const side of [-1,1]){
        house(x+side*13,z-11,7,8,5);
        const turret=new T.Mesh(new T.ConeGeometry(3.2,3.5,18),red);
        turret.position.set(x+side*13,6.75,z-11);scene.add(turret);
      }
      B(x,.08,z-7,20,.15,2,wood);
    }else{
      basin(x,z-8,key==='shore'?24:17,8);
      for(const side of [-1,1])house(x+side*17,z-13,7,6,key==='views'?6:3.1);
    }
    B(x,.04,z+18,44,.04,4,teal);
  }

  floor(510,360);
  B(510,.02,341,45,.04,4,teal);
  B(510,.004,335,84,.012,12,water);
  signs('THE DEL · GROUNDS & BEACH',510,3.2,352,14);
  for(const [label,x,z,w] of [
    ['CROWN ROOM',496,371,7],['ICE HOUSE',506,373,7],
    ['SUN DECK',519,354,7],['WINDSOR LAWN',524,370,8],
    ['SOUTHPOINTE',498,351,7],['DEL BEACH',510,343,6],
  ]){
    if(label!=='DEL BEACH'&&label!=='WINDSOR LAWN')house(x,z-1,w,3,2.6);
    signs(label,x,1.8,z+.8,w);
  }
  B(524,.04,366,9,.07,6,teal);

  floor(600,0,rock);
  world.batch(()=>{for(let i=0;i<14;i++) B(600,.04+i*.023,-3-i*.62,4,.09,.6,paving);});
  for(let i=0;i<14;i++){
    for(const side of [-1,1]){
      if(i%3===0) house(600+side*5.5,-4-i*.84,5.4,3,2.6+i*.05);
    }
  }
  signs('九份 · JIUFEN',600,3,-13,7);

  floor(600,72,path);
  for(let i=0;i<4;i++){
    const z=67-i*3.3;
    for(const side of [-1,1]) B(600+side*2.0,1.6,z,.35,3.2,.35,red,true);
    B(600,3.3,z,5.2,.28,.52,mauve);
    B(600,2.77,z,4.5,.14,.24,cream);
  }
  basin(600,57,10,5);
  signs('PINK SHRINE',600,4,66.9,5);

  B(-4,.72,14.95,2.7,.12,.8,wood,true);
  for(const x of [-5.12,-2.88])B(x,.34,14.95,.13,.68,.66,wood,true);
  B(-4,1.19,15.16,1.04,.68,.09,dark);
  B(-4,1.19,15.1,.92,.55,.025,lamp);
  signs('STREAM DESK',-4,2.4,15.25,3.2);
  const animateModels=models(scene);
  signs('KOALA-T & KOALA',-2.3,2.25,13,2.4);
  const pinkLight=new T.PointLight('#ffc4e2',9,9,1.6);
  pinkLight.position.set(-3,2.8,12);
  scene.add(pinkLight);

  const sky = new T.Mesh(new T.SphereGeometry(1,32,18),new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false, fog:false,
    uniforms:{dread:{value:0},drift:{value:0}},
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 ray; uniform float dread; uniform float drift;
      void main(){
        vec3 d=normalize(ray); float y=d.y;
        vec3 col=mix(vec3(.96,.46,.52),vec3(.27,.18,.53),smoothstep(-.05,.71,y));
        col=mix(col,vec3(1.,.69,.57),exp(-abs(y+.045)*9.)*.62);
        float cloud=sin(d.x*23.+y*35.+sin(d.z*8.))*sin(y*91.+d.z*7.);
        col+=smoothstep(.2,.76,cloud)*exp(-abs(y-.18)*4.)*.095;
        float sun=(1.-smoothstep(.055,.063,acos(clamp(dot(d,normalize(vec3(-.22,.13,-1.))),-1.,1.))));
        col=mix(col,vec3(1.,.77,.64),sun*.94);
        col+=drift*.12*sin(vec3(0.,2.,4.)+y*28.);
        col=mix(col,mix(vec3(.16,.105,.15),vec3(.36,.16,.18),exp(-abs(y)*5.)),dread);
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sky.scale.setScalar(150);sky.renderOrder=-100;scene.add(sky);
  return {
    update(time, camera, amount, horror, quiet) {
      sky.position.copy(camera.position);
      sky.material.uniforms.dread.value=horror?amount:0;
      sky.material.uniforms.drift.value=horror?0:amount;
      const t=quiet?0:time;
      animateModels(t,quiet);
      waterTime.value=t;
      for(const {plane,x,z,speed} of planes){
        plane.position.x=x+Math.sin(t*.09)*speed*7;
        plane.position.z=z+Math.sin(t*.09)*speed;
        plane.rotation.y=speed?.65:0;
      }
    }
  };
}
