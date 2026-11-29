import * as T from '../../squish/vendor/three.module.js';
import { SoftwareRenderer } from './software.js?v=3';

const $ = id => document.getElementById(id);
const specimens = [
 {name:'Animal cell', icon:'✺', color:'#d99cff', size:'10–30 µm', type:'Eukaryote', intro:'A flexible, membrane-bound cell. Specialized compartments cooperate to make proteins, produce usable energy and maintain the cell.', parts:[
 ['Cell membrane','#a8e6ff','A thin lipid bilayer that regulates movement of substances into and out of the cell.'],
 ['Nucleus','#cdb1ff','Contains most of the cell’s DNA and helps regulate gene expression.'],
 ['Nucleolus','#f9a7d7','A region inside the nucleus where ribosomal RNA is produced and ribosome assembly begins.'],
 ['Mitochondria','#ffb77f','Produce much of the cell’s ATP through cellular respiration. Their folded inner membranes increase surface area.'],
 ['Endoplasmic reticulum','#6fe6d7','A network of membranes. Rough ER bears ribosomes for protein synthesis; smooth ER makes lipids and has other functions.'],
 ['Golgi apparatus','#f4a0dd','Modifies, sorts and packages proteins and lipids for delivery.'],
 ['Ribosomes','#f9e6ad','Build proteins by translating messenger RNA.'],
 ['Lysosomes','#9bd5fa','Contain enzymes that break down cellular waste and recycle materials.']
 ], build: animal},
 {name:'Plant cell',icon:'✿',color:'#a5e991',size:'10–100 µm',type:'Eukaryote',intro:'A structured, photosynthetic cell with a sturdy cell wall, a large central vacuole and chloroplasts.',parts:[
 ['Cell wall','#b0ee9a','A cellulose-rich layer outside the membrane that supports and protects the cell.'],
 ['Cell membrane','#86ebcf','A selective barrier just inside the wall.'],
 ['Central vacuole','#99c4ff','Stores water and other substances and helps maintain turgor pressure.'],
 ['Nucleus','#d2a5ff','Contains most of the cell’s genetic information.'],
 ['Chloroplasts','#86efad','Use light energy to make sugars; internal thylakoid membranes contain photosynthetic pigments.'],
 ['Mitochondria','#ffc28c','Generate ATP through cellular respiration, including in plant cells.']
 ], build: plant},
 {name:'Bacterial cell',icon:'⌁',color:'#9aeade',size:'0.5–5 µm',type:'Prokaryote',intro:'Bacteria lack a membrane-bound nucleus. This rod-shaped example illustrates common structures; not every bacterium has all of these features.',parts:[
 ['Cell envelope','#9af3d4','The cell membrane and cell wall protect the bacterium and regulate exchange. Some bacteria also have an outer membrane.'],
 ['Nucleoid','#ffb2d9','A region of cytoplasm containing the main bacterial chromosome, without a surrounding nuclear membrane.'],
 ['Plasmid','#d3a5ff','A small DNA molecule that can replicate separately from chromosomal DNA.'],
 ['Ribosomes','#ffe4a6','Translate RNA into proteins in the cytoplasm.'],
 ['Pili / fimbriae','#a8caff','Short surface appendages can help bacteria attach to surfaces or exchange DNA.'],
 ['Flagellum','#f8afe7','A rotating filament can propel certain bacteria through liquid.']
 ],build:bacterium},
 {name:'Neuron',icon:'✶',color:'#c4b4ff',size:'Soma ~10–50 µm',type:'Eukaryote',intro:'A specialized nerve cell that receives, processes and sends signals. Axons can extend far beyond the cell body.',parts:[
 ['Cell body (soma)','#c6a8ff','Contains much of the machinery needed to keep the neuron alive.'],
 ['Nucleus','#f4b7f1','Houses DNA and helps regulate cellular activity.'],
 ['Dendrites','#84dff7','Branched extensions that typically receive incoming signals.'],
 ['Axon','#facb90','Conducts electrical impulses away from the cell body toward axon terminals.'],
 ['Myelin sheath','#a7f2d9','Insulating layers made by glial cells around many axons; they help signals travel efficiently.'],
 ['Axon terminals','#ffc3e6','Specialized endings communicate with other cells, often using neurotransmitters.']
 ],build:neuron},
 {name:'Sperm cell',icon:'∿',color:'#8fd6ff',size:'~50–60 µm long',type:'Gamete · eukaryote',intro:'A motile reproductive cell with a compact head, an energy-rich midpiece and a long flagellum.',parts:[
 ['Head membrane','#a9eaff','The plasma membrane surrounds and protects the sperm cell.'],
 ['Nucleus','#8eafff','The head contains a densely packed haploid set of chromosomes.'],
 ['Acrosome','#d0f7ff','A cap-like structure on the front of the head involved in penetration of the egg’s surrounding layers.'],
 ['Midpiece','#f4afe0','Contains a sheath of mitochondria that contributes energy for movement.'],
 ['Flagellum','#8bd9ff','A flexible tail whose internal microtubule machinery produces beating motions.']
 ],build:sperm},
 {name:'Yeast cell',icon:'◉',color:'#ffce9f',size:'~3–10 µm',type:'Fungus · eukaryote',intro:'A single-celled fungus. Many yeasts reproduce by budding, producing a smaller cell that eventually separates.',parts:[
 ['Cell wall','#ffcd9d','A strong outer layer rich in glucans and other polysaccharides.'],
 ['Cell membrane','#f7aaaf','The selective lipid barrier inside the fungal wall.'],
 ['Nucleus','#d1a8ff','Contains chromosomes and regulates gene expression.'],
 ['Vacuole','#9fd4ff','Helps with storage, degradation and regulation of the internal environment.'],
 ['Mitochondria','#ffb181','Produce ATP via respiratory metabolism.'],
 ['Bud','#f4c1f8','A new daughter cell growing from the mother cell.']
 ],build:yeast},
 {name:'Blood cells',icon:'♥',color:'#fa9eb0',size:'RBC ~7–8 µm',type:'Human blood',intro:'Blood contains several cell types plus tiny cell fragments called platelets. This slide compares a red cell, a white cell and platelets.',parts:[
 ['Red blood cell','#fa778e','A mature human red blood cell has no nucleus. Its biconcave shape supports gas exchange and flexibility; hemoglobin transports oxygen.'],
 ['White blood cell','#dce3ff','White blood cells participate in immune defense. This schematic shows a granulocyte.'],
 ['Lobed nucleus','#bda4ff','A neutrophil has a multi-lobed nucleus, unlike a mature red blood cell.'],
 ['Granules','#f4c6ed','Neutrophils contain granules with molecules that help defend against microbes.'],
 ['Platelets','#fbd3a0','Small fragments derived from megakaryocytes that help form clots and stop bleeding.']
 ],build:blood}
];
let renderer, scene, camera, root, records=[],anchors=[],active=0,selected=0,inside=true,labels=true,spinning=false,isolated=false,zoom=1,rotX=.16,rotY=-.24,pointers=new Map(),lastDistance=0,down=null,dirty=true;
const raster=$('cell'), viewport=$('viewport'), controls=['minus','plus','reset','spin','labels','inside','isolate','motion'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let life=!reduced.matches,shownX=.16,shownY=-.24,shownZoom=1,lastFrame=0,quizMode=false,challenge=null,challengeSolved=false,signal=null,transitionTimer=0;
let discoveries=new Set();
try{discoveries=new Set(JSON.parse(localStorage.getItem('cymatic-microlab-discoveries-v1')||'[]').filter(x=>typeof x==='string'));}catch{}
const motionNotes=['Organelles gently working','Chloroplasts and cell activity','Flagellum turning','A traveling nerve signal','Flagellum swishing','A growing yeast bud','Cells drifting'];
const random=(()=>{let seed=1;return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};})();
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const color=(id)=>specimens[active].parts[id][1];
function material(c,options={}){
 return new T.MeshPhysicalMaterial({color:c,roughness:.36,metalness:.08,clearcoat:.54,clearcoatRoughness:.25,emissive:c,emissiveIntensity:.055,...options});
}
function add(geo,id,pos=[0,0,0],scale=[1,1,1],opts={}){
 const c=opts.color||color(id), mat=material(c,opts.shell?{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide,roughness:.22,clearcoat:.85}:opts.material);
 const mesh=new T.Mesh(geo,mat);mesh.position.set(...pos);mesh.scale.set(...scale);
 if(opts.rotation)mesh.rotation.set(...opts.rotation);
 if(opts.shell)mesh.renderOrder=4;
 root.add(mesh);mesh.userData.part=id;
 records.push({mesh,id,shell:!!opts.shell,baseOpacity:opts.shell?.16:1,baseEmissive:mat.emissiveIntensity});
 if(!anchors[id]||opts.anchor)anchors[id]=V(...(opts.anchor||pos));
 return mesh;
}
function sphere(id,p,s,opts={}){return add(new T.SphereGeometry(1,48,32),id,p,s,opts)}
function organic(id,p,s,opts={}){
 const g=new T.SphereGeometry(1,64,42),a=g.attributes.position;
 for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);let f=1+.055*Math.sin(x*6+y*4)*Math.cos(z*5-x*2)+.025*Math.sin(y*11+z*5);a.setXYZ(i,x*f,y*f,z*f)}
 g.computeVertexNormals();return add(g,id,p,s,opts);
}
function tube(id,points,r,opts={}){const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));return add(new T.TubeGeometry(curve,Math.max(18,points.length*6),r,10,false),id,[0,0,0],[1,1,1],{...opts,anchor:opts.anchor||points[Math.floor(points.length/2)]});}
function ring(id,p,r,t,rotation=[0,0,0],opts={}) {return add(new T.TorusGeometry(r,t,12,60),id,p,[1,1,1],{...opts,rotation})}
function roundedBox(id,p,dim,rad,opts={}){
 const g=new T.BoxGeometry(...dim,16,16,16),a=g.attributes.position,lim=dim.map(d=>d/2-rad);
 for(let i=0;i<a.count;i++){const v=V(a.getX(i),a.getY(i),a.getZ(i));const w=V(...v.toArray().map((x,j)=>T.MathUtils.clamp(x,-lim[j],lim[j])));const n=v.clone().sub(w).normalize().multiplyScalar(rad).add(w);a.setXYZ(i,n.x,n.y,n.z);}
 g.computeVertexNormals();return add(g,id,p,[1,1,1],opts);
}
function mitochondrion(id,p,s=1,rz=.3){
 const [x,y,z]=p; sphere(id,p,[.45*s,.22*s,.23*s],{rotation:[0,0,rz],material:{roughness:.38}});
 for(let i=-2;i<=2;i++){
  const cx=x+i*.13*s*Math.cos(rz),cy=y+i*.13*s*Math.sin(rz);
  tube(id,[[cx-.08*s,cy-.1*s,z+.17*s],[cx+.02*s,cy,z+.22*s],[cx-.07*s,cy+.1*s,z+.17*s]],.032*s,{color:'#ffe2ac'});
 }
 anchors[id]=V(...p);
}
function dots(id,count,distribution,r=.04,anchor=null){
 for(let i=0;i<count;i++){const p=distribution(i);sphere(id,p,[r,r,r],{color:color(id)});}
 if(anchor)anchors[id]=V(...anchor);
}
function animal(){
 organic(0,[0,0,0],[2.15,1.68,1.42],{shell:true,anchor:[-1.84,-.72,.35]});
 sphere(1,[-.45,.12,.1],[.75,.74,.68],{material:{transparent:true,opacity:.78,depthWrite:false},anchor:[-.76,.58,.48]});
 sphere(2,[-.36,.19,.48],[.26,.25,.23],{anchor:[-.36,.19,.59]});
 mitochondrion(3,[1.05,.67,.43],1,.55);mitochondrion(3,[-1.18,-.69,.38],.9,-.6);mitochondrion(3,[.8,-.82,-.37],.8,-.2);anchors[3]=V(1.05,.67,.55);
 for(let i=0;i<5;i++){const p=[];for(let j=0;j<=24;j++){const a=-1.25+j*.17;p.push([-.45+(1.03+i*.1)*Math.cos(a),.14+(.88+i*.082)*Math.sin(a),-.22+i*.07+.08*Math.sin(a*3)]);}tube(4,p,.065,{anchor:[-.02,1.15,.25]});}
 for(let i=0;i<5;i++){const p=[];for(let j=0;j<19;j++){const a=-1.13+j*.13;p.push([.94+.47*Math.sin(a),-.65+i*.13+.1*Math.cos(a*2),.78+.12*Math.cos(a)]);}tube(5,p,.075,{anchor:[1.28,-.43,.86]});}
 dots(6,63,()=>{let a=random()*Math.PI*2,d=.6+random()*1.16;return [Math.cos(a)*d,Math.sin(a)*d*.74,(random()-.5)*1.85]},.038,[.42,1.14,.55]);
 for(const p of [[-1.44,.45,.54],[1.48,-.05,-.2],[-.6,-1.03,.65]])sphere(7,p,[.18,.17,.18]);anchors[7]=V(-1.44,.45,.66);
}
function plant(){
 roundedBox(0,[0,0,0],[4.15,3.25,2.4],.43,{shell:true,anchor:[-1.94,1.37,.57]});
 roundedBox(1,[0,0,0],[3.96,3.06,2.21],.38,{shell:true,anchor:[1.86,-1.25,.6]});
 roundedBox(2,[.18,.03,-.18],[2.35,2.38,1.35],.5,{material:{transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide},anchor:[.55,.17,.64]});
 sphere(3,[-1.14,-.22,.62],[.54,.57,.51],{anchor:[-1.14,-.22,1.0]});
 for(const p of [[-1.36,.9,.77],[1.38,.94,.65],[1.48,-.65,.63],[-.76,-1.14,.68],[.7,-1.02,-.72],[-1.45,-.8,-.32]]){
  sphere(4,p,[.36,.17,.27],{rotation:[.2,.3,.4]});
  for(let k=-2;k<=2;k++)sphere(4,[p[0]+k*.09,p[1],p[2]+.16],[.039,.11,.055],{color:'#ceffd2'});
 }anchors[4]=V(1.48,-.65,.9);
 mitochondrion(5,[.13,1.18,.72],.75,-.18);mitochondrion(5,[1.47,-1.15,-.36],.7,.37);anchors[5]=V(.13,1.18,.91);
}
function bacterium(){
 const g=new T.CapsuleGeometry(.76,2.03,12,42);
 add(g,0,[0,0,0],[1,1,1],{rotation:[0,0,Math.PI/2],shell:true,anchor:[-1.57,.44,.45]});
 const inner=[];for(let i=0;i<80;i++){const a=i*.43;inner.push([.99*Math.sin(a*.27),.37*Math.cos(a),.36*Math.sin(a+.5*Math.sin(i*.13))]);}tube(1,inner,.056,{anchor:[-.43,.36,.4]});
 ring(2,[.85,-.24,.48],.24,.038,[.35,.25,0],{anchor:[.85,-.24,.67]});
 dots(3,88,()=>{let a=random()*6.28,d=random()*.58;return [(random()-.5)*2.58,Math.cos(a)*d,Math.sin(a)*d]},.043,[.05,-.45,.38]);
 for(let i=0;i<23;i++){let a=i*2.4,x=(random()-.5)*2.65;let y=Math.cos(a)*.72,z=Math.sin(a)*.72;tube(4,[[x,y,z],[x+.15,y*1.18,z*1.25],[x+.24,y*1.5,z*1.5]],.025,{anchor:[-.9,.77,.72]});}
 const p=[];for(let i=0;i<=55;i++){let t=i/55;p.push([1.68+t*2.05,Math.sin(t*12)*.45,Math.cos(t*12)*.22-.2]);}tube(5,p,.047,{anchor:[2.62,.1,-.1]});
 root.position.x=-.75;
}
function neuron(){
 organic(0,[-1.35,.1,0],[.78,.65,.59],{shell:true,anchor:[-1.56,-.37,.45]});
 sphere(1,[-1.35,.13,.13],[.43,.42,.35],{anchor:[-1.35,.12,.47]});
 for(let i=0;i<9;i++){let a=1.1+i*.53;let x=-1.35,y=.1,z=0,dx=Math.cos(a),dy=Math.sin(a),dz=(i%3-1)*.24; if(dx>.65)continue;const q=[x+dx*.58,y+dy*.53,dz*.4],r=[x+dx*1.15,y+dy*1.14,dz+.15];tube(2,[[x,y,z],q,r],.10,{anchor:[-2.33,.87,.22]});for(let j of [-1,1]){const tip=[r[0]+Math.cos(a+j*.55)*.62,r[1]+Math.sin(a+j*.55)*.61,r[2]+j*.28];tube(2,[r,[(r[0]+tip[0])/2,(r[1]+tip[1])/2,tip[2]],tip],.042,{anchor:[-2.33,.87,.22]});}}
 const pts=[];for(let i=0;i<=24;i++){let t=i/24;pts.push([-.76+t*3.23,.06-.35*Math.sin(t*2.5),Math.sin(t*4)*.13]);}tube(3,pts,.077,{anchor:[.03,-.05,.1]});
 for(let i=0;i<5;i++){let t=(i+.5)/5,x=-.66+t*3.0,y=.06-.35*Math.sin(t*2.5),z=Math.sin(t*4)*.13;const m=add(new T.CapsuleGeometry(.15,.35,8,24),4,[x,y,z],[1,1,1],{rotation:[0,0,Math.PI/2+.05],anchor:[1.04,-.2,.16]});}
 let end=pts.at(-1);for(let i=0;i<5;i++){let a=(i-2)*.48;let p=[end[0]+.6*Math.cos(a),end[1]+Math.sin(a)*.75,end[2]+(i-2)*.12];tube(5,[end,[(p[0]+end[0])/2,p[1]*.8,p[2]],p],.045,{anchor:[2.88,-.55,.1]});sphere(5,p,[.11,.11,.11]);}
}
function sperm(){
 const head=[-2.02,.56,0];
 sphere(0,head,[.91,.56,.36],{shell:true,rotation:[0,.1,-.23],anchor:[-2.2,1.03,.17]});
 sphere(1,[-2.05,.54,.02],[.75,.44,.28],{rotation:[0,.1,-.23],material:{roughness:.27,emissiveIntensity:.12},anchor:[-1.94,.52,.3]});
 sphere(2,[-2.58,.68,.01],[.38,.46,.33],{rotation:[0,.12,-.25],material:{transparent:true,opacity:.64,depthWrite:false},anchor:[-2.7,.73,.3]});
 tube(3,[[-1.2,.38,0],[-.97,.26,.01],[-.55,.08,.04],[-.03,-.08,.08]],.18,{material:{roughness:.38},anchor:[-.63,.22,.15]});
 const spin=[];for(let i=0;i<150;i++){let t=i/149,a=t*13*Math.PI*2;spin.push([-1.16+t*1.13,.36-t*.43+Math.cos(a)*.19,Math.sin(a)*.19+t*.07]);}tube(3,spin,.036,{color:'#fce0ee',anchor:[-.62,.22,.15]});
 const tail=[];for(let i=0;i<62;i++){let t=i/61;tail.push([-.06+t*3.0,-.08-t*.57+Math.sin(t*7)*.37*t,.07+Math.sin(t*9)*.30*t]);}tube(4,tail,.049,{anchor:[1.94,-.73,.25]});
}
function yeast(){
 organic(0,[-.45,0,0],[1.49,1.63,1.23],{shell:true,anchor:[-1.62,.8,.55]});
 sphere(1,[-.45,0,0],[1.4,1.54,1.16],{shell:true,anchor:[-1.5,-.77,.52]});
 sphere(2,[-.73,.3,.47],[.51,.56,.47],{anchor:[-.73,.3,.88]});sphere(3,[-.1,-.45,.32],[.57,.66,.48],{material:{transparent:true,opacity:.7,depthWrite:false},anchor:[-.1,-.45,.72]});
 mitochondrion(4,[-1.12,-.69,.29],.84,.65);mitochondrion(4,[.27,.58,.48],.69,-.46);
 organic(5,[1.18,.85,0],[.88,.92,.72],{material:{transparent:true,opacity:.62,depthWrite:false},anchor:[1.33,.9,.45]});
 ring(0,[.55,.7,0],.48,.06,[0,Math.PI/2,-.45],{anchor:[-1.62,.8,.55]});
}
function blood(){
 const pts=[];for(let i=0;i<=38;i++){let t=i/38,r=t*1.04;const y=.08+.24*Math.sin(Math.PI*t)**1.3;pts.push(new T.Vector2(r,y));}for(let i=38;i>=0;i--){let t=i/38,r=t*1.04;pts.push(new T.Vector2(r,-(.08+.24*Math.sin(Math.PI*t)**1.3)));}add(new T.LatheGeometry(pts,80),0,[-1.48,.3,.12],[1,1,1],{rotation:[.96,0,-.45],anchor:[-1.48,.54,.85]});
 add(new T.LatheGeometry(pts,64),0,[-1.15,-1.0,-.15],[.65,.65,.65],{rotation:[.82,0,.5],anchor:[-1.48,.54,.85]});
 organic(1,[.9,.25,0],[1.02,1,1.02],{shell:true,anchor:[1.55,.81,.45]});
 const lobes=[[.48,.4,.31],[.92,.67,.21],[1.32,.25,.39],[.78,-.24,.38]];
 for(let i=0;i<lobes.length;i++){sphere(2,lobes[i],[.30,.32,.29],{material:{roughness:.5}});if(i)tube(2,[lobes[i-1],lobes[i]],.095,{anchor:[.93,.33,.7]});}
 dots(3,60,()=>{let a=random()*6.28, b=Math.acos(2*random()-1),r=.8*Math.cbrt(random());return [.9+r*Math.sin(b)*Math.cos(a),.25+r*Math.sin(b)*Math.sin(a),r*Math.cos(b)]},.047,[1.54,-.24,.58]);
 for(const p of [[2.23,-.84,.2],[1.78,-1.1,.5],[2.5,-1.25,.08]])organic(4,p,[.23,.14,.17],{anchor:[2.23,-.84,.38]});
}
function init(){
 try{
  renderer=new T.WebGLRenderer({canvas:raster,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 }catch(e){
  try{renderer=new SoftwareRenderer(raster);$('scale').textContent='SOFTWARE 3D · NOT TO SCALE';}
  catch(err){console.warn('Cell 3D unavailable:',err);$('fallback').hidden=false;renderer=null;$('markers').hidden=true;controls.forEach(id=>$(id).disabled=true);return;}
 }
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 scene=new T.Scene();camera=new T.PerspectiveCamera(39,1,.1,100);camera.position.set(0,0,10);
 scene.add(new T.HemisphereLight(0xe5e9ff,0x72518a,2.0));
 for(const [c,int,p] of [[0xffe2fb,3.3,[-3,5,6]],[0x9ddfff,2.3,[4,1,3]],[0xbfa5ff,3,[0,3,-4]]]){const l=new T.DirectionalLight(c,int);l.position.set(...p);scene.add(l);}
 const resize=()=>{const w=viewport.clientWidth,h=viewport.clientHeight;if(w&&h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true;}};new ResizeObserver(resize).observe(viewport);resize();
 raster.addEventListener('webglcontextlost',e=>{e.preventDefault();$('fallback').hidden=false;});
 raster.addEventListener('webglcontextrestored',()=>{$('fallback').hidden=true;dirty=true;});
}
function dissolve(){if(!root)return;scene.remove(root);for(const r of records){r.mesh.geometry.dispose();r.mesh.material.dispose();}if(signal){signal.geometry.dispose();signal.material.dispose();signal=null;}records=[];anchors=[];}
const num=n=>String(n).padStart(2,'0');
const totalParts=specimens.reduce((n,s)=>n+s.parts.length,0);
const key=(i,j)=>i+':'+j;
const quizClues=[
 ['Which thin barrier manages what goes in and out?','Where is most of the cell’s DNA stored?','Where does ribosome assembly begin?','Which structures release usable energy (ATP)?','Find the network that makes proteins and lipids.','Which structure sorts and packages proteins?','What tiny structures build proteins?','Find the recycling compartments.'],
 ['What sturdy outer layer gives a plant cell support?','Find the selective barrier just inside the wall.','Which large compartment holds water?','Which compartment contains most DNA?','Where does photosynthesis occur?','Which structures supply ATP through respiration?'],
 ['Find the protective layers surrounding the bacterium.','Where is the main chromosome found?','Which small piece of DNA can replicate separately?','Find the tiny protein-making machinery.','Which short appendages help it attach?','Find the long swimming filament.'],
 ['Find the main body of the nerve cell.','Where is its DNA stored?','Which branches mainly receive signals?','Which long fiber carries impulses away?','Find the insulating sections that help signals travel.','Which endings communicate with other cells?'],
 ['Find the protective outer layer of the head.','Which part carries a haploid set of chromosomes?','Which cap helps the sperm interact with the egg’s surrounding layers?','Which part contains the mitochondrial sheath?','Find the flexible swimming tail.'],
 ['Which strong outer layer protects the yeast?','Find the selective barrier just inside the wall.','Where are its chromosomes kept?','Which compartment stores and breaks down substances?','What supplies ATP through respiration?','Find the new daughter cell growing from its parent.'],
 ['Which cell contains hemoglobin to carry oxygen?','Which cell helps defend against microbes?','Find the multi-lobed structure in the white cell.','Which tiny packets contain defensive molecules?','Which small fragments help stop bleeding?']
];
function validDiscoveries(){let count=0;for(let a=0;a<specimens.length;a++)for(let b=0;b<specimens[a].parts.length;b++)if(discoveries.has(key(a,b)))count++;return count;}
function updateProgress(){
 const count=validDiscoveries();$('journeyCount').textContent=count+' / '+totalParts+' found';$('journeyProgress').max=totalParts;$('journeyProgress').value=count;
 for(const c of [$('parts'),$('markers')])Array.from(c.children).forEach((b,j)=>b.classList.toggle('found',discoveries.has(key(active,j))));
 $('foundStar').textContent=discoveries.has(key(active,selected))?'✦':'✧';
 const found=specimens[active].parts.filter((_,j)=>discoveries.has(key(active,j))).length;
 $('partCount').textContent=found+' / '+specimens[active].parts.length+' found';
}
function celebrate(){
 if(reduced.matches)return;const s=$('sparkles');s.classList.remove('show');void s.offsetWidth;s.classList.add('show');clearTimeout(transitionTimer);transitionTimer=setTimeout(()=>s.classList.remove('show'),950);
}
function guide(title,body,correct=false,next=false){
 $('guideTitle').textContent=title;$('guideText').textContent=body;$('quizNext').hidden=!next;$('guideTitle').closest('.guide').classList.toggle('correct',correct);
}
function setChallenge(){
 const n=specimens[active].parts.length,unseen=Array.from({length:n},(_,i)=>i).filter(i=>!discoveries.has(key(active,i)));
 const choices=(unseen.length?unseen:Array.from({length:n},(_,i)=>i)).filter(i=>i!==challenge);
 challenge=choices.length?choices[Math.floor(Math.random()*choices.length)]:(unseen[0]??0);challengeSolved=false;
 guide('Find it! ✦',quizClues[active][challenge]);$('stageHint').textContent='Tap a dot or structure to answer';
}
function animateEntrance(){
 if(reduced.matches)return;
 viewport.animate([{opacity:.53,transform:'scale(.987)'},{opacity:1,transform:'scale(1)'}],{duration:280,easing:'cubic-bezier(.2,.7,.25,1)'});
 $('infoTitle').animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:250,easing:'ease-out'});
}
function load(i,initial=false){
 active=(i+specimens.length)%specimens.length; i=active;selected=0; isolated=false; inside=true;zoom=1;rotX=.16;rotY=-.24;
 shownX=rotX;shownY=rotY;shownZoom=reduced.matches?1:.92;
 const spec=specimens[i];document.documentElement.style.setProperty('--spec',spec.color);
 $('specimenId').textContent='SLIDE '+num(i+1);$('stageTitle').textContent=spec.name;$('stageType').textContent=spec.type.toUpperCase();$('infoTitle').textContent=spec.name;$('intro').textContent=spec.intro;$('size').textContent=spec.size;$('type').textContent=spec.type;
 document.querySelectorAll('.slide').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 const tab=$('specimens').children[i],tray=$('specimens');if(tab&&tray.scrollWidth>tray.clientWidth){const x=tab.offsetLeft-tray.offsetLeft-(tray.clientWidth-tab.offsetWidth)/2;tray.scrollTo({left:Math.max(0,x),behavior:reduced.matches?'instant':'smooth'});}
 $('parts').replaceChildren();$('markers').replaceChildren();
 spec.parts.forEach(([name,c],j)=>{
  const b=document.createElement('button');b.type='button';b.className='part';b.style.setProperty('--part',c);b.innerHTML='<span class="part-number">'+num(j+1)+'</span><span></span><span class="swatch" aria-hidden="true"></span>';b.children[1].textContent=name;b.addEventListener('click',()=>select(j,true));$('parts').append(b);
  const m=document.createElement('button');m.type='button';m.className='marker';m.style.setProperty('--part',c);m.textContent=j+1;m.title=name;m.setAttribute('aria-label',name);m.addEventListener('click',()=>select(j,true));$('markers').append(m);
 });
 if(renderer){
  dissolve();root=new T.Group();scene.add(root);spec.build();
  if(i===2){const offset=root.position.clone();root.position.set(0,0,0);for(const {mesh} of records)mesh.position.add(offset);anchors.forEach(a=>a.add(offset));}
  for(const r of records){r.basePosition=r.mesh.position.clone();r.baseScale=r.mesh.scale.clone();r.baseQuaternion=r.mesh.quaternion.clone();r.baseRotation=r.mesh.rotation.clone();}
  if(i===3){signal=new T.Mesh(new T.SphereGeometry(.095,20,14),material('#fff4bb',{emissive:'#fff4ab',emissiveIntensity:.8}));signal.visible=life;root.add(signal);}
 }
 $('inside').setAttribute('aria-pressed','true');$('inside').querySelector('span').textContent='See inside';$('isolate').setAttribute('aria-pressed','false');$('isolate').textContent='◎ Focus on this part';
 $('motionNote').textContent=life?motionNotes[i]:'Specimen resting';
 select(0,false);updateZoom();dirty=true;
 if(quizMode){challenge=null;setChallenge();}else{guide(initial?'Welcome, little scientist!':'New slide · '+spec.name,initial?'Drag to turn the cell, then tap a dot or structure card to discover what it does.':'Tap a numbered dot to discover a structure. Press Life motion to watch a stylized animation.');$('stageHint').textContent='Tap a numbered dot to discover a part';}
 if(!initial)animateEntrance();
}
function select(i,user=false){
 selected=i;const [name,c,desc]=specimens[active].parts[i];$('partIndex').textContent='STRUCTURE '+num(i+1);$('partName').textContent=name;$('partDetail').style.setProperty('--active-part',c);$('partText').textContent=desc;
 for(const container of [$('parts'),$('markers')])Array.from(container.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
 if(user){
  if(quizMode&&!challengeSolved&&i!==challenge){guide('Keep exploring ♡','Not quite! '+quizClues[active][challenge]);}
  else{
   const fresh=!discoveries.has(key(active,i));discoveries.add(key(active,i));try{localStorage.setItem('cymatic-microlab-discoveries-v1',JSON.stringify([...discoveries]));}catch{}
   if(quizMode&&i===challenge){challengeSolved=true;guide('You found it! ✦',name+' — '+desc,true,true);celebrate();}
   else if(quizMode&&challengeSolved){guide('Nice exploring! ✦','Ready for another clue?',true,true);}
   else{guide((fresh?'New discovery! ✦ ':'')+name,desc,fresh);if(fresh)celebrate();}
   $('stageHint').textContent=name+' · '+(fresh?'New discovery!':'Discovered ♡');
   if(!reduced.matches)$('partDetail').animate([{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'ease-out'});
  }
 }
 updateProgress();styleModel();dirty=true;
}
function styleModel(){for(const r of records){
 const m=r.mesh.material,chosen=r.id===selected;r.mesh.visible=!isolated||chosen;
 if(r.shell){m.opacity=inside?(chosen?.25:.15):(chosen?.72:.86);m.transparent=true;m.depthWrite=!inside;}
 m.emissiveIntensity=chosen?.17:r.baseEmissive;
 }}
function updateZoom(){zoom=T.MathUtils.clamp(zoom,.65,2.4);$('zoom').textContent=Math.round(zoom*100)+'%';dirty=true;}
function animateLife(t){
 // These are illustrative, not physically measured motions.
 for(const r of records){
  const m=r.mesh;if(!r.basePosition)continue;m.position.copy(r.basePosition);m.scale.copy(r.baseScale);m.quaternion.copy(r.baseQuaternion);
  if(!life)continue;
  if(active===4&&r.id===4){m.rotation.z=r.baseRotation.z+Math.sin(t*4.1)*.16;m.rotation.y=r.baseRotation.y+Math.sin(t*4.1+.9)*.09;}
  else if(active===2&&r.id===5){m.rotation.x=r.baseRotation.x+t*1.8;}
  else if(active===5&&r.id===5){m.scale.multiplyScalar(1+.055*Math.sin(t*1.8));m.position.y+=.028*Math.sin(t*1.7);}
  else if(active===6&&r.id===0){m.rotation.x=r.baseRotation.x+.11*Math.sin(t*1.4+r.basePosition.x);m.position.y+=.07*Math.sin(t*1.3+r.basePosition.x);}
  else if(active===0&&r.id===3&&m.geometry.type==='SphereGeometry'){m.scale.multiplyScalar(1+.045*Math.sin(t*2.6+r.basePosition.x*4));}
  else if(active===1&&r.id===4&&m.geometry.type==='SphereGeometry'){m.scale.multiplyScalar(1+.025*Math.sin(t*2.1+r.basePosition.y*5));}
 }
 if(signal){signal.visible=life&&(!isolated||selected===3);if(signal.visible){const f=(t*.34)%1;signal.position.set(-.76+f*3.23,.06-.35*Math.sin(f*2.5),Math.sin(f*4)*.13+.055);signal.scale.setScalar(1+.22*Math.sin(t*5));}}
}
function render(now){
 if(!renderer||document.hidden||!root)return;
 const dt=Math.min(.06,Math.max(.001,(now-lastFrame)/1000||.016));
 const easing=reduced.matches?1:1-Math.exp(-dt*14);
 const moving=Math.max(Math.abs(rotX-shownX),Math.abs(rotY-shownY),Math.abs(zoom-shownZoom))>.0006;
 if(!dirty&&!life&&!spinning&&!moving)return;
 if(renderer.software&&now-lastFrame<55&&!dirty)return;lastFrame=now;dirty=false;
 if(spinning)rotY+=dt*.43;
 shownX+=(rotX-shownX)*easing;shownY+=(rotY-shownY)*easing;shownZoom+=(zoom-shownZoom)*easing;
 const wide=active===2||active===3||active===4||active===6;const minDistance=wide?10.1:7.8;
 camera.position.z=minDistance/Math.min(1,camera.aspect)/shownZoom;
 const t=now/1000,ambient=life&&pointers.size===0;root.position.y=ambient?Math.sin(t*1.25)*.045:0;root.rotation.set(shownX+(ambient?Math.sin(t*.73)*.025:0),shownY,ambient?Math.sin(t*.9)*.018:0);
 animateLife(t);root.updateMatrixWorld(true);camera.updateMatrixWorld();renderer.render(scene,camera);
 const w=viewport.clientWidth,h=viewport.clientHeight;
 const special=active===4?4:active===2?5:-1;
 for(let i=0;i<anchors.length;i++){
  const m=$('markers').children[i];if(!m||!anchors[i])continue;const a=anchors[i].clone();
  if(life&&i===special){const r=records.find(x=>x.id===i);if(r){a.sub(r.basePosition).applyQuaternion(r.baseQuaternion.clone().invert()).applyQuaternion(r.mesh.quaternion).add(r.mesh.position);}}
  const p=a.applyMatrix4(root.matrixWorld).project(camera);m.style.left=((p.x+1)*w/2)+'px';m.style.top=((1-p.y)*h/2)+'px';m.hidden=!labels||(isolated&&i!==selected)||Math.abs(p.x)>.95||Math.abs(p.y)>.95;
 }
}
function loop(now){requestAnimationFrame(loop);render(now);}
const ray=new T.Raycaster();
function pick(e){if(!renderer||!root)return;const rect=raster.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),camera);const hit=ray.intersectObjects(records.filter(r=>r.mesh.visible&&!r.shell).map(r=>r.mesh),false)[0]||ray.intersectObjects(records.filter(r=>r.mesh.visible&&r.shell).map(r=>r.mesh),false)[0];if(hit)select(hit.object.userData.part,true);}
raster.addEventListener('pointerdown',e=>{if(!renderer)return;raster.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)down={x:e.clientX,y:e.clientY,moved:false};else if(down)down.moved=true;lastDistance=0;});
raster.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.moved=true;
 if(pointers.size===2){const [a,b]=[...pointers.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);if(lastDistance>0){zoom*=d/lastDistance;updateZoom();}lastDistance=d;}
 else if(pointers.size===1){rotY+=(e.clientX-old.x)*.009;rotX=T.MathUtils.clamp(rotX+(e.clientY-old.y)*.009,-Math.PI,Math.PI);dirty=true;}});
