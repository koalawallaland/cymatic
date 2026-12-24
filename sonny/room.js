// Sonny's gaming room: the sunny sister of KT's desk. Shapes and drawn textures only, no logos.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createSonny} from './sonny.js?v=3';
import {LEARN} from './lines.js?v=3';
const INK='#4a2a22',TOP=.75;
const rbox=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01));
const lathe=(p,n=32)=>new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n);
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const tx=c=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t};
function sunPath(g,x,y,r,n=12,k=1.42){g.beginPath();for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,q=i%2?r*1.08:r*k;g[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()}
function sunFace(g,x,y,r,body='#ffcf3f'){sunPath(g,x,y,r);g.fillStyle='#f7a62f';g.fill();g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=body;g.fill();g.fillStyle='#6b3b1e';for(const s of[-1,1]){g.beginPath();g.ellipse(x+s*r*.34,y-r*.12,r*.09,r*.16,0,0,7);g.fill()}g.fillStyle='#f58b6b';for(const s of[-1,1]){g.beginPath();g.arc(x+s*r*.6,y+r*.2,r*.14,0,7);g.fill()}g.strokeStyle='#6b3b1e';g.lineWidth=r*.08;g.lineCap='round';g.beginPath();g.arc(x,y+r*.12,r*.3,.35,2.8);g.stroke()}

// ---------- little pictures, used on her monitor and on the lesson cards ----------
export function picture(g,w,h,id,t=0){const u=Math.min(w/320,h/200);g.save();g.clearRect(0,0,w,h);const col=(LEARN.find(x=>x.id===id)||{}).col||'#8fd0ee';g.fillStyle=col;g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.scale(u,u);g.lineJoin=g.lineCap='round';g.strokeStyle=INK;g.lineWidth=5;const bob=Math.sin(t*2)*4,C=(x,y,r,c,s=1)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill();if(s)g.stroke()};
 if(id==='cats'){for(const s of[-1,1]){g.beginPath();g.moveTo(s*52,-20+bob);g.lineTo(s*58,-72+bob);g.lineTo(s*16,-48+bob);g.closePath();g.fillStyle='#fff3dd';g.fill();g.stroke()}g.beginPath();g.ellipse(0,8+bob,66,54,0,0,7);g.fillStyle='#fff3dd';g.fill();g.stroke();const wink=Math.sin(t*1.3)>.9;g.fillStyle=INK;for(const s of[-1,1]){g.beginPath();wink?(g.arc(s*26,4+bob,9,Math.PI,0),g.stroke()):(g.ellipse(s*26,2+bob,7,10,0,0,7),g.fill())}g.beginPath();g.moveTo(-7,20+bob);g.lineTo(7,20+bob);g.lineTo(0,27+bob);g.closePath();g.fillStyle='#ff8fa0';g.fill();g.lineWidth=4;g.beginPath();g.arc(-9,27+bob,9,0,Math.PI*.9);g.moveTo(18,27+bob);g.arc(9,27+bob,9,0,Math.PI*.9);g.stroke();for(const s of[-1,1])for(const y of[16,28]){g.beginPath();g.moveTo(s*48,y+bob);g.lineTo(s*88,y-4+(y-22)*.6+bob);g.stroke()}}
 else if(id==='space'){g.fillStyle='#fff';for(let i=0;i<22;i++){const x=(i*83%300)-150,y=(i*47%180)-90;g.globalAlpha=.5+.5*Math.sin(t*2+i);g.fillRect(x,y,4,4)}g.globalAlpha=1;C(0,bob,46,'#ffc35c');g.save();g.translate(0,bob);g.rotate(-.3);g.beginPath();g.ellipse(0,0,84,20,0,.25,Math.PI-.25);g.lineWidth=15;g.stroke();g.lineWidth=7;g.strokeStyle='#fff0c9';g.stroke();g.restore()}
 else if(id==='toons'){const k=t*1.5%1,y=-50+Math.abs(Math.sin(k*Math.PI)-1)*80,sq=y>22?.78:1.06;for(let i=0;i<3;i++){g.fillStyle=['#ffe3ea','#fff','#fffaf0'][i];g.beginPath();g.roundRect(-92+i*6,-72+i*6,172,132,8);g.fill();g.stroke()}g.save();g.translate(0,y);g.scale(2-sq,sq);C(0,0,24,'#ffcf3f');g.restore();g.beginPath();g.moveTo(-60,50);g.lineTo(60,50);g.stroke()}
 else if(id==='math'){for(let r=0;r<3;r++)for(let c=0;c<4;c++)C(-66+c*44,-44+r*44+Math.sin(t*3+c+r)*3,15,['#ffcf3f','#ff8fa8','#fff'][r])}
 else if(id==='games'){const k=t*.8%1,jump=Math.max(0,Math.sin(k*Math.PI*2))*46;g.fillStyle='#7a55bd';g.fillRect(-160,54,320,46);for(const x of[50,86]){g.fillStyle='#ffcf3f';g.fillRect(x,-34,30,30);g.strokeRect(x,-34,30,30)}g.fillStyle='#8fe0c0';g.fillRect(-74,14-jump,40,40);g.strokeRect(-74,14-jump,40,40);g.fillStyle=INK;g.fillRect(-64,26-jump,6,9);g.fillRect(-50,26-jump,6,9)}
 else if(id==='art'){g.beginPath();g.ellipse(0,4,86,62,-.1,0,7);g.fillStyle='#fff3dd';g.fill();g.stroke();[['#e8503f',-48,-18],['#ffcf3f',-12,-36],['#4b8fe0',30,-28],['#8d5bd0',54,4],['#5fb96a',24,36]].forEach(([c,x,y],i)=>C(x,y,13+Math.sin(t*2+i)*1.5,c));C(-36,30,11,'#ffcf4a')}
 else if(id==='nature'){g.beginPath();g.moveTo(0,78);g.quadraticCurveTo(6,30,0,0);g.lineWidth=8;g.strokeStyle='#3e7a35';g.stroke();g.strokeStyle=INK;g.lineWidth=5;for(let i=0;i<6;i++){g.save();g.translate(0,-18+bob*.5);g.rotate(i*Math.PI/3+Math.sin(t)*.08);g.beginPath();g.ellipse(0,-36,18,27,0,0,7);g.fillStyle='#ff9ec0';g.fill();g.stroke();g.restore()}C(0,-18+bob*.5,20,'#ffcf3f')}
 else if(id==='sound'){g.lineWidth=9;g.strokeStyle='#fff';g.beginPath();for(let x=-130;x<=130;x+=4)g[x>-130?'lineTo':'moveTo'](x,Math.sin(x*.06+t*5)*38*Math.cos(x*.011));g.stroke();g.strokeStyle=INK;g.lineWidth=5;C(-30,36,15,'#ffcf3f');C(34,24,15,'#ffcf3f');g.lineWidth=7;g.beginPath();g.moveTo(-16,36);g.lineTo(-16,-34);g.lineTo(48,-46);g.lineTo(48,24);g.stroke()}
 g.restore()}

