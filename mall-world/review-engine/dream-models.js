import * as T from 'three';
import {modelSlot} from '@mall/dream-glb';

export const material = (color, extra = {}) => new T.MeshStandardMaterial({color, roughness:.72, ...extra});
export function mesh(group, geometry, surface, x, y, z, scale = [1,1,1]) {
  const object = new T.Mesh(geometry,surface);
  object.position.set(x,y,z);
  object.scale.set(...scale);
  group.add(object);
  return object;
}

// Shared procedural koala: rigid meshes parented to a named joint hierarchy.
// Works in Mall World and the face-tracking studio without a separate VRM asset.
export function createKoalaRig({white=false,fur=false}={}){
  const root=new T.Group();root.name='KOALA-avatar';
  const sphere=new T.SphereGeometry(1,24,16);
  const oval=(g,m,x,y,z,a,b,c)=>mesh(g,sphere,m,x,y,z,[a,b,c]);
  // Colours and face follow the koala drawn on KT's koe instrument: warm taupe fur, cream muzzle,
  // belly and ear lining, pink inner ears and cheeks, a big brown nose, large sparkling brown eyes.
  // A fine noise bump makes the smooth shapes shade like short fur.
  const furCanvas=document.createElement('canvas');furCanvas.width=furCanvas.height=128;{const g=furCanvas.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,128,128);for(let i=0;i<5200;i++){const v=Math.random()*255|0;g.strokeStyle=`rgba(${v},${v},${v},.5)`;g.beginPath();const x=Math.random()*128,y=Math.random()*128;g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*3,y+2+Math.random()*4);g.stroke();}}
  const furBump=new T.CanvasTexture(furCanvas);furBump.wrapS=furBump.wrapT=T.RepeatWrapping;furBump.repeat.set(5,5);
  // Fur reads as fur through sheen: a soft rim of light where the surface turns away, like real plush and pelt.
  const furMat=(color,sheen)=>new T.MeshPhysicalMaterial({color,roughness:1,bumpMap:furBump,bumpScale:fur?.7:2.2,sheen:1,sheenRoughness:.55,sheenColor:sheen,envMapIntensity:.35});
  const gray=furMat(white?'#f1ebe5':'#a99a90',white?'#fffaf4':'#e6d9cf'),grayDark=furMat(white?'#d8c7c6':'#958579','#efe2dc'),fluff=furMat(white?'#fff8ec':'#f7e8d5','#fffdf6');
  // Inner ears and cheeks are thin skin under light fur; the nose is leathery and a little wet; the eyes have a cornea.
  const pink=new T.MeshPhysicalMaterial({color:'#efaea7',roughness:.85,sheen:.8,sheenColor:'#ffd9d2',sheenRoughness:.4}),
    nose=new T.MeshPhysicalMaterial({color:'#4f3530',roughness:.42,bumpMap:furBump,bumpScale:.6,clearcoat:.75,clearcoatRoughness:.28}),
    black=new T.MeshPhysicalMaterial({color:'#2a1a17',roughness:.3,clearcoat:1,clearcoatRoughness:.06}),
    iris=new T.MeshPhysicalMaterial({color:'#6b3d24',roughness:.35,clearcoat:1,clearcoatRoughness:.05}),irisLight=new T.MeshPhysicalMaterial({color:'#c07e44',roughness:.35,clearcoat:1,clearcoatRoughness:.05}),
    shine=new T.MeshBasicMaterial({color:'#fffaf2'}),mouthMat=material('#7a4a44',{roughness:.6});
  const joints=[];
  const joint=(parent,name,x,y,z)=>{const bone=new T.Bone();bone.name=name;bone.position.set(x,y,z);parent.add(bone);joints.push(bone);return bone;};
  const body=joint(root,'koala-body',0,0,0);
  oval(body,gray,0,.27,0,.225,.25,.175);
  oval(body,fluff,0,.255,.118,.158,.185,.085);
  oval(body,fluff,0,.4,.13,.085,.05,.05);
  const head=joint(body,'koala-head',0,.60,0);
  oval(head,gray,0,0,0,.30,.25,.20);
  oval(head,fluff,0,-.075,.102,.205,.14,.12);                                 // cream muzzle and cheeks
  for(const [x,y,r] of [[0,.235,.05],[-.045,.225,.04],[.045,.225,.04],[0,.262,.03]])oval(head,gray,x,y,.02,r,r*.9,r*.8);   // tuft
  oval(head,nose,0,-.004,.2,.06,.08,.045);
  oval(head,nose,0,.024,.197,.064,.046,.04);                                  // wider at the top, like the drawing
  oval(head,shine,-.022,.04,.232,.015,.012,.006);
  const jaw=joint(head,'koala-jaw',0,-.112,.2);
  const mouth=oval(jaw,mouthMat,0,-.006,.012,.03,.009,.008);
  const smile=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.034,.008,.014),new T.Vector3(-.017,-.006,.02),new T.Vector3(0,-.011,.022),new T.Vector3(.017,-.006,.02),new T.Vector3(.034,.008,.014)]),16,.0045,6,false),mouthMat);
  jaw.add(smile);mouth.visible=false;
  const eyes=[],ears=[],arms=[],feet=[];
  for(const side of [-1,1]){
    const ear=joint(head,'koala-ear-'+(side>0?'left':'right'),side*.245,.14,-.01);ear.scale.setScalar(1.06);
    oval(ear,gray,side*.03,.03,0,.165,.165,.085);
    for(let k=0;k<26;k++){const a=k/26*Math.PI*2;oval(ear,gray,side*.03+Math.cos(a)*.14,.03+Math.sin(a)*.14,-.008,.052,.052,.058);}   // soft fluffy rim
    oval(ear,fluff,side*.04,.03,.05,.12,.122,.045);
    oval(ear,pink,side*.045,.02,.074,.082,.088,.026);
    const eye=new T.Group();eye.name='koala-eye-'+(side>0?'left':'right');eye.position.set(side*.142,.002,.168);eye.rotation.y=side*.34;eye.scale.setScalar(1.08);head.add(eye);
    const pupil=new T.Group();eye.add(pupil);
    oval(pupil,black,0,0,0,.058,.066,.02);
    oval(pupil,iris,0,-.002,.008,.05,.058,.018);
    oval(pupil,irisLight,0,-.026,.015,.036,.026,.012);
    oval(pupil,black,0,.006,.017,.024,.032,.01);
    oval(pupil,shine,-side*.016,.026,.026,.017,.018,.006);
    oval(pupil,shine,side*.02,-.022,.024,.007,.007,.004);
    const lash=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-side*.05,.03,.014),new T.Vector3(-side*.02,.064,.02),new T.Vector3(side*.025,.062,.018),new T.Vector3(side*.058,.034,.01),new T.Vector3(side*.076,.05,.004)]),14,.006,6,false),black);eye.add(lash);
    const brow=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(side*.085,.118,.168),new T.Vector3(side*.125,.132,.16),new T.Vector3(side*.165,.12,.142)]),10,.005,6,false),grayDark);head.add(brow);
    oval(head,pink,side*.172,-.082,.152,.052,.03,.012);                     // blush
    for(const [dy,r] of [[-.02,.05],[-.075,.055],[-.13,.045]])oval(head,gray,side*(.285-Math.abs(dy+.075)*.4),dy,.03,r,r*.8,r);          // cheek fluff
    oval(body,fluff,side*.07,.41,.125,.06,.05,.04);                          // chest ruff
    const arm=joint(body,'koala-arm-'+(side>0?'left':'right'),side*.165,.37,.06);
    oval(arm,gray,side*.0,-.05,.07,.075,.115,.078).rotation.z=side*.75;
    oval(arm,gray,-side*.06,.0,.115,.058,.052,.045);                         // paw, held up at the chest
    const foot=joint(body,'koala-foot-'+(side>0?'left':'right'),side*.14,.12,.04);
    oval(foot,gray,0,-.04,.035,.105,.073,.116);
    oval(foot,fluff,0,-.045,.13,.05,.035,.02);
    eyes.push({eye,pupil,side});ears.push({ear,side});arms.push({arm,side});feet.push({foot,side});
  }
  const scarfJoint=joint(body,'koala-scarf',.095,.417,.15);                 // kept for rigs that address it; this koala wears no scarf
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number(v)||0));
  function update(p={}){
    const yaw=clamp(p.yaw,-.65,.65),pitch=clamp(p.pitch,-.55,.55),roll=clamp(p.roll,-.6,.6),
      open=clamp((clamp(p.jaw)-.035)*1.65),smileAmount=clamp(p.smile),wave=clamp(p.wave),bounce=clamp(p.bounce);
    head.rotation.set(-pitch,yaw,-roll,'YXZ');
    body.rotation.z=-roll*.10;body.rotation.y=yaw*.10;
    for(const {eye,pupil,side} of eyes){
      const amount=1-clamp((side>0?p.blinkL:p.blinkR)*1.2);eye.scale.y=1.08*Math.max(.06,amount);
      pupil.position.set(clamp(p.gazeX,-1,1)*.009,clamp(p.gazeY,-1,1)*.007,0);
    }
    for(const {ear,side} of ears){ear.rotation.z=side*(clamp(p.brow)*.19+smileAmount*.06);ear.rotation.y=side*wave*.12;}
    for(const {arm,side} of arms){arm.rotation.z=-side*(side>0?wave*1.2:smileAmount*.11);arm.rotation.x=-bounce*.16;}
    for(const {foot,side} of feet){foot.rotation.x=bounce*.18;foot.rotation.z=side*bounce*.05;}
    scarfJoint.rotation.z=-roll*.24+wave*.12;
    mouth.visible=open>.045;smile.visible=!mouth.visible;mouth.scale.y=.009+open*.026;mouth.scale.x=.03*(1+smileAmount*.18);jaw.position.y=-.112-open*.009;
  }
  function idle(time,quiet){
    const t=quiet?0:time,blink=!quiet&&t%4.6>4.42?1:0,bounce=quiet?0:Math.max(0,Math.sin(t*1.3-.6));
    const wave=quiet?0:Math.max(0,Math.sin(t*1.6))*Math.max(0,Math.sin(t*.31-.4));
    root.position.y=.03+bounce*.055;
    update({yaw:Math.sin(t*.9)*.08,roll:-Math.sin(t*1.4)*.13,blinkL:blink,blinkR:blink,smile:.22,wave,bounce,brow:wave*.5});
  }
  // Real fur for close-up characters (the White Koala in the Zeptoverse): thin shells over each big furry
  // shape, cut out by a strand pattern that thins toward the tips. Off by default, so the walking companion stays light.
  if(fur){
    // Every texel is one strand with its own length; shell k keeps the strands longer than k/N, so the coat thins
    // toward the tips. One texel per strand over the whole shape (no tiling, unfiltered, so strands stay sharp).
    // The face and the front of the ears get none: fur frames the face the way it does on a real koala.
    const W=1024,H=512,rand=new Float32Array(W*H).map(()=>Math.pow(Math.random(),.7));
    const strands=(front=0)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),img=g.createImageData?.(W,H);
      if(img){for(let y=0;y<H;y++){const th=y/H*Math.PI;for(let x=0;x<W;x++){const ph=x/W*Math.PI*2,dz=Math.sin(ph)*Math.sin(th),
        keep=front?Math.min(1,Math.max(0,(Math.acos(Math.max(-1,Math.min(1,dz)))-front)/.35)):1,v=rand[y*W+x]*keep*255|0,i=(y*W+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255;}}g.putImageData(img,0,0);}
      const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;return t;};
    const allOver=strands(),faceFree=strands(1.0),earFree=strands(1.1);
    // Five shells on computers, three on phones; the shapes that wear them get a rounder sphere so the silhouette is smooth.
    const coarse=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches,N=coarse?3:5,round=new T.SphereGeometry(1,28,18),shellMats=new Map();
    const shellMat=(base,map,k)=>{const key=base.uuid+map.uuid+k;if(!shellMats.has(key)){const m=base.clone();m.alphaMap=map;m.alphaTest=k/(N+1);m.alphaToCoverage=true;m.bumpMap=null;m.color.copy(base.color).offsetHSL(0,0,.012*k);m.sheen=1;shellMats.set(key,m);}return shellMats.get(key);};
    // The scalloped ear rims: 26 little puffs per ear become one shape, so they can wear fur too without 400 draws.
    for(const {ear,side} of ears){
      const cx=side*.03,cy=.03,puffs=ear.children.filter(o=>o.isMesh&&o.geometry===sphere&&Math.abs(o.scale.x-.052)<1e-3),low=new T.SphereGeometry(1,12,8);
      const pos=[],nor=[],uv=[],idx=[];const m4=new T.Matrix4(),n3=new T.Matrix3(),v=new T.Vector3();
      for(const o of puffs){o.updateMatrix();m4.copy(o.matrix).premultiply(new T.Matrix4().makeTranslation(-cx,-cy,0));n3.getNormalMatrix(m4);const base=pos.length/3,P=low.attributes.position,Nn=low.attributes.normal,U=low.attributes.uv;
        for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(m4);pos.push(v.x,v.y,v.z);v.fromBufferAttribute(Nn,i).applyMatrix3(n3).normalize();nor.push(v.x,v.y,v.z);uv.push(U.getX(i),U.getY(i));}
        for(let i=0;i<low.index.count;i++)idx.push(base+low.index.getX(i));ear.remove(o);}
      if(!puffs.length)continue;
      const rim=new T.BufferGeometry();rim.setAttribute('position',new T.Float32BufferAttribute(pos,3));rim.setAttribute('normal',new T.Float32BufferAttribute(nor,3));rim.setAttribute('uv',new T.Float32BufferAttribute(uv,2));rim.setIndex(idx);
      const r=new T.Mesh(rim,gray);r.position.set(cx,cy,-.008);ear.add(r);
      for(let k=1;k<=N;k++){const sh=new T.Mesh(rim,shellMat(gray,allOver,k));sh.name='koala-fur';sh.position.copy(r.position);sh.position.z-=.003*k;sh.scale.setScalar(1+.0042*k/.19);sh.raycast=()=>{};ear.add(sh);}
    }
    const furry=new Set([gray,grayDark,fluff]),bases=[];
    root.traverse(o=>{if(o.isMesh&&furry.has(o.material)&&o.geometry===sphere&&Math.max(o.scale.x,o.scale.y,o.scale.z)>=.07)bases.push(o);});
    for(const o of bases){
      const onHead=o.parent===head,onEar=o.parent.name.startsWith('koala-ear');
      if(onHead&&o.material===fluff)continue;                                   // the cream muzzle stays smooth
      if(onEar&&o.material===fluff)continue;
      const map=onHead?faceFree:onEar?earFree:allOver;o.geometry=round;
      for(let k=1;k<=N;k++){
        const sh=new T.Mesh(round,shellMat(o.material,map,k));sh.name='koala-fur';sh.position.copy(o.position);sh.rotation.copy(o.rotation);
        const h=.0042*k;sh.scale.set(o.scale.x+h,o.scale.y+h,o.scale.z+h);sh.raycast=()=>{};o.parent.add(sh);
      }
    }
  }
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(joints);
  update();
  return {root,skeleton,joints,update,idle};
}