function finish(e){if(pointers.size===1&&down&&!down.moved&&e.type==='pointerup')pick(e);pointers.delete(e.pointerId);lastDistance=0;if(!pointers.size)down=null;}
raster.addEventListener('pointerup',finish);raster.addEventListener('pointercancel',finish);raster.addEventListener('lostpointercapture',finish);
raster.addEventListener('wheel',e=>{if(!renderer)return;e.preventDefault();zoom*=Math.exp(-e.deltaY*.001);updateZoom();},{passive:false});
raster.addEventListener('keydown',e=>{if(!renderer)return;const map={ArrowLeft:()=>rotY-=.17,ArrowRight:()=>rotY+=.17,ArrowUp:()=>rotX-=.17,ArrowDown:()=>rotX+=.17,'+':()=>zoom*=1.14,'=':()=>zoom*=1.14,'-':()=>zoom/=1.14};if(map[e.key]){e.preventDefault();map[e.key]();updateZoom();}});
$('plus').onclick=()=>{zoom*=1.19;updateZoom()};$('minus').onclick=()=>{zoom/=1.19;updateZoom()};$('reset').onclick=()=>{zoom=1;rotX=.16;rotY=-.24;updateZoom();};
$('spin').onclick=()=>{spinning=!spinning;$('spin').setAttribute('aria-pressed',String(spinning));dirty=true;};
$('labels').onclick=()=>{labels=!labels;$('labels').setAttribute('aria-pressed',String(labels));dirty=true;};
$('inside').onclick=()=>{inside=!inside;$('inside').setAttribute('aria-pressed',String(inside));$('inside').querySelector('span').textContent=inside?'See inside':'Outer view';styleModel();dirty=true;};
$('isolate').onclick=()=>{isolated=!isolated;$('isolate').setAttribute('aria-pressed',String(isolated));$('isolate').textContent=isolated?'◎ Show whole cell':'◎ Focus on this part';styleModel();dirty=true;};
function motionUI(){ $('motion').setAttribute('aria-pressed',String(life));$('motionLabel').textContent=life?'Life motion':'Play motion';$('motionNote').textContent=life?motionNotes[active]:'Specimen resting';dirty=true;}
$('motion').onclick=()=>{life=!life;motionUI();};
$('quiz').onclick=()=>{quizMode=!quizMode;$('quiz').setAttribute('aria-pressed',String(quizMode));if(quizMode){challenge=null;setChallenge();}else{challengeSolved=false;guide('Explore freely ♡','Choose any numbered dot or structure card.');$('stageHint').textContent='Tap a numbered dot to discover a part';}};
$('quizNext').onclick=()=>setChallenge();
$('prev').onclick=()=>load(active-1);$('next').onclick=()=>load(active+1);
document.addEventListener('visibilitychange',()=>{dirty=true;});reduced.addEventListener('change',()=>{if(reduced.matches){life=false;motionUI();if(spinning)$('spin').click();}});
const tiles=['#e6caf9','#cff1d4','#c5f3ec','#dfd4fc','#cdeeff','#ffe4cc','#ffd4df'];
const icons=[
 '<circle cx="19" cy="19" r="15" fill="#f2d4ff" stroke="#b47bd7" stroke-width="1.5"/><circle cx="15" cy="17" r="6" fill="#ae8bdf"/><circle cx="15" cy="17" r="2" fill="#f9bddd"/><path d="M24 12q11 3 3 8t-4 6" fill="none" stroke="#73c9c9" stroke-width="3" stroke-linecap="round"/><ellipse cx="11" cy="27" rx="4" ry="2.5" fill="#f3ad96"/><circle cx="25" cy="27" r="2" fill="#f3a5d9"/>',
 '<rect x="5" y="4" width="28" height="30" rx="7" fill="#c3eebc" stroke="#76b980" stroke-width="1.6"/><rect x="11" y="9" width="16" height="21" rx="5" fill="#b8e4f3"/><ellipse cx="10" cy="15" rx="3" ry="5" fill="#63b98a"/><ellipse cx="27" cy="10" rx="4" ry="2.5" fill="#63b98a"/><circle cx="27" cy="25" r="4" fill="#c999e8"/>',
 '<g transform="rotate(-30 19 19)"><rect x="5" y="11" width="25" height="16" rx="8" fill="#a8e8dc" stroke="#63b3ab" stroke-width="1.5"/><path d="M10 19q3-7 7 0t7 0" fill="none" stroke="#db8fc4" stroke-width="2"/><path d="M29 18q9-7 7 3t-2 8" fill="none" stroke="#84c6dd" stroke-width="1.7" stroke-linecap="round"/></g>',
 '<path d="M12 12 5 5m8 8-7 0m7 0-6 7m9-10 2-7m-2 8 5-5m-3 8 15 8m-2-1 3-5m-3 5 4 6" stroke="#9d8bd7" stroke-width="2.4" stroke-linecap="round" fill="none"/><ellipse cx="15" cy="14" rx="7" ry="6" fill="#d4b2f5" stroke="#ab81d4"/><circle cx="14" cy="14" r="3" fill="#a787d8"/>',
 '<g transform="rotate(-23 19 19)"><ellipse cx="9" cy="13" rx="6.5" ry="5" fill="#a9deff" stroke="#84b7e9" stroke-width="1.5"/><ellipse cx="9" cy="13" rx="4" ry="3" fill="#81b4ed"/><path d="M15 14q4 2 7 4" stroke="#cf9bdc" stroke-width="4" stroke-linecap="round"/><path d="M22 18q9 1 8 8t5 5" fill="none" stroke="#8ac4ec" stroke-width="2" stroke-linecap="round"/></g>',
 '<ellipse cx="15" cy="21" rx="11" ry="13" fill="#ffdfb5" stroke="#dfad86" stroke-width="1.4"/><ellipse cx="27" cy="10" rx="7" ry="8" fill="#f8cae3" stroke="#dca6ca"/><circle cx="14" cy="18" r="5" fill="#c8a0e4"/><ellipse cx="17" cy="27" rx="4" ry="5" fill="#a6d1ef"/>',
 '<ellipse cx="13" cy="14" rx="10" ry="7" fill="#e880a4" stroke="#cb628a" stroke-width="1.2"/><ellipse cx="13" cy="14" rx="5" ry="3" fill="#f3b1c7"/><circle cx="26" cy="25" r="8" fill="#e3d5f7" stroke="#b29bd6"/><path d="M23 23q-5-4-2 3t7-1q5-3-1-4" fill="#b298e3"/>'
];
specimens.forEach((spec,i)=>{const b=document.createElement('button');b.className='slide';b.type='button';b.style.setProperty('--spec',spec.color);b.style.setProperty('--tile',tiles[i]);const icon=document.createElement('span');icon.className='cell-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML='<svg viewBox="0 0 38 38" xmlns="http://www.w3.org/2000/svg">'+icons[i]+'</svg>';b.append(icon,document.createTextNode(spec.name));b.addEventListener('click',()=>load(i));$('specimens').append(b);});
init();motionUI();load(0,true);requestAnimationFrame(loop);
