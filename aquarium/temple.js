// Original Lantern Tide sanctuary architecture, with no borrowed game assets.
import * as T from 'three';
export const SEALS=[
 {id:'moon',palette:'pearl',hint:'Moon pearl — silver light reflected at midnight.',name:'Moon Seal'},
 {id:'lantern',palette:'gold',hint:'Amber dusk — warm light at the edge of the day.',name:'Ember Seal'},
 {id:'prism',palette:'jade',hint:'Jade current — green light under the living leaves.',name:'Jade Seal'},
 {id:'garden',palette:'rose',hint:'Rose lantern — the color of a flower opening on water.',name:'Bloom Seal'}
];
export function createRitual(){
 const awakened=new Set();
 return {has:id=>awakened.has(id),get count(){return awakened.size},get complete(){return awakened.size===SEALS.length},attune(id,palette){const s=SEALS.find(s=>s.id===id);if(!s)return {ok:false,message:'No seal here.'};if(awakened.has(id))return {ok:true,already:true,message:s.name+' is already awake.'};if(palette!==s.palette)return {ok:false,message:'The inscription reads: '+s.hint};awakened.add(id);return {ok:true,complete:awakened.size===SEALS.length,message:awakened.size===SEALS.length?'All four seals are awake. The moonwell answers.':s.name+' awakened · '+awakened.size+'/4'};}};
}
const fract=x=>x-Math.floor(x);
const rand=(n)=>fract(Math.sin(n*127.1+311.7)*43758.5453);
function stoneTexture(kind){
 const n=256,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,rows=kind==='floor'?4:5,h=n/rows,w=kind==='floor'?64:128,row=Math.floor(y/h),u=(x+row*w/2)%w,v=y%h;
  const edge=Math.min(u,w-u,v,h-v),grain=rand(i)*12+6*Math.sin(x*.14+y*.05)+4*Math.sin(x*.11-y*.22),shift=rand(row*13+Math.floor((x+row*w/2)/w))*22;
  const seam=edge<2.1? .56:edge<4.1?.78:1;
  const moss=Math.max(0,Math.sin(x*.057+1.3)*Math.sin(y*.083)+.2)*(edge<8?21:8);
  data[i]=Math.max(0,(137+grain+shift-moss)*seam);data[i+1]=Math.max(0,(143+grain+shift+moss*.7)*seam);data[i+2]=Math.max(0,(129+grain+shift-moss*.6)*seam);data[i+3]=255;
 }
 const tx=new T.DataTexture(data,n,n,T.RGBAFormat);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(kind==='floor'?3:3,kind==='floor'?3:1.7);tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.generateMipmaps=true;tx.needsUpdate=true;return tx;
}
function archShape(r,spring,base=0){
 const s=new T.Shape();s.moveTo(-r,base);s.lineTo(r,base);s.lineTo(r,spring);s.absarc(0,spring,r,0,Math.PI,false);s.lineTo(-r,base);s.closePath();return s;
}
function wedge(r,t,a,b,depth=.22){
 const s=new T.Shape();s.moveTo(Math.cos(a)*r,Math.sin(a)*r);s.absarc(0,0,r,a,b,false);s.lineTo(Math.cos(b)*(r+t),Math.sin(b)*(r+t));s.absarc(0,0,r+t,b,a,true);s.closePath();return new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:1,curveSegments:10,steps:1});
}
// Bake the immobile masonry into material batches. The animated core, water,
// leaf instances and light sources remain independent. This cuts hundreds of
// draw calls without changing any collision footprint or visual geometry.
function batchStatic(root,exclude){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),groups=new Map();
 root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.isShaderMaterial||Array.isArray(o.material)||exclude.has(o))return;for(let p=o.parent;p&&p!==root;p=p.parent)if(exclude.has(p))return;const g=o.geometry;if(!g.attributes.position||!g.attributes.normal||!g.attributes.uv)return;const rows=groups.get(o.material)||[];rows.push(o);groups.set(o.material,rows);});
 for(const [mat,rows] of groups){if(rows.length<3)continue;let count=0;const clones=rows.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));count+=g.attributes.position.count;return g;});const pos=new Float32Array(count*3),norm=new Float32Array(count*3),uv=new Float32Array(count*2);let at=0;for(const g of clones){pos.set(g.attributes.position.array,at*3);norm.set(g.attributes.normal.array,at*3);uv.set(g.attributes.uv.array,at*2);at+=g.attributes.position.count;g.dispose();}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(norm,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.computeBoundingSphere();const batch=new T.Mesh(geo,mat);batch.name='Temple masonry · '+rows.length+' details';root.add(batch);for(const o of rows)o.removeFromParent();}
}
export function buildTemple({G,add,box,cyl,ring,globe,lamp,m,trim,colliders,cx,cz,quality}){
 const stone=m('#94a48b',{map:stoneTexture('wall'),roughness:.94}),floor=m('#748d78',{map:stoneTexture('floor'),roughness:.9}),cream=m('#a0b096',{roughness:.79}),pale=m('#cbd3b5',{roughness:.72}),dark=m('#233a3a',{roughness:.94}),moss=m('#425b3c',{roughness:1}),bronze=m('#8c754c',{metalness:.58,roughness:.45});
 const glow=m('#9debd6',{emissive:'#53c8a6',emissiveIntensity:1.7,roughness:.4}),blue=m('#91e1f5',{emissive:'#61aecd',emissiveIntensity:1.4}),amber=m('#f8ca82',{emissive:'#f0a54f',emissiveIntensity:1.3});
 const gem=new T.MeshPhysicalMaterial({color:'#b7ecd9',metalness:.36,roughness:.19,iridescence:.98,iridescenceIOR:1.6,iridescenceThicknessRange:[100,390],clearcoat:1,emissive:'#266c65',emissiveIntensity:.3});
 const poolLight=new T.MeshBasicMaterial({color:'#184746',toneMapped:false}),shade=new T.MeshBasicMaterial({color:'#0b252c',toneMapped:false}),far=new T.MeshBasicMaterial({color:'#124346',toneMapped:false}),moonMat=new T.MeshBasicMaterial({color:'#f6e0ad',toneMapped:false});
 box(0,-.13,0,16,.26,17,floor);box(-8,2.8,0,.22,5.6,17,stone,true);box(8,2.8,0,.22,5.6,17,stone,true);box(0,2.8,-8.5,16,5.6,.22,stone,true);box(0,2.8,8.5,16,5.6,.22,stone,true);box(0,5.58,0,16,.1,17,dark);
 // Paving, a compass rose, and softly lit engravings guide the eye.
 for(const x of [-2.2,2.2]){box(x,.007,0,.085,.012,16.3,bronze);box(x+.15,.012,0,.021,.014,16.3,glow);}
 for(const z of [-5,2.8]){ring(0,.022,z,2.23,.038,bronze);ring(0,.027,z,2.36,.015,glow);}
 for(const e of [{x:-4.9,z:-1.25},{x:4.9,z:-1.25}])ring(e.x,.02,e.z,1.72,.026,bronze);
 for(let i=0;i<16;i++){const a=i*Math.PI/8,o=box(Math.cos(a)*2.43,.020,-5+Math.sin(a)*2.43,.075,.015,.28,i%4===0?glow:bronze);o.rotation.y=-a+Math.PI/2;}
 const windowGroup=(x,z,yaw,r=1.02,spring=2.9,bottom=.78)=>{
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;G.add(g);
  add(new T.ShapeGeometry(archShape(r,spring,bottom)),shade,0,0,0,g);
  add(new T.ShapeGeometry(archShape(r-.17,spring-.045,bottom+.14)),far,0,0,.009,g);
  // Layer silhouettes of an imagined forest, all cut to fit inside the arch.
  for(let i=0;i<5;i++){const dx=(i-2)*r*.28,h=1.15+rand(i*33+z)*1.35;box(dx,bottom+.18+h/2,.035,.09+rand(i+3)*.07,h,.035,dark,false,g);globe(dx,bottom+.25+h,.05,.30,.67,.035,poolLight,g);}
  // Carved voussoirs and a rhythm of radial join lines.
  for(let j=0;j<11;j++){const a=j*Math.PI/11+.012,b=(j+1)*Math.PI/11-.012;add(wedge(r,.27,a,b,.20),j%3===0?pale:cream,0,spring,.045,g);}
  for(const s of [-1,1]){box(s*(r+.137),bottom+(spring-bottom)/2,.15,.27,spring-bottom,.28,cream,false,g);box(s*(r+.137),bottom+.075,.18,.39,.17,.38,pale,false,g);}
  box(0,bottom-.055,.15,r*2+.7,.20,.48,cream,false,g);
  return g;
 };
 for(const s of [-1,1]){
  box(s*7.7,.22,0,.42,.44,16.6,cream);
  for(const z of [-5.75,-1.25,3.25]){
   windowGroup(s*7.87,z,-s*Math.PI/2,1.26,3.1,.62);
   // Pillars flank each recess without interrupting the walkable floor.
   const px=s*7.45,pz=z-1.88;
   colliders.push({minX:cx+px-.44,maxX:cx+px+.44,minZ:cz+pz-.44,maxZ:cz+pz+.44});
   cyl(px,.22,pz,.41,.50,.44,cream,G,10);cyl(px,2.7,pz,.26,.32,4.7,stone,G,10);cyl(px,4.93,pz,.46,.32,.36,pale,G,10);
   for(const y of [.65,1.0,4.35,4.62])ring(px,y,pz,.32,.033,bronze);
  }
 }
 // A shallow barrel vault with hand-cut elliptical stone ribs. The ceiling
 // shape reads as a temple rather than a modern gallery with flat coves.
 const roofPos=[],roofUV=[],roofIndex=[],n=32;
 for(let j=0;j<=n;j++){const a=j*Math.PI/n,x=7.86*Math.cos(a),y=3.94+1.52*Math.sin(a);roofPos.push(x,y,-8.25,x,y,8.25);roofUV.push(j/n,0,j/n,1);if(j<n){const k=j*2;roofIndex.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const roofGeo=new T.BufferGeometry();roofGeo.setAttribute('position',new T.Float32BufferAttribute(roofPos,3));roofGeo.setAttribute('uv',new T.Float32BufferAttribute(roofUV,2));roofGeo.setIndex(roofIndex);roofGeo.computeVertexNormals();const roofMat=stone.clone();roofMat.side=T.DoubleSide;add(roofGeo,roofMat,0,0,0);
 for(const z of [-6.9,-2.5,1.9,6.4])for(let j=0;j<20;j++){const a=j*Math.PI/20+.002,b=(j+1)*Math.PI/20-.002,o=add(wedge(1,.036,a,b,.26),j%5===0?pale:cream,0,3.94,z-.13);o.scale.set(7.58,1.38,1);}
 // Bronze-and-glass hanging lanterns, warm against the cool living water.
 const candle=m('#efc482',{emissive:'#f4bd6d',emissiveIntensity:1.25,roughness:.27});
 for(const x of [-3.65,3.65])for(const z of [-5.9,3.55]){
  const y=3.65;cyl(x,4.24,z,.025,.025,.9,bronze,G,8);
  const lantern=add(new T.OctahedronGeometry(.26),candle,x,y,z);lantern.scale.set(.75,1.65,.75);
  ring(x,y-.25,z,.17,.026,bronze);ring(x,y+.25,z,.17,.026,bronze);
  for(let j=0;j<4;j++){const a=j*Math.PI*.5;cyl(x+Math.cos(a)*.165,y,z+Math.sin(a)*.165,.016,.016,.49,bronze,G,6);}
  const cap=cyl(x,y+.31,z,.070,.20,.13,bronze,G,8);
 }
 // The sanctuary's focal point: giant moonwell and a relief of four currents.
 const central=windowGroup(0,-8.31,0,2.48,2.48,.10);
 add(new T.CircleGeometry(.84,64),moonMat,0,3.80,.065,central);
 const moonRing=add(new T.TorusGeometry(1.02,.045,8,64),trim,0,3.80,.095,central);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const o=add(new T.OctahedronGeometry(i%3===0?.075:.037),glow,Math.cos(a)*1.17,3.80+Math.sin(a)*1.17,.10,central);o.scale.y=1.9;}
 // Mountain silhouettes and a little horizon below the moon.
 const mountain=new T.Shape();mountain.moveTo(-2.28,.35);mountain.lineTo(-2.28,1.15);mountain.lineTo(-1.42,2.0);mountain.lineTo(-.56,1.33);mountain.lineTo(.25,1.95);mountain.lineTo(1.25,1.17);mountain.lineTo(2.28,1.85);mountain.lineTo(2.28,.35);mountain.closePath();add(new T.ShapeGeometry(mountain),shade,0,0,.11,central);
 // Two silver-green streams; soft moving filaments, no bright flashing.
 const streamMat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:{value:0},energized:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 vUv; uniform float time; uniform float energized; void main(){float f=0.5+0.5*sin(vUv.x*63.0+sin(vUv.y*8.0-time*.8)*2.0); float g=0.5+0.5*sin(vUv.y*55.0+time*2.1+vUv.x*9.0); float a=0.15+0.2*f+0.12*g; vec3 c=mix(vec3(.11,.55,.56),vec3(.73,.96,.86),f*.6+energized*.2); gl_FragColor=vec4(c,a*smoothstep(0.0,.09,vUv.x)*(1.0-smoothstep(.91,1.0,vUv.x)));}'});
 for(const s of [-1,1]){
  windowGroup(s*5,-8.29,0,1.06,3.3,.68);
  box(s*5,4.07,-7.89,1.55,.22,.68,cream);box(s*5,.21,-7.78,1.75,.42,1.0,stone);
  add(new T.PlaneGeometry(1.02,3.56),streamMat,s*5,2.15,-7.78);
  box(s*5,.49,-7.71,1.55,.055,.72,glow);
  lamp(s*5,2.1,-7.4,'#7cdcc7',15,5.5);
 }
 // Stone benches and a return doorway carved with a unique sun-and-water emblem.
 for(const s of [-1,1]){box(s*5.5,.28,5.45,2.2,.56,1.02,stone,true);box(s*5.5,.64,5.45,2.35,.16,1.08,pale);for(const dx of [-.83,.83])box(s*5.5+dx,.3,5.45,.29,.55,.89,cream);}
 const exit=windowGroup(0,8.29,Math.PI,.92,2.14,.08);add(new T.TorusGeometry(.34,.037,8,48),glow,0,1.36,.18,exit);
 // Edged slate leaves, wall ivy and ferns, drawn as lightweight instanced geometry.
 const leafShape=new T.Shape();leafShape.moveTo(0,0);leafShape.quadraticCurveTo(.37,.30,0,.81);leafShape.quadraticCurveTo(-.37,.30,0,0);
 const leaves=[],leafGeo=new T.ShapeGeometry(leafShape,5),leafMat=m('#87a361',{side:T.DoubleSide,roughness:.95});
 const vineMat=m('#344b32',{roughness:.9});
 for(const s of [-1,1])for(let j=0;j<7;j++){
  const z=-7.2+j*2.35,x=s*7.2,length=.95+rand(j+s*100)*1.8,pts=[];
  for(let k=0;k<7;k++){const y=5.2-k*length/6,zz=z+Math.sin(k*.9+j)*.21;pts.push(new T.Vector3(x,y,zz));for(const d of [-1,1])leaves.push({x:x-s*.09,y,z:zz+d*.05,ry:-s*Math.PI/2+.25*d,rz:d*(.45+rand(k+j*11)*.7)+Math.PI,scale:.27+rand(k*9+j)*.29,c:j+k});}
  add(new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,.018,4,false),vineMat,0,0,0);
 }
 for(const s of [-1,1])for(const z of [-7.1,-4.0,.95,4.5,7.1]){
  const x=s*(6.75+rand(z*4)*.35);globe(x,.06,z,.43,.16,.32,moss);for(let k=0;k<12;k++){const a=k*2.399963;leaves.push({x:x+Math.cos(a)*.12,y:.12,z:z+Math.sin(a)*.12,ry:a,rz:(rand(k*23+z)-.5)*1.7,scale:.58+rand(k+z)*.35,c:k});}
 }
 // Broad fronds from the two rear alcoves and little gardens by the door.
 for(const [x,z] of [[-3.4,-7.66],[3.4,-7.66],[-3.1,6.55],[3.1,6.55],[-6.45,-.1],[6.45,-.1]]){
  globe(x,.06,z,.50,.17,.39,moss);for(let k=0;k<16;k++){const a=k*2.399963;leaves.push({x:x+.19*Math.cos(a),y:.10,z:z+.19*Math.sin(a),ry:a,rz:(rand(k*47+z)-.5)*1.8,scale:.65+rand(k+z)*.45,c:k});}
 }
 const leafInstance=new T.InstancedMesh(leafGeo,leafMat,leaves.length),dummy=new T.Object3D(),color=new T.Color();
 leaves.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(-.25,p.ry,p.rz);dummy.scale.setScalar(p.scale);dummy.updateMatrix();leafInstance.setMatrixAt(i,dummy.matrix);color.set(['#79975a','#416f51','#a5b976','#486c41'][p.c%4]);leafInstance.setColorAt(i,color);});G.add(leafInstance);
 // Luminous crystal clusters instead of artificial spotlights.
 for(const [x,z] of [[-6.82,-6.9],[6.8,-6.9],[-6.85,6.5],[6.8,6.5]]){
  for(let i=0;i<4;i++){const a=i*2.4,rr=i===0?0:.28,o=add(new T.OctahedronGeometry(.22+i*.033,0),gem,x+Math.cos(a)*rr,.38+i*.08,z+Math.sin(a)*rr);o.scale.set(.8,2.2+i*.2,.7);o.rotation.set(.17*Math.sin(a),a,-.17*Math.cos(a));}
  // Emissive crystal faces rather than an additional per-fragment point light.
 }
 const relic=new T.Group();relic.name='Moonwell core';relic.position.set(0,3.66,-7.6);G.add(relic);
 const core=add(new T.OctahedronGeometry(.42,0),gem,0,0,0,relic);core.scale.y=1.5;
 const coreRing=add(new T.TorusGeometry(.76,.032,8,48),trim,0,0,0,relic);coreRing.rotation.set(.3,.3,.2);
 const coreLight=lamp(0,0,.3,'#93f6dc',4,5,relic);
 const motesGeo=new T.BufferGeometry(),pts=[];for(let i=0;i<52;i++)pts.push((rand(i*3)-.5)*13.5,.75+rand(i*3+1)*3.7,(rand(i*3+2)-.5)*14);
 motesGeo.setAttribute('position',new T.Float32BufferAttribute(pts,3));const motes=new T.Points(motesGeo,new T.PointsMaterial({color:'#dce8ba',size:.035,transparent:true,opacity:.65,depthWrite:false}));G.add(motes);
 lamp(0,4.7,5,'#f5d5a1',28,10);lamp(0,4.6,-5,'#a1ede1',43,11);lamp(-5,3.65,0,'#bbdca5',30,10);lamp(5,3.65,0,'#86d9e8',30,10);
 batchStatic(G,new Set([relic,moonRing]));
 return {stone,cream,pale,dark,moss,bronze,glow,blue,amber,gem,update(t,complete,quiet){streamMat.uniforms.time.value=quiet?0:t;streamMat.uniforms.energized.value=complete?1:0;coreLight.intensity=complete?18:4;core.material.emissiveIntensity=complete?1.4:.3;if(!quiet){core.rotation.y=t*.19;core.rotation.z=.16*Math.sin(t*.35);motes.rotation.y=t*.018;}else {core.rotation.y=0;core.rotation.z=0;}coreRing.scale.setScalar(complete?1.17:1);moonRing.material=complete?glow:trim;}}; 
}