export function createKTRig(){
  const sphere=new T.SphereGeometry(1,24,16);
  const oval=(g,m,x,y,z,a,b,c)=>mesh(g,sphere,m,x,y,z,[a,b,c]);
  // KT's approved Cymatic avatar design: chestnut waves, pale blue eyes, opal spiral ears,
  // ivory ribbed turtleneck. All geometry is three-dimensional; no billboard or photo overlay.
  const skin = material('#f7dfd3',{roughness:.8}), roots=material('#855243',{roughness:.6}),
    hair=material('#925a4a',{roughness:.55}), hairLight=material('#c6927b',{roughness:.45}),
    hairMid=material('#a56d5a',{roughness:.5}), hairShade=material('#7b483a',{roughness:.65});
  const knit=material('#f3eef3',{roughness:.91}), knitShadow=material('#d9d1df',{roughness:.94}),
    skirt=material('#f6f2f6',{roughness:.9}), boot=material('#f8f5f8',{roughness:.85}), shoe=material('#e4dcee',{roughness:.5});
  const eyes=material('#2c1f2b'), iris=material('#2f7fe0',{roughness:.35}), irisLight=material('#8fdcff',{roughness:.3,emissive:'#5fbfff',emissiveIntensity:.25}), irisDeep=material('#1f4fa8',{roughness:.35}),
    shine=material('#fffaf4'), blush=material('#f2a9a8',{roughness:.88}), lip=material('#d98f96');
  const pearl=new T.MeshPhysicalMaterial({color:'#eee3f1',roughness:.27,metalness:.28,clearcoat:.78,clearcoatRoughness:.22,iridescence:.6,iridescenceIOR:1.35,iridescenceThicknessRange:[180,420],emissive:'#baa3d8',emissiveIntensity:.08});
  const pearlShadow=new T.MeshPhysicalMaterial({color:'#c9bcd5',roughness:.36,metalness:.3,clearcoat:.55,iridescence:.4,emissive:'#aa9fc8',emissiveIntensity:.06});
  const pearlLight=new T.MeshPhysicalMaterial({color:'#fff2f7',roughness:.31,metalness:.16,clearcoat:.7,iridescence:.45});
  // Swept sculpted tendrils; continuously tapered and slightly flattened along the front axis.
  function sweep(group,surface,points,from,to,depth=1){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const segments=30,radial=8;
    const geometry=new T.TubeGeometry(curve,segments,1,radial,false);
    const pos=geometry.attributes.position;
    for(let i=0;i<=segments;i++){
      const t=i/segments, c=curve.getPointAt(t);
      const radius=from*(1-t)+to*t;
      for(let j=0;j<=radial;j++){
        const a=i*(radial+1)+j,x=pos.getX(a),y=pos.getY(a),z=pos.getZ(a);
        pos.setXYZ(a,c.x+(x-c.x)*radius,c.y+(y-c.y)*radius,c.z+(z-c.z)*radius*depth);
      }
    }
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const object=new T.Mesh(geometry,surface);group.add(object);return object;
  }
  const avatar=new T.Group();
  avatar.name='KT-avatar';

  const body=new T.Group();
  avatar.add(body);
  // Delicate fitted turtleneck, charcoal skirt and boots; chibi scale of the original game.
  const torsoProfile=[[0,.895],[.143,.895],[.152,.92],[.155,.98],[.172,1.04],[.191,1.105],[.181,1.15],[.151,1.19],[.108,1.226],[0,1.226]].map(([r,y])=>new T.Vector2(r,y));
  mesh(body,new T.LatheGeometry(torsoProfile,48),knit,0,0,0,[1,1,.68]);
  mesh(body,new T.CylinderGeometry(.102,.116,.119,32),knit,0,1.26,0,[1,1,.89]);
  for(let i=0;i<5;i++){
    const ring=new T.Mesh(new T.TorusGeometry(.103-i*.0018,.004,8,40),knitShadow);
    ring.position.set(0,1.204+i*.023,0);ring.rotation.x=Math.PI/2;ring.scale.y=.89;body.add(ring);
  }
  mesh(body,new T.CylinderGeometry(.145,.262,.30,40),skirt,0,.745,0,[1,1,.83]);
  for(let i=0;i<22;i++){const a=i/22*Math.PI*2,pleat=mesh(body,new T.BoxGeometry(.012,.3,.02),knitShadow,Math.sin(a)*.205,.745,Math.cos(a)*.205*.83);pleat.rotation.order='YXZ';pleat.rotation.set(-.372,a,0);}   // pleats, leaning with the flare of the skirt
  for(let side of [-1,1]){
    const arm=oval(body,knit,side*.22,1.01,0,.069,.187,.068);arm.rotation.z=side*.22;
    const forearm=oval(body,knit,side*.266,.842,.015,.052,.13,.055);forearm.rotation.z=side*.08;
    oval(body,knitShadow,side*.277,.743,.025,.053,.025,.057);
    oval(body,skin,side*.279,.696,.043,.049,.065,.047);
    oval(body,skin,side*.104,.53,0,.073,.19,.076);
    oval(body,boot,side*.105,.29,.01,.078,.25,.078);                           // white thigh-high socks
    oval(body,shoe,side*.105,.06,.06,.083,.06,.135);
    oval(body,knitShadow,side*.105,.5,.006,.081,.014,.081);
  }
  const head=new T.Group();
  head.name='KT-head';
  head.position.y=1.48;
  body.add(head);
  // Head: a soft heart shape rather than a ball. The lower half narrows to a small chin.
  const headGeo=new T.SphereGeometry(1,44,30);
  {const p=headGeo.attributes.position;
    for(let i=0;i<p.count;i++){const y=p.getY(i);if(y<0){const t=Math.pow(-y,1.5);p.setX(i,p.getX(i)*(1-.47*t));p.setZ(i,p.getZ(i)*(1-.2*t));}}
    headGeo.computeVertexNormals();}
  const faceZ=(x,y)=>{const yn=(y+.006)/.227,t=yn<0?Math.pow(Math.min(1,-yn),1.5):0,s=1-.47*t;
    return .009+.181*(1-.2*t)*Math.sqrt(Math.max(0,1-yn*yn-Math.pow(x/(.2*s),2)));};
  const capZ=(x,y)=>-.08+.224*Math.sqrt(Math.max(0,1-Math.pow(x/.257,2)-Math.pow((y-.067)/.283,2)));
  const surf=(x,y)=>Math.max(faceZ(x,y),capZ(x,y));
  oval(head,roots,0,.036,-.074,.254,.292,.235);
  oval(head,hair,0,.067,-.08,.252,.278,.219);
  mesh(head,headGeo,skin,0,-.006,.009,[.2,.227,.181]);
  oval(head,material('#f0b9b0',{roughness:.8}),0,-.036,faceZ(0,-.036)+.001,.008,.006,.006);            // small soft nose
  const lipMesh=oval(head,lip,0,-.112,faceZ(0,-.112)+.001,.022,.006,.006);
  const lowerLip=oval(head,blush,0,-.117,faceZ(0,-.117)+.001,.015,.007,.005);
  const mouth=oval(head,material('#533442'),0,-.113,faceZ(0,-.113)+.006,.024,.008,.006);mouth.name='KT-mouth-open';mouth.visible=false;
  const mouthShine=oval(head,shine,0,-.109,faceZ(0,-.109)+.012,.016,.003,.002);mouthShine.visible=false;
  const lids=[]; const brows=[]; const cheeks=[];
  // A lock of hair: a flattened, tapering band that follows a curve and hugs whatever it lies on.
  function lock(group,surface,points,w0,w1,flat=.35,normal){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const seg=34,rad=10,v=[],idx=[];
    for(let i=0;i<=seg;i++){
      const t=i/seg,c=curve.getPointAt(t),tan=curve.getTangentAt(t);
      const n=normal?normal(c):new T.Vector3(c.x,0,c.z+.05);
      n.addScaledVector(tan,-n.dot(tan));if(n.lengthSq()<1e-8)n.set(0,0,1);n.normalize();
      const b=new T.Vector3().crossVectors(tan,n).normalize();
      const w=(w0+(w1-w0)*t)*Math.min(1,Math.pow((1-t)*3.4,.7))*Math.min(1,.5+t*5);
      for(let j=0;j<rad;j++){const a=j/rad*Math.PI*2,cb=Math.cos(a)*w,cn=Math.sin(a)*w*flat;
        v.push(c.x+b.x*cb+n.x*cn,c.y+b.y*cb+n.y*cn,c.z+b.z*cb+n.z*cn);}
    }
    for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*rad+j,b2=i*rad+(j+1)%rad,c=a+rad,d=b2+rad;idx.push(a,c,b2,b2,c,d);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
    const m=new T.Mesh(g,surface);group.add(m);return m;
  }
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const fromHead=c=>new T.Vector3(c.x,c.y-.03,c.z+.05);
  const tones=[hair,hairMid,hair,hairShade,hairMid,hairLight];
  // Underlay so the forehead is covered beneath the bangs.
  function fringePoint(u,t){
    const edge=Math.abs(u),x=u*(.135+.06*t);
    const top=.276-.028*edge*edge,bottom=.09+.03*edge;
    const y=top+(bottom-top)*t;
    return [x,y,surf(x,y)+.01];
  }
  const fv=[],fi=[],cols=36,rows=16;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++)fv.push(...fringePoint(j/cols*2-1,i/rows));
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*(cols+1)+j,b=a+1,c=a+cols+1,d=c+1;fi.push(a,c,b,b,c,d);
  }
  const fringeGeo=new T.BufferGeometry();fringeGeo.setAttribute('position',new T.Float32BufferAttribute(fv,3));fringeGeo.setIndex(fi);fringeGeo.computeVertexNormals();
  head.add(new T.Mesh(fringeGeo,hair));
  // Soft bangs swept out from a part just off-centre, ending in wispy points at the brows.
  const partX=.028,bangs=15;
  for(let k=0;k<bangs;k++){
    const u=(k+.5)/bangs*2-1,ex=u*.182+(rnd()-.5)*.012;
    const by=.018+.045*Math.pow(Math.abs(u),1.8)+(rnd()-.5)*.02+.03*Math.exp(-Math.pow((u-.16)*8,2));
    const lift=.013+(k%3)*.004,pts=[];
    for(const t of [0,.25,.5,.75,1]){
      const x=partX+(ex-partX)*Math.pow(t,1.35),y=.268-(.268-by)*Math.pow(t,.92);
      pts.push([x,y,surf(x,y)+lift*(.6+.4*Math.sin(Math.PI*t))+.004]);
    }
    lock(head,[hair,hairMid,hair][k%3],pts,.034,.022,.2,fromHead);
    if(k%3===1)lock(head,hairLight,pts.map(([x,y,z])=>[x+.006,y,z+.006]),.006,.004,.4,fromHead);
  }
  // Hair combed away from the centre part, over the crown.
  for(const side of [-1,1])for(let k=0;k<7;k++){
    const zn=.5-k*.19,q=Math.sqrt(1-zn*zn*.8),pts=[];
    for(const f of [.03,.3,.6,.9,1.15])pts.push([side*.262*Math.sin(f*1.42)*q,.067+.289*Math.cos(f*1.42)*q,-.08+.228*zn-.02*f]);
    lock(head,tones[(k+(side>0?2:0))%5],pts,.05,.045,.2,fromHead);
  }
  // Long loose waves: wide soft locks that gather volume towards the waist.
  oval(head,hairShade,0,-.32,-.13,.33,.5,.17);
  const waves=24;
  for(let k=0;k<waves;k++){
    const a0=(k/(waves-1)*2-1)*1.78,phase=rnd()*6.28,freq=5+rnd()*2.5,len=.92+rnd()*.14,pts=[];
    for(let i=0;i<=8;i++){
      const p=i/8,y=.17-len*p,R=.22+.12*Math.pow(p,.6)+.07*p+.03*p*Math.sin(phase*1.7+p*freq);
      const a=a0+(.03+.3*p)*Math.sin(phase+p*freq);
      pts.push([Math.sin(a)*R,y,-Math.cos(a)*R*.78-.045]);
    }
    lock(head,tones[k%6===5?1:k%6],pts,.075,.04,.45);
    if(k%2===0){const d=.012;lock(head,k%4===0?hairLight:hairMid,pts.map(([x,y,z],i)=>[x*(1+d*4),y-.01,z*(1+d*4)+(z>0?d:-d)]),.014,.008,.5);}
  }
  for(const side of [-1,1]){
    const x=(v)=>side*v;
    // Locks that frame the face and fall in front of the shoulders.
    lock(head,hair,[[x(.1),.225,surf(.1,.225)+.012],[x(.19),.1,.118],[x(.228),-.06,.088],[x(.212),-.2,.092],[x(.242),-.31,.1]],.036,.016,.3);
    lock(head,hairMid,[[x(.18),.06,.07],[x(.25),-.14,.075],[x(.215),-.33,.115],[x(.275),-.5,.13],[x(.21),-.66,.142],[x(.25),-.79,.13]],.05,.024,.4);
    lock(head,hair,[[x(.2),.0,.03],[x(.285),-.2,.05],[x(.25),-.4,.09],[x(.32),-.58,.1],[x(.265),-.75,.11],[x(.31),-.88,.09]],.055,.026,.4);
    lock(head,hairLight,[[x(.19),.04,.082],[x(.258),-.14,.09],[x(.224),-.33,.13],[x(.283),-.5,.145],[x(.22),-.65,.156]],.01,.005,.5);
    const cheek=oval(head,material('#f2a9a8',{roughness:.9,transparent:true,opacity:.42}),x(.118),-.066,faceZ(.118,-.066)+.002,.036,.016,.004);cheek.rotation.y=side*.5;cheeks.push(cheek);
    // Almond eyes drawn as layered flat shapes: heavy upper lash with a wing, no outline ring.
    const lid=new T.Group();lid.position.set(x(.09),-.008,faceZ(.088,-.006)+.003);lid.rotation.y=side*.34;head.add(lid);
    const W=.066,HU=.039,HL=.024;
    const up=n=>HU*Math.pow(Math.max(0,1-n*n),.55)*(1+.1*n)+.007*n, lo=n=>-HL*Math.pow(Math.max(0,1-n*n),.7)*(1+.18*n)+.007*n;
    const flat=(surface,pts,z)=>{
      const g=new T.ShapeGeometry(new T.Shape(pts.map(([a,b])=>new T.Vector2(side*a,b))));
      const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,z-1.3*p.getX(i)*p.getX(i));
      g.computeVertexNormals();const m=new T.Mesh(g,surface);lid.add(m);return m;};
    const ns=[...Array(25)].map((_,i)=>i/12-1);
    const clipped=(cx,cy,rx,ry,floor=-1)=>[...Array(40)].map((_,i)=>{const a=i/40*Math.PI*2,px=cx+Math.cos(a)*rx,n=Math.max(-1,Math.min(1,px/W));
      return [px,Math.max(Math.max(floor,lo(n)+.001),Math.min(up(n)-.001,cy+Math.sin(a)*ry))];});
    flat(shine,[...ns.map(n=>[n*W,up(n)]),...ns.slice().reverse().map(n=>[n*W,lo(n)])],0);
    const irisGroup=new T.Group();lid.add(irisGroup);
    const inIris=(surface,pts,z)=>{const m=flat(surface,pts,z);irisGroup.add(m);return m;};
    inIris(iris,clipped(.002,.004,.034,.038),.0025);
    inIris(irisDeep,clipped(.002,.004,.034,.038,.012),.005);                    // shadow of the lid across the top of the iris
    inIris(irisLight,clipped(.002,-.011,.023,.017),.0075);
    inIris(eyes,clipped(.002,.006,.013,.018),.01);
    inIris(shine,clipped(-.011,.02,.009,.0085),.0125);
    inIris(shine,clipped(.013,-.008,.0035,.0035),.0125);
    const th=n=>.0045+.0075*Math.pow((n+1)/2,1.4);
    flat(eyes,[...ns.map(n=>[n*W,up(n)-.0025]),[W*1.24,up(1)+.011],...ns.slice().reverse().map(n=>[n*W,up(n)+th(n)])],.015);
    for(const [n,l,d] of [[.62,.008,.6],[.8,.01,.85],[.94,.01,1.1]]){const bx=n*W,byy=up(n)+th(n)-.002;
      flat(eyes,[[bx-.0035,byy],[bx+.0035,byy-.001],[bx+Math.sin(d)*l,byy+Math.cos(d)*l]],.015);}
    flat(material('#6a4238'),[...ns.filter(n=>n>.05).map(n=>[n*W,lo(n)+.001]),...ns.filter(n=>n>.05).reverse().map(n=>[n*W,lo(n)-.0012-.002*n])],.003);
    flat(material('#d9a99c',{roughness:.9}),[...ns.filter(n=>n>-.8&&n<.85).map(n=>[n*W,up(n)+th(n)+.007]),...ns.filter(n=>n>-.8&&n<.85).reverse().map(n=>[n*W,up(n)+th(n)+.0088])],.002);   // lid crease
    const brow=sweep(head,material('#8a5a48',{roughness:.8}),[[x(.036),.05,faceZ(.036,.05)+.004],[x(.085),.064,faceZ(.085,.064)+.004],[x(.14),.05,faceZ(.14,.05)+.004]],.0042,.0016,.5);   // soft brow
    brow.name='KT-brow-'+(side>0?'left':'right');brows.push({brow,side});
    lid.name='KT-eye-'+(side>0?'left':'right');irisGroup.name='KT-iris-'+(side>0?'left':'right');
    lids.push({lid,irisGroup,side});
    // Original opal pseudo-koala ears: spiral ridge on a rounded nacre shell with an elongated wing.
    const ear=new T.Group();ear.position.set(x(.195),.192,-.012);head.add(ear);
    const shell=oval(ear,pearlShadow,x(.036),.028,0,.087,.101,.063);shell.rotation.z=side*-.19;
    const upper=oval(ear,pearl,x(.038),.043,.025,.079,.086,.049);upper.rotation.z=side*-.16;
    const spiral=[];
    for(let j=0;j<=26;j++){
      const f=j/26,angle=-.48+f*Math.PI*2.06,r=.064*(1-f)+.014;
      spiral.push([x(.037+Math.cos(angle)*r),.045+Math.sin(angle)*r,.067+f*.008]);
    }
    sweep(ear,pearlLight,spiral,.022,.013,.72);
    sweep(ear,pearl,[[x(.079),.012,.027],[x(.089),-.038,.022],[x(.066),-.092,.019],[x(.011),-.142,.012]],.033,.009,.73);
    sweep(ear,pearlLight,[[x(.046),-.012,.06],[x(.054),-.038,.063],[x(.037),-.071,.051],[x(.004),-.098,.042]],.025,.006,.63);
    sweep(ear,pearlShadow,[[x(.093),-.012,.008],[x(.103),-.049,-.001],[x(.083),-.093,-.006]],.018,.004,.72);
  }


  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number(v)||0));
  function update(p={}){
    const yaw=clamp(p.yaw,-.65,.65),pitch=clamp(p.pitch,-.55,.55),roll=clamp(p.roll,-.6,.6),
      jaw=clamp((clamp(p.jaw)-.035)*1.5),smile=clamp(p.smile),pucker=clamp(p.pucker);
    head.rotation.set(-pitch,yaw,-roll,'YXZ');body.rotation.y=yaw*.12;body.rotation.z=-roll*.10;
    head.position.x=clamp(p.leanX,-.4,.4)*.075;head.position.y=1.48+clamp(p.leanY,-.4,.4)*.065;
    for(const {brow,side} of brows){const a=clamp((side>0?p.browL:p.browR)??p.brow,-1,1);brow.position.y=a*.019;}
    for(const cheek of cheeks){cheek.material.opacity=.42+smile*.24;}
    for(const {lid,irisGroup,side} of lids){
      lid.scale.y=Math.max(.07,1-clamp((side>0?p.blinkL:p.blinkR)*1.2));
      irisGroup.position.set(clamp(p.gazeX,-1,1)*.009,clamp(p.gazeY,-1,1)*.006,0);
    }
    lipMesh.scale.x=.022*(1+smile*.65+clamp(p.wide)*.42-pucker*.45);lipMesh.scale.y=.005+jaw*.023+pucker*.005;
    const asym=clamp((p.mouthL||0)-(p.mouthR||0),-1,1);lipMesh.rotation.z=asym*.18;mouth.rotation.z=asym*.18;lowerLip.rotation.z=asym*.18;
    lipMesh.position.y=-.112-jaw*.005+smile*.005;
    lowerLip.position.y=lipMesh.position.y-.005-jaw*.010;
    mouth.visible=jaw>.045;mouth.position.y=lipMesh.position.y;mouth.scale.x=lipMesh.scale.x*.81;mouth.scale.y=.003+jaw*.026+pucker*.005;
    mouthShine.visible=jaw>.25;mouthShine.position.y=mouth.position.y+mouth.scale.y*.56;mouthShine.scale.x=mouth.scale.x*.56;
  }
  function idle(t,quiet){t=quiet?0:t;body.position.y=Math.sin(t*2)*.014;update({blinkL:t%4.7>4.53?1:0,blinkR:t%4.7>4.53?1:0});head.rotation.x=.15+Math.sin(t*.85)*.1;head.rotation.z=Math.sin(t*.72)*.07;}
  update();return {root:avatar,update,idle};
}

