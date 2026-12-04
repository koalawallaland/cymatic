// The one physical Zeptoverse room. Both Mall World and the public sanctuary
// instantiate this same scene. No illustrated substitute or cloned game logic.
import * as T from 'three';
import {noteColor} from './prism.js?v=room2';
export function buildRefugeRoom({scene,colliders=[],cx=0,visible=true,koalaFactory=null}){
 const mat=(color,extra={})=>new T.MeshStandardMaterial({color,roughness:.58,...extra});
 const soft=mat('#d0c5e4',{metalness:.12,roughness:.4}),floor=mat('#302d49',{metalness:.30,roughness:.32}),rim=mat('#b7b6dd',{metalness:.42,roughness:.25}),wall=mat('#302b45',{roughness:.76});
 const mint=mat('#a9f4d9',{emissive:'#a9f4d9',emissiveIntensity:.7}),rose=mat('#e4b8e1',{emissive:'#d1a1e5',emissiveIntensity:.4}),pearl=mat('#ede4f5',{metalness:.08});
 const ink=mat('#40324e'),cream=mat('#fff4ed'),plum=mat('#a88ab9'),velvet=mat('#d5afd8',{roughness:1});
 const group=new T.Group();group.name='Zeptoverse · sanctuary';group.position.x=cx;group.visible=visible;scene.add(group);
 const mesh=(geo,m,x,y,z,parent=group)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o;};
 const box=(x,y,z,w,h,d,m,solid=false,parent=group)=>{const o=mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);if(solid)colliders.push({minX:cx+x-w/2,maxX:cx+x+w/2,minZ:z-d/2,maxZ:z+d/2});return o;};
 const sphere=(x,y,z,sx,sy,sz,m,parent=group)=>{const o=mesh(new T.SphereGeometry(1,16,12),m,x,y,z,parent);o.scale.set(sx,sy,sz);return o;};
 const ring=(x,y,z,r,t,m,parent=group,flat=false)=>{const o=mesh(new T.TorusGeometry(r,t,8,40),m,x,y,z,parent);if(flat)o.rotation.x=Math.PI/2;return o;};
 const light=(color,x,y,z,power,distance)=>{const l=new T.PointLight(color,power,distance,2);l.position.set(x,y,z);group.add(l);};
 function sign(text,small,x,y,z,yaw=0,width=2.9,parent=group){
  const c=document.createElement('canvas');c.width=768;c.height=192;const g=c.getContext('2d');
  g.fillStyle='#29233d';g.beginPath();g.roundRect(6,6,756,180,20);g.fill();g.strokeStyle='#ceb8df';g.lineWidth=3;g.stroke();
  g.fillStyle='#beeed8';g.textAlign='center';g.font='23px monospace';g.fillText(small.toUpperCase(),384,49);g.fillStyle='#fff3fc';g.font='39px Georgia';g.fillText(text,384,120);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
  const o=mesh(new T.PlaneGeometry(width,width/4),new T.MeshBasicMaterial({map:tex,toneMapped:false,transparent:true,side:T.DoubleSide}),x,y,z,parent);o.rotation.y=yaw;return o;
 }
 // Closed walls mean a player cannot walk off the map while exploring the room.
 box(0,-.14,0,16,.28,17,floor);
 box(-8,2.65,0,.22,5.3,17,wall,true);box(8,2.65,0,.22,5.3,17,wall,true);
 box(0,2.65,-8.5,16,5.3,.22,wall,true);box(0,2.65,8.5,16,5.3,.22,wall,true);
 box(0,5.3,0,16,.12,17,wall);
 const grout=mat('#4c455e');for(let x=-7.5;x<=7.5;x+=1.5)box(x,.005,0,.012,.008,16.5,grout);
 for(let z=-7.5;z<=7.5;z+=1.5)box(0,.006,z,15.5,.008,.012,grout);
 for(const side of [-1,1]){
  box(side*7.78,.17,0,.27,.34,16.6,soft);box(side*7.77,4.78,0,.24,.13,16.6,mint);
  for(const z of [-6.8,-2.9,1,4.9,7.5]){
   box(side*7.56,2.5,z,.38,5,.38,pearl,true);box(side*7.56,.23,z,.65,.46,.65,rim);box(side*7.56,4.65,z,.58,.24,.58,rose);
  }
 }
 // A vaulted, moonlit observatory, with actual stone moulding and stained glass.
 const gold=mat('#c9ad99',{metalness:.65,roughness:.31}),nacre=mat('#b1a2c6',{metalness:.22,roughness:.4}),dark=mat('#201e35',{roughness:.63});
 function arch(cx,cy,z,r,leg,m,t=.08,parent=group){
  const pts=[];pts.push(new T.Vector3(cx-r,cy-leg,z));
  for(let i=0;i<=48;i++){const a=Math.PI-i*Math.PI/48;pts.push(new T.Vector3(cx+r*Math.cos(a),cy+r*Math.sin(a),z));}
  pts.push(new T.Vector3(cx+r,cy-leg,z));return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts,false,'centripetal'),64,t,8,false),m,0,0,0,parent);
 }
 // Layered wall panels and ribs against the long walls.
 for(const side of [-1,1]){
  for(const z of [-5,-1,3,6.7]){
   box(side*7.83,2.4,z,.085,3.75,3.35,dark);
   const g=new T.Group();g.position.set(side*7.7,0,z);g.rotation.y=-side*Math.PI/2;group.add(g);
   arch(0,2.85,0,1.46,2.36,nacre,.075,g);arch(0,2.85,.045,1.31,2.23,gold,.024,g);
   for(const x of [-1.12,1.12])box(x,1.67,.02,.035,2.2,.045,gold,false,g);
  }
  box(side*7.56,4.96,0,.28,.32,16.7,nacre);
 }
 for(const z of [-7.8,-4.2,0,4.2,7.8]){
  // Flattened vaulted ribs across the ceiling; fully 3D, never in the walking path.
  const pts=[];for(let i=0;i<=48;i++){const a=Math.PI-i*Math.PI/48;pts.push(new T.Vector3(7.55*Math.cos(a),4.8+.44*Math.sin(a),z));}
  mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),48,.12,8,false),nacre,0,0,0);
  box(0,5.17,z,14.7,.06,.035,gold);
 }
 // A deep midnight window set within a carved arched surround.
 const windowM=new T.MeshBasicMaterial({color:'#161c38',fog:false});const windowO=mesh(new T.CircleGeometry(2.24,80),windowM,0,2.89,-8.36);
 ring(0,2.89,-8.31,2.29,.13,nacre);ring(0,2.89,-8.22,2.13,.025,gold);
 arch(0,2.75,-8.18,2.34,2.18,nacre,.095);arch(0,2.75,-8.11,2.48,2.18,gold,.027);
 const lunar=mesh(new T.SphereGeometry(1.03,48,32),mat('#fbe6c9',{emissive:'#f7cfaa',emissiveIntensity:.72,roughness:.85}),.22,3.27,-8.08);lunar.scale.z=.15;
 for(let i=0;i<93;i++){const a=i*2.399963,r=2.04*Math.sqrt((i+.5)/93),x=Math.cos(a)*r,y=2.89+Math.sin(a)*r;if(Math.hypot(x-.22,y-3.27)<1.08)continue;const star=mesh(new T.CircleGeometry(i%9===0?.027:.011,8),new T.MeshBasicMaterial({color:i%3===0?'#f8caac':'#d8dffd',toneMapped:false}),x,y,-8.30);}
 for(const x of [-1.52,1.52])box(x,2.89,-8.16,.033,3,.04,gold);
 box(0,.53,-8.18,4.9,.19,.33,nacre);
 // Recessed brass inlay and stone border frame the walkway, not a UI grid.
 for(const x of [-6.95,6.95])box(x,.017,0,.047,.02,15.7,gold);
 for(const z of [-7.8,7.8])box(0,.017,z,13.94,.02,.047,gold);
 for(let i=0;i<24;i++){const a=i*Math.PI/12;const d=mesh(new T.BoxGeometry(.085,.019,.31),gold,3.12*Math.cos(a),.025,3.12*Math.sin(a));d.rotation.y=-a+Math.PI/2;}
 // Reflecting/inlaid resonance pool, completely flush with the floor.
 const pool=mesh(new T.CircleGeometry(2.68,64),mat('#293c55',{metalness:.65,roughness:.21,emissive:'#547d98',emissiveIntensity:.33}),0,.015,0);pool.rotation.x=-Math.PI/2;
 ring(0,.035,0,2.72,.042,pearl,group,true);for(const r of [1.8,1.25,.55])ring(0,.023,0,r,.018,mint,group,true);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const dot=mesh(new T.OctahedronGeometry(.035),mint,Math.cos(a)*2.35,.04,Math.sin(a)*2.35);}
 // Crystal shelves; the real inventory is handled by the linked pedestal.
 function shelf(x,z,hue){
  box(x,.27,z,2.7,.54,1.05,soft,true);box(x,1.65,z-.43,2.72,2.8,.13,ink);
  for(const y of [.62,1.29,1.96]){box(x,y,z,2.7,.1,.95,rim);box(x,y+.055,z+.38,2.55,.025,.025,hue);}
  for(const side of [-1,1])box(x+side*1.34,1.67,z,.1,2.87,.94,pearl);
  box(x,3.07,z,2.83,.13,1.04,pearl);arch(x,2.76,z+.51,1.35,2.12,gold,.045);box(x,.14,z+.03,2.86,.22,1.13,nacre);box(x,3.19,z,2.92,.12,1.14,nacre);
 }
 function crystal(x,y,z,scale,m){
  const o=mesh(new T.OctahedronGeometry(.5,0),m,x,y,z);o.scale.set(.6*scale,1.65*scale,.7*scale);o.rotation.y=x*1.3;return o;
 }
 const stone=mat('#a7d8d7',{metalness:.22,roughness:.18,emissive:'#70bdc7',emissiveIntensity:.25,flatShading:true}),lilac=mat('#cabce8',{metalness:.2,roughness:.18,emissive:'#9780bf',emissiveIntensity:.32,flatShading:true});
 shelf(-5.4,-2.3,mint);sign('MATERIAL VAULT','110 · secure index',-5.4,2.89,-1.74,0,1.9);
 shelf(5.4,-2.3,rose);sign('ECHO LIBRARY','220 · memory shelf',5.4,2.89,-1.74,0,1.9);
 for(let row=0;row<3;row++)for(let i=0;i<3;i++){
  crystal(-6.25+i*.85,.97+row*.67,-2.22,.28+(i%2)*.1,i%2?lilac:stone);
  if(row!==1)for(let b=0;b<3;b++){const bx=4.55+i*.66+b*.11,h=.32+.06*((i+b+row)%3);box(bx,.70+row*.67+h/2,-2.22,.1,h,.3,[velvet,pearl,plum][(b+i)%3]);box(bx,.74+row*.67,-2.055,.065,.022,.009,gold);}
 }
 // Relic 247: a physical two-center interferometer occupying the central
 // shelf. Native thin-film iridescence (no extra renderer passes); the
 // molecule's rotation is tied to the interactive study, not an idle effect.
 const relic=new T.Group();relic.name='Relic 247 · photon interferometer';relic.position.set(5.4,1.35,-2.14);group.add(relic);
 const holo=new T.MeshPhysicalMaterial({color:'#e6e2ed',metalness:.52,roughness:.23,iridescence:.72,iridescenceIOR:1.36,iridescenceThicknessRange:[180,390],clearcoat:.6});
 box(0,.04,0,2.1,.08,.61,ink,false,relic);box(0,.085,0,1.9,.025,.52,holo,false,relic);
 ring(0,.29,0,.405,.021,gold,relic,true);ring(0,.29,0,.31,.009,mint,relic,true);
 const molecule=new T.Group();molecule.name='Relic 247 · molecular axis';molecule.position.y=.29;relic.add(molecule);
 box(0,0,0,.58,.039,.039,holo,false,molecule);
 for(const x of [-.29,.29]){sphere(x,0,0,.123,.123,.123,holo,molecule);sphere(x,.005,.02,.056,.056,.056,x<0?mint:rose,molecule);}
 // Fixed beam direction, with two small lens holders on the same plinth.
 for(const x of [-.85,.85]){mesh(new T.CylinderGeometry(.08,.10,.25,16),gold,x,.15,0,relic);const lens=ring(x,.31,0,.105,.025,holo,relic);lens.rotation.y=Math.PI/2;}
 const beam=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(-.85,.29,0),new T.Vector3(.85,.29,0)]),new T.LineBasicMaterial({color:'#b9f2dd',transparent:true,opacity:.58,toneMapped:false}));relic.add(beam);
 sign('247','photon interferometer',0,.13,.33,0,.72,relic);
 function setRelicAngle(angle){if(Number.isFinite(angle))molecule.rotation.y=-Math.max(0,Math.min(180,angle))*Math.PI/180;}
 setRelicAngle(45);
 for(const x of [-6.8,6.8])for(const z of [-6.5,5.7]){box(x,.2,z,.9,.4,.9,rim,true);crystal(x,1.1,z,1.2,x<0?stone:lilac);}
 // Prism organ: an original set of elongated glass resonators, with color-
 // mapped internal reflected rays. Static light, no flashing or strobing.
 const organ=new T.Group();organ.name='Prism organ';organ.position.set(-4.2,0,4.6);group.add(organ);
 box(-4.2,.24,4.6,2.65,.48,1.24,ink,true);
 box(0,.49,0,2.78,.10,1.34,rim,false,organ);
 const resonators=[];
 for(const [i,[x,z,h,r,tilt]] of [[0,[-.91,.16,1.2,.23,-.12]],[1,[-.34,-.13,1.65,.28,-.07]],[2,[.37,-.15,1.96,.32,.08]],[3,[.91,.19,1.1,.21,.18]]]){
  const g=new T.Group();g.position.set(x,.55,z);g.rotation.z=tilt;g.rotation.y=i*.8;organ.add(g);
  const shell=new T.MeshStandardMaterial({color:'#bfd9ed',metalness:.1,roughness:.18,transparent:true,opacity:.15,depthWrite:false,side:T.DoubleSide});
  const shaft=h*.78,tip=h-shaft;
  const body=mesh(new T.CylinderGeometry(r,r*.78,shaft,6,1,true),shell,0,shaft/2,0,g);
  const cap=mesh(new T.ConeGeometry(r,tip,6,1,true),shell,0,shaft+tip/2,0,g);
  const edges=new T.LineBasicMaterial({color:'#b5e4f4',transparent:true,opacity:.65,toneMapped:false});
  for(const part of [body,cap]){const border=new T.LineSegments(new T.EdgesGeometry(part.geometry,18),edges);border.position.copy(part.position);g.add(border);}
  const rays=[];
  for(let j=0;j<15;j++){
   const a=j*2.399963,b=a+2.1,c=b+1.7;
   const vertices=[new T.Vector3(Math.cos(a)*r*.64,shaft*(.08+(j%4)*.13),Math.sin(a)*r*.64),new T.Vector3(Math.cos(b)*r*.72,shaft*(.7+(j%3)*.1),Math.sin(b)*r*.72),new T.Vector3(Math.cos(c)*r*.55,shaft*(.27+(j%5)*.08),Math.sin(c)*r*.55)];
   const m=new T.LineBasicMaterial({color:'#89d9ef',transparent:true,opacity:.83,toneMapped:false});const line=new T.Line(new T.BufferGeometry().setFromPoints(vertices),m);g.add(line);rays.push(m);
  }
  resonators.push({shell,edges,rays});
 }
 function lightOrgan(notes){const palette=notes.length?notes.map(noteColor):['#69677e'];for(const [i,r] of resonators.entries()){const c=palette[i%palette.length];r.shell.color.set(c);r.edges.color.set(c);r.edges.opacity=notes.length?.8:.32;r.rays.forEach((m,j)=>{m.color.set(palette[(i+j)%palette.length]);m.opacity=notes.length?.88:.18;});}}
 lightOrgan([0,7]);
 // A small pink FM-1 controller is physically on the organ's front shelf;
 // Use opens the actual existing FM-1 software instrument.
 const synth=new T.Group();synth.name='FM-1 controller';synth.position.set(0,.62,-.72);synth.rotation.y=Math.PI;organ.add(synth);
 box(0,0,0,1.38,.17,.73,mat('#dfb1b2',{roughness:.48}),false,synth);
 box(-.18,.095,-.17,.3,.018,.25,ink,false,synth);
 box(-.18,.108,-.17,.23,.004,.18,mint,false,synth);
 for(let k=0;k<6;k++)mesh(new T.CylinderGeometry(.045,.055,.085,12),ink,.23+(k%3)*.14,.12,-.26+Math.floor(k/3)*.16,synth);
 for(let k=0;k<14;k++)box(-.59+k*.09,.11,.12,.073,.047,.31,cream,false,synth);
 for(let k=0;k<13;k++)if(![2,6,9].includes(k))box(-.55+k*.09,.143,.04,.043,.042,.17,ink,false,synth);
 sign('PRISM ORGAN','sound into color',0,.37,-.65,Math.PI,1.3,organ);
 // Soft couch, cushions, lamp and a physical sitting pose.
 box(4.7,.22,3.85,2.65,.44,1.55,velvet,true);box(4.7,.52,4.46,2.65,.58,.29,plum);box(4.7,.46,3.7,2.35,.17,1.05,pearl);
 for(const x of [3.7,5.68]){box(x,.69,3.84,.55,.38,.6,velvet);sphere(x,.88,3.84,.28,.13,.27,rose);}
 box(6.4,.39,3.97,.5,.78,.5,rim,true);sphere(6.4,.96,3.97,.25,.29,.25,mint);sign('REST ALCOVE','no hurry',4.7,1.83,4.46,0,2.4);
 // White Koala NPC. Original soft, rounded plush geometry, not a borrowed model.
 const dais=mesh(new T.CylinderGeometry(1.28,1.42,.15,64),nacre,0,.075,-5.9);ring(0,.16,-5.9,1.2,.025,gold,group,true);const koala=new T.Group();koala.name='White Koala';koala.position.set(0,.15,-5.9);group.add(koala);
 let rig=null;
 if(koalaFactory){rig=koalaFactory({white:true});rig.root.scale.setScalar(1.28);koala.add(rig.root);}else {
 sphere(0,.57,0,.37,.52,.29,cream,koala);
 for(const side of [-1,1]){sphere(side*.42,1.28,0,.27,.28,.19,cream,koala);sphere(side*.46,1.27,.126,.16,.17,.08,plum,koala);sphere(side*.28,.42,.17,.15,.23,.15,cream,koala);sphere(side*.24,.15,.19,.2,.14,.23,cream,koala);}
 sphere(0,1.15,.045,.44,.38,.34,cream,koala);for(const x of [-.16,.16]){sphere(x,1.18,.346,.045,.055,.028,ink,koala);sphere(x-.01,1.20,.368,.014,.016,.009,pearl,koala);}
 sphere(0,1.075,.365,.09,.128,.074,plum,koala);ring(0,.91,.015,.31,.022,mint,koala,true);
 sphere(0,.87,.31,.075,.07,.038,mint,koala);}sign('WHITE KOALA','guide · online',0,.30,-4.64,0,1.2);
 // Portal / sealed chamber geometry. Return doorway always remains in sight.
 function doorway(x,z,yaw,title,subtitle,color,parent=group){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;parent.add(g);
  mesh(new T.BoxGeometry(1.65,2.44,.10),mat('#51496a',{emissive:'#7973ae',emissiveIntensity:.23}),0,1.30,0,g);
  for(const side of [-1,1]){mesh(new T.BoxGeometry(.15,2.65,.2),pearl,side*.94,1.325,.02,g);mesh(new T.BoxGeometry(.036,2.48,.03),color,side*.82,1.26,.105,g);}
  mesh(new T.BoxGeometry(2.02,.16,.2),pearl,0,2.65,.02,g);ring(0,1.48,.11,.38,.025,color,g);ring(0,1.48,.115,.26,.011,pearl,g);
  const diamond=mesh(new T.OctahedronGeometry(.14),color,0,1.48,.15,g);
  sign(title,subtitle,0,3.02,.08,0,2.7,g);return {g,diamond};
 }
 const backDoor=doorway(0,7.95,Math.PI,'RETURN','same place · same path',mint);
 const future=doorway(-4.5,-7.95,0,'SEALED','330 · unresolved',rose);
 light('#f6dbfe',0,4.6,-5,78,13);light('#b8ffed',-5,3,0,62,11);light('#fbd7e9',5,3,2,68,11);light('#f5e8f4',0,4,5,55,12);light('#ffd6ba',0,2.8,-7.1,35,7);for(const side of [-1,1])for(const z of [-5,1,6.5]){const x=side*7.35;box(x,2.3,z,.23,.85,.24,gold);sphere(x,2.63,z,.16,.31,.16,cream);light('#ffdccc',x,2.65,z,12,4.2);}
 const starGeo=new T.BufferGeometry(),stars=[];for(let i=0;i<130;i++){const a=i*2.399963;const r=6.5*Math.sqrt((i+.5)/130);stars.push(Math.cos(a)*r,5.23,Math.sin(a)*r);}
 starGeo.setAttribute('position',new T.Float32BufferAttribute(stars,3));const star=new T.Points(starGeo,new T.PointsMaterial({color:'#f5ddfc',size:.043,transparent:true,opacity:.8}));group.add(star);
 
 return {group,lightOrgan,setRelicAngle,backDoor,future,koala,createEntry:(x,z)=>doorway(x,z,Math.PI/2,'ZEPTOVERSE','quiet threshold',mint,scene),update(time,quiet){if(!quiet){backDoor.diamond.rotation.y=time*.27;future.diamond.rotation.y=-time*.21;if(rig)rig.idle(time,false);else koala.position.y=.15+.013*Math.sin(time*1.4);}}};
}