function dumpling(kit,col,s=1){const g=new T.Group,{toon,add}=kit,m=toon(col),body=new T.SphereGeometry(.07,36,24),p=body.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i)/.07,a=Math.atan2(p.getZ(i),p.getX(i)),k=1+Math.max(0,y)*.1*Math.cos(a*9);p.setXYZ(i,p.getX(i)*1.15*k,(y>0?y*.052+Math.pow(Math.max(0,y),8)*.022:y*.036),p.getZ(i)*1.1*k)}body.computeVertexNormals();
 add(g,body,m,0,.036,0);const dark=new T.MeshBasicMaterial({color:INK}),pink=new T.MeshBasicMaterial({color:'#ff8f9c'});
 for(const q of[-1,1]){const e=add(g,new T.SphereGeometry(.0068,10,8),dark,q*.024,.045,.0745,false);e.scale.set(1,1.35,.4);const c=add(g,new T.SphereGeometry(.0085,10,8),pink,q*.043,.033,.068,false);c.scale.set(1,.6,.3)}
 const sm=add(g,new T.TorusGeometry(.0075,.0018,6,12,Math.PI),dark,0,.037,.0765,false);sm.rotation.z=Math.PI;g.scale.setScalar(s);g.userData={s,sq:0};return g}

export async function createRoom(el,{still=false}={}){
 const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio||1,2));el.append(R.domElement);R.domElement.setAttribute('aria-hidden','true');
 const scene=new T.Scene;scene.background=new T.Color('#f29a86');const cam=new T.PerspectiveCamera(33,1,.05,30);
 scene.add(new T.HemisphereLight('#fff6e6','#d79ab0',1.9));const key=new T.DirectionalLight('#fff1d8',1.7);key.position.set(2,3,4);scene.add(key);const fill=new T.DirectionalLight('#bfe0ff',.5);fill.position.set(-3,1.5,2);scene.add(fill);
 const ramp=new T.DataTexture(new Uint8Array([150,205,255]),3,1,T.RedFormat);ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
 const ink=new T.MeshBasicMaterial({color:INK,side:T.BackSide});ink.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*.0026;')};
 const toon=(c,o={})=>new T.MeshToonMaterial({color:new T.Color(c).multiplyScalar(.78),gradientMap:ramp,...o}),glow=c=>new T.MeshBasicMaterial({color:c,toneMapped:false});
 const add=(g,geo,mat,x=0,y=0,z=0,line=true)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);if(line)m.add(new T.Mesh(geo,ink));return m},kit={toon,glow,add};

 // Wall: sunset panels, a neon sun and her name.
 const wc=canvas(2048,1200),g=wc.getContext('2d'),lg=g.createLinearGradient(0,0,0,1200);lg.addColorStop(0,'#e87f8d');lg.addColorStop(.55,'#f6a487');lg.addColorStop(1,'#ffd08a');g.fillStyle=lg;g.fillRect(0,0,2048,1200);
 g.strokeStyle='#fff0d855';g.lineWidth=5;for(let x=64;x<2048;x+=160){g.beginPath();g.moveTo(x,0);g.lineTo(x,1200);g.stroke()}for(let y=40;y<1200;y+=160){g.beginPath();g.moveTo(0,y);g.lineTo(2048,y);g.stroke()}
 const neon=(draw,c)=>{for(const[b,w,a]of[[70,16,.5],[34,14,.8],[10,11,1]]){g.save();g.globalAlpha=a;g.shadowColor=c;g.shadowBlur=b;g.strokeStyle=c;g.lineWidth=w;g.lineJoin=g.lineCap='round';draw();g.stroke();g.restore()}g.strokeStyle='#fffbe8';g.lineWidth=5;draw();g.stroke()};
 neon(()=>sunPath(g,672,300,60),'#ffd23a');neon(()=>{g.beginPath();g.arc(672,304,25,.35,2.8)},'#ffd23a');
 add(scene,new T.PlaneGeometry(5.2,3.05),new T.MeshBasicMaterial({map:tx(wc),toneMapped:false}),0,1.12,-1.35,false);
 const nc=canvas(640,200),n=nc.getContext('2d');n.font='700 118px Fredoka,"Arial Rounded MT Bold",system-ui,sans-serif';n.textAlign='center';n.lineJoin='round';for(const[b,w]of[[46,12],[20,10]]){n.shadowColor='#7fe6ff';n.shadowBlur=b;n.strokeStyle='#8deaff';n.lineWidth=w;n.strokeText('SONNY',320,140)}n.shadowBlur=0;n.strokeStyle='#f4feff';n.lineWidth=4;n.strokeText('SONNY',320,140);
 const nm=add(scene,new T.PlaneGeometry(.62,.194),new T.MeshBasicMaterial({map:tx(nc),transparent:true,toneMapped:false,depthWrite:false}),.92,2.17,-1.33,false);
 // Sonny's note about her best friend, taped up over the monitor.
 const bc=canvas(640,400),b=bc.getContext('2d');b.translate(320,200);b.shadowColor='#7a2f3a66';b.shadowBlur=14;b.shadowOffsetY=8;b.fillStyle='#fffaf0';b.fillRect(-285,-160,570,320);b.shadowColor='transparent';b.strokeStyle='#ffd9df';b.lineWidth=3;for(let y=-105;y<150;y+=52){b.beginPath();b.moveTo(-285,y);b.lineTo(285,y);b.stroke()}
 b.fillStyle='#ffd24ad8';for(const s of[-1,1]){b.save();b.translate(s*255,-150);b.rotate(s*.6);b.fillRect(-52,-17,104,34);b.restore()}
 b.textAlign='center';b.lineJoin='round';const pen=(t,y,size,c)=>{b.font=`700 ${size}px Fredoka,"Arial Rounded MT Bold",system-ui,sans-serif`;b.fillStyle=c;b.fillText(t,0,y)};pen('Sunny + Victoria',-38,66,'#c9412c');pen('= BFF 4EVR',58,80,'#256a88');
 const heart=(x,y,s,c)=>{b.save();b.translate(x,y);b.scale(s,s);b.beginPath();b.moveTo(0,8);b.bezierCurveTo(-22,-8,-10,-24,0,-11);b.bezierCurveTo(10,-24,22,-8,0,8);b.fillStyle=c;b.fill();b.restore()};heart(-215,122,1.7,'#ff8fa8');heart(0,126,2.1,'#e4573d');heart(215,122,1.7,'#ff8fa8');
 const bff=add(scene,new T.PlaneGeometry(.6,.375),new T.MeshBasicMaterial({map:tx(bc),transparent:true,toneMapped:false}),.92,1.74,-1.24,false);bff.rotation.z=.05;
 // String lights
 const cord=new T.CatmullRomCurve3([[-2.2,1.98],[-1.2,1.86],[-.3,1.95],[.6,1.85],[1.4,1.95],[2.3,1.88]].map(p=>new T.Vector3(p[0],p[1],-1.25)));add(scene,new T.TubeGeometry(cord,60,.004,6),new T.MeshBasicMaterial({color:INK}),0,0,0,false);
 const bulbs=[];for(let i=0;i<19;i++){const p=cord.getPoint((i+.5)/19),b=add(scene,new T.SphereGeometry(.026,12,10),glow(['#fff0a8','#ffb3c4','#a8ecff'][i%3]),p.x,p.y-.03,p.z,false);bulbs.push(b)}

 // Shelf of squishies: one moves in for every finished topic.
 const shelf=new T.Group;shelf.position.set(-.87,.93,-1.16);scene.add(shelf);const wood=toon('#fff0d2');for(let q=0;q<4;q++)add(shelf,rbox(.5,.028,.22,.01),wood,0,q*.215,0);
 const squish=LEARN.map((l,i)=>{const d=dumpling(kit,l.col,1.12);d.position.set(i%2?.115:-.115,(3-(i>>1))*.215+.014,.02);d.visible=false;d.userData.id=l.id;shelf.add(d);return d});
 const spots=squish.map(d=>{const m=add(shelf,new T.TorusGeometry(.058,.0045,6,28),new T.MeshBasicMaterial({color:'#fff6e4',transparent:true,opacity:.75}),d.position.x,d.position.y+.055,.03,false);m.scale.set(1,.78,1);return m});

 // Monitor
 const mon=new T.Group;mon.position.set(.9,1.24,-1);mon.rotation.y=-.2;mon.scale.setScalar(.8);scene.add(mon);add(mon,rbox(.86,.56,.05,.035),toon('#fff3dc'));const sc=canvas(640,400),sg=sc.getContext('2d'),st=tx(sc);add(mon,new T.PlaneGeometry(.79,.49),new T.MeshBasicMaterial({map:st,toneMapped:false}),0,0,.0265,false);add(mon,rbox(.07,.6,.05,.02),toon('#ffd35c'),0,-.5,-.04);

 // Gaming chair
 const chair=new T.Group;chair.position.set(0,0,-.02);scene.add(chair);const y1=toon('#ffcf45'),w1=toon('#fff6e4'),b1=toon('#6db6d6');
 add(chair,rbox(.82,1.02,.15,.14),y1,0,.86,-.2);add(chair,rbox(.42,.92,.05,.06),w1,0,.84,-.135,false);for(const s of[-1,1]){const k=add(chair,rbox(.17,.5,.22,.08),b1,s*.42,.93,-.13);k.rotation.z=-s*.07}add(chair,rbox(.5,.2,.14,.09),w1,0,1.36,-.16);

 // Desk with a light strip, mat, keys, controller, boba, computer
 const desk=new T.Group;scene.add(desk);add(desk,rbox(2.9,.05,.66,.022),toon('#fff1d6'),0,TOP-.025,.66);add(desk,rbox(2.8,.72,.03,.01),toon('#7cc0dc'),0,TOP-.41,.93,false);const strip=glow('#ffd35c');add(desk,rbox(2.84,.014,.012,.005),strip,0,TOP-.06,.975,false);
 const mc=canvas(1024,384),m=mc.getContext('2d');m.fillStyle='#8fd0ea';m.fillRect(0,0,1024,384);m.fillStyle='#ffffffb0';for(const[x,y,r]of[[130,110,46],[190,100,60],[250,118,42],[770,280,44],[830,268,58],[888,286,40],[560,80,30],[600,74,38]]){m.beginPath();m.arc(x,y,r,0,7);m.fill()}sunFace(m,930,96,44);add(desk,rbox(1.5,.008,.46,.004),toon('#ffffff',{map:tx(mc)}),0,TOP+.004,.7,false);
 const kb=new T.Group;kb.position.set(.0,TOP+.016,.8);desk.add(kb);add(kb,rbox(.56,.026,.2,.014),toon('#fff6e4'));const kg=rbox(.0315,.018,.0315,.006),rows=[14,14,13,12,7],keys=new T.InstancedMesh(kg,toon('#ffffff'),60),o=new T.Object3D,c=new T.Color;let i=0;
 rows.forEach((q,r)=>{for(let k=0;k<q;k++){const wide=r===4&&k===3?5.4:1,x=r===4?(k<3?-.225+k*.037:k===3?.0:.12+(k-4)*.037):(k-(q-1)/2)*.0372;o.position.set(x,.02,-.074+r*.037);o.scale.set(wide,1,1);o.updateMatrix();keys.setMatrixAt(i,o.matrix);keys.setColorAt(i++,c.setHSL((k/14*.85+r*.03)%1,.85,.8))}});kb.add(keys);
 // Controller
 const pad=new T.Group;pad.position.set(.45,TOP+.085,.8);pad.rotation.set(.8,-.15,.04);pad.scale.setScalar(.0135);desk.add(pad);const s=new T.Shape;s.moveTo(0,3.4);s.lineTo(4.4,3.6);s.bezierCurveTo(7.8,3.8,9.6,-3.5,8.6,-6);s.bezierCurveTo(7.6,-7.6,5.8,-4.6,4.2,-2.8);s.lineTo(-4.2,-2.8);s.bezierCurveTo(-5.8,-4.6,-7.6,-7.6,-8.6,-6);s.bezierCurveTo(-9.6,-3.5,-7.8,3.8,-4.4,3.6);s.closePath();
 const pg=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:true,bevelThickness:1,bevelSize:.9,bevelOffset:-.9,bevelSegments:5,curveSegments:14});pg.rotateX(-Math.PI/2);const big=new T.MeshBasicMaterial({color:INK,side:T.BackSide});big.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position+normalize(normal)*.2;')};const pm=add(pad,pg,toon('#ffd35c'),0,0,0,false);pm.add(new T.Mesh(pg,big));
 const disc=(r,h)=>new T.CylinderGeometry(r*.92,r,h,20);for(const q of[-1,1])add(pad,disc(1.35,.9),toon('#7c5a4c'),q*2.7,2.2,1,false);[['#ff8fa8',0,-1.2],['#8fe0c0',1.2,0],['#8d9bff',0,1.2],['#fff6e4',-1.2,0]].forEach(([k,x,z])=>add(pad,disc(.58,.6),toon(k),5.5+x,2.15,-1.3+z,false));add(pad,rbox(2.6,.5,.85,.2),toon('#fff6e4'),-5.5,2.1,-1.3,false);add(pad,rbox(.85,.5,2.6,.2),toon('#fff6e4'),-5.5,2.1,-1.3,false);
 // Boba
 const boba=new T.Group;boba.position.set(-.53,TOP+.008,.7);desk.add(boba);add(boba,lathe([[0,0],[.042,0],[.056,.15],[0,.15]]),toon('#e9b98c'));add(boba,lathe([[.056,.148],[.062,.152],[.062,.166],[0,.172]]),toon('#fff6e4'));const strw=add(boba,new T.CylinderGeometry(.008,.008,.15,10),toon('#ff8fa8'),.012,.22,0);strw.rotation.z=-.16;for(let q=0;q<9;q++)add(boba,new T.SphereGeometry(.0085,8,6),new T.MeshBasicMaterial({color:'#4a2a22'}),Math.sin(q*2.1)*.026,.016+(q%3)*.014,.034+Math.cos(q*2.1)*.008,false);
 // Computer with three light rings
 const pc=new T.Group;pc.position.set(1.06,TOP,.46);pc.rotation.y=-.35;desk.add(pc);add(pc,rbox(.24,.46,.34,.03),toon('#fff6e4'),0,.23,0);add(pc,rbox(.18,.4,.01,.02),toon('#5b4660'),0,.23,.17,false);const rings=[.1,.23,.36].map((y,q)=>add(pc,new T.TorusGeometry(.05,.007,8,32),glow('#ffd35c'),0,y,.18,false));
 // One squishy that's always hers
 const pet=dumpling(kit,'#fff1e0',1.15);pet.position.set(-.39,TOP+.008,.92);pet.rotation.y=.3;pet.userData.id='pet';desk.add(pet);
 // Soft shadows under things
 const hc=canvas(64,64),hg=hc.getContext('2d'),rg=hg.createRadialGradient(32,32,4,32,32,32);rg.addColorStop(0,'rgba(110,50,50,.42)');rg.addColorStop(1,'rgba(110,50,50,0)');hg.fillStyle=rg;hg.fillRect(0,0,64,64);const hm=new T.MeshBasicMaterial({map:tx(hc),transparent:true,depthWrite:false});for(const[x,z,w,d]of[[0,.81,.74,.3],[.44,.85,.34,.24],[-.53,.71,.19,.16],[1.06,.48,.44,.5],[-.39,.925,.25,.19]])add(desk,new T.PlaneGeometry(w,d),hm,x,TOP+.0095,z,false).rotation.x=-Math.PI/2;

 const sonny=await createSonny({still});sonny.root.position.set(0,.535,.3);scene.add(sonny.root);

 // What the monitor shows: {id} a picture, {dots:[r,c]}, {text}, or her own little game.
 let show={},lastDraw=-1;function screen(t){if(t-lastDraw<.09)return;lastDraw=t;sg.setTransform(1,0,0,1,0,0);
  if(show.id)picture(sg,640,400,show.id,still?0:t);
  else if(show.dots){const[r,q]=show.dots,z=Math.min(560/q,320/r,64);sg.fillStyle='#7fd0f0';sg.fillRect(0,0,640,400);const nshow=Math.floor((t-(show.t??=t))*(r*q)/1.6);for(let a=0;a<r;a++)for(let b=0;b<q;b++){if(a*q+b>nshow)continue;sg.beginPath();sg.arc(320+(b-(q-1)/2)*z,200+(a-(r-1)/2)*z,z*.36,0,7);sg.fillStyle=['#ffcf3f','#ff8fa8','#ffffff'][a%3];sg.fill()}}
  else if(show.text){sg.fillStyle='#5b4660';sg.fillRect(0,0,640,400);sg.fillStyle='#ffe184';sg.font=`700 ${show.text.length>6?92:150}px Fredoka,system-ui,sans-serif`;sg.textAlign='center';sg.textBaseline='middle';sg.fillText(show.text,320,208)}
  else{const q=still?1:t;sg.fillStyle='#9adcf5';sg.fillRect(0,0,640,400);sg.fillStyle='#fff';for(let a=0;a<3;a++){const x=((a*260-q*24)%780+780)%780-90;sg.beginPath();sg.arc(x,90+a*26,26,0,7);sg.arc(x+32,82+a*26,34,0,7);sg.arc(x+66,92+a*26,24,0,7);sg.fill()}sg.fillStyle='#8fd17a';sg.fillRect(0,310,640,90);sg.fillStyle='#6fb85c';for(let a=0;a<9;a++)sg.fillRect(((a*80-q*120)%720+720)%720-40,310,38,16);let near=9999;for(let a=0;a<2;a++){const x=((a*380-q*120)%760+760)%760-60;near=Math.min(near,Math.abs(x-150));sg.fillStyle='#e58c6f';sg.fillRect(x,262,46,48);sg.strokeStyle=INK;sg.lineWidth=5;sg.strokeRect(x,262,46,48)}const j=near<110?Math.cos(near/110*Math.PI/2)*118:0;sunFace(sg,172,270-j,30)}
  st.needsUpdate=true}

 const size=()=>{const w=el.clientWidth||1,h=el.clientHeight||1;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};const ro=new ResizeObserver(size);ro.observe(el);size();
 const ray=new T.Raycaster,v=new T.Vector2,ptr={x:0,y:0};let cx=0,cy=0,last=0;
 return{sonny,pet,
  shelf(ids){squish.forEach((d,q)=>{const on=ids.includes(d.userData.id);if(on&&!d.visible)d.userData.sq=1;d.visible=on;spots[q].visible=!on})},
  show(x){show=x||{};lastDraw=-1},
  pointer(x,y,t){ptr.x=x;ptr.y=y;sonny.lookAt(x*1.1,y*.8,t)},
  // What did they tap? 'sonny', a squishy id, or nothing.
  tap(x,y){v.set(x,-y);ray.setFromCamera(v,cam);const hit=ray.intersectObjects([pet,...squish.filter(d=>d.visible)],true)[0];if(hit){let q=hit.object;while(q&&!q.userData.id)q=q.parent;if(q){q.userData.sq=1;return q.userData.id}}return Math.abs(x)<.45&&y>-.8&&y<.6?'sonny':''},
  frame(t,heard,talking){const dt=Math.max(.001,Math.min(.05,t-last||.016));last=t;sonny.update(t,dt,heard,talking);screen(t);
   const wide=cam.aspect>1.15,z=wide?2.72:3.3+Math.max(0,.9-cam.aspect)*2.2;cx+=(ptr.x*.13-cx)*.05;cy+=(ptr.y*-.05-cy)*.05;cam.position.set(cx,1.24+cy,z);cam.lookAt(cx*.35,wide?1.22:1.2,0);
   if(!still){bulbs.forEach((b,q)=>b.scale.setScalar(.85+.25*Math.sin(t*1.6+q*1.3)));strip.color.setHSL((.1+Math.sin(t*.2)*.05+1)%1,1,.66);rings.forEach((r,q)=>r.material.color.setHSL((t*.05+q*.14)%1,.95,.72));}
   for(const d of[pet,...squish]){const u=d.userData;if(u.sq>.01){u.sq*=Math.exp(-dt*2.4);const k=Math.sin(u.sq*9)*u.sq*.45;d.scale.set(u.s*(1+k),u.s*(1-k),u.s*(1+k))}}
   R.render(scene,cam)}}}