export function models(parent) {
  const sphere = new T.SphereGeometry(1,24,16);
  const cube = new T.BoxGeometry(1,1,1);
  const oval = (g,m,x,y,z,a,b,c) => mesh(g,sphere,m,x,y,z,[a,b,c]);
  const box = (g,m,x,y,z,a,b,c) => mesh(g,cube,m,x,y,z,[a,b,c]);
  const lavender = material('#ae87ca'), trim = material('#e9c8ff'), metal = material('#544c60',{metalness:.55});
  const chair = new T.Group();
  chair.position.set(-4,0,14);
  parent.add(chair);
  chair.name="studio-chair";
  oval(chair,lavender,0,.51,.03,.52,.15,.49);
  oval(chair,lavender,0,.99,-.32,.51,.62,.19);
  const wings=[];
  for (const side of [-1,1]) {
    const hinge=new T.Group();
    hinge.position.set(side*.42,.99,-.30);
    chair.add(hinge);
    const wing=oval(hinge,trim,side*.02,.09,.09,.15,.45,.24);
    wing.rotation.z=side*-.23;
    wings.push({hinge,side});
    oval(chair,lavender,side*.42,.68,.07,.13,.11,.36);
    oval(chair,trim,side*.23,.57,.18,.26,.08,.25);
  }
  box(chair,metal,0,.25,0,.1,.43,.1);
  for (let i=0;i<5;i++) {
    const leg = new T.Group();
    leg.rotation.y=i*Math.PI*2/5;
    chair.add(leg);
    box(leg,metal,0,.075,.23,.08,.07,.46);
    oval(leg,metal,0,.055,.45,.08,.06,.045);
  }

  const ktRig=createKTRig();const avatar=ktRig.root;
  avatar.position.set(-2.7,0,13.1);avatar.rotation.y=.65;parent.add(avatar);
  const koalaRig=createKoalaRig();
  const koala=koalaRig.root;
  koala.position.set(-1.8,.03,13.4);
  koala.rotation.y=.25;
  parent.add(koala);
  modelSlot(avatar,'kt');modelSlot(koala,'koala');
  let openness=0;
  return (time,quiet)=>{
    const target=chair.userData.open?1:0;
    openness=quiet?target:openness+(target-openness)*.12;
    for(const {hinge,side} of wings)hinge.rotation.y=side*openness*.86;
    const t=quiet?0:time;
    ktRig.idle(t,quiet);
    koalaRig.idle(time,quiet);
  };
}

