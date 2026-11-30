import * as T from 'three';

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
export function createKoalaRig(){
  const root=new T.Group();root.name='KOALA-avatar';
  const sphere=new T.SphereGeometry(1,24,16);
  const oval=(g,m,x,y,z,a,b,c)=>mesh(g,sphere,m,x,y,z,[a,b,c]);
  // Colours and face follow the koala drawn on KT's koe instrument: warm taupe fur, cream muzzle,
  // belly and ear lining, pink inner ears and cheeks, a big brown nose, large sparkling brown eyes.
  // A fine noise bump makes the smooth shapes shade like short fur.
  const furCanvas=document.createElement('canvas');furCanvas.width=furCanvas.height=128;{const g=furCanvas.getContext('2d');g.fillStyle='#808080';g.fillRect(0,0,128,128);for(let i=0;i<5200;i++){const v=Math.random()*255|0;g.strokeStyle=`rgba(${v},${v},${v},.5)`;g.beginPath();const x=Math.random()*128,y=Math.random()*128;g.moveTo(x,y);g.lineTo(x+(Math.random()-.5)*3,y+2+Math.random()*4);g.stroke();}}
  const furBump=new T.CanvasTexture(furCanvas);furBump.wrapS=furBump.wrapT=T.RepeatWrapping;furBump.repeat.set(5,5);
  const fur={roughness:1,bumpMap:furBump,bumpScale:2.2};
  const gray=material('#a99a90',fur),grayDark=material('#958579',fur),fluff=material('#f7e8d5',fur),
    pink=material('#f0b1aa',{roughness:.9}),nose=material('#5b3f38',{roughness:.5}),black=material('#3a2622'),
    iris=material('#6b3d24',{roughness:.4}),irisLight=material('#b9773f',{roughness:.4}),shine=material('#fffaf2'),mouthMat=material('#7a4a44');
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
  const skin = material('#f7dfd3',{roughness:.8}), roots=material('#7d4d3d',{roughness:.6}),
    hair=material('#7d4d3d',{roughness:.6}), hairLight=material('#a8735a',{roughness:.5}),
    hairMid=material('#8d5946',{roughness:.56}), hairShade=material('#5a372f',{roughness:.7});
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
  oval(head,roots,0,.036,-.074,.254,.292,.235);
  oval(head,hair,0,.067,-.08,.252,.278,.219);
  // Slim chin, healthy soft cheeks, chestnut roots at the crown.
  oval(head,skin,0,-.006,.009,.2,.227,.181);
  oval(head,skin,0,-.026,.179,.013,.017,.013);
  const lipMesh=oval(head,lip,0,-.112,.165,.034,.007,.006);
  const lowerLip=oval(head,blush,0,-.117,.164,.024,.007,.005);
  const mouth=oval(head,material('#533442'),0,-.113,.172,.028,.008,.006);mouth.visible=false;
  const mouthShine=oval(head,shine,0,-.109,.179,.019,.003,.002);mouthShine.visible=false;
  const lids=[];
  // Continuous scalloped fringe surface with fine sculpted highlights, not separate spheres.
  function fringePoint(u,t){
    const edge=Math.abs(u),x=u*(.135+.068*t);
    const top=.276-.028*edge*edge, bottom=.06+.03*edge+.011*Math.cos(u*Math.PI*7)+.028*Math.exp(-(u-.12)*(u-.12)*30);   // wispy, parted a little off-centre
    const y=top+(bottom-top)*t;
    const faceFront=.009+.181*Math.sqrt(Math.max(0,1-Math.pow(x/.2,2)-Math.pow((y+.006)/.227,2)));
    const z=faceFront+.023+.006*Math.sin(Math.PI*t);
    return [x,y,z];
  }
  const fv=[],fi=[],cols=36,rows=16;
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++)fv.push(...fringePoint(j/cols*2-1,i/rows));
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
    const a=i*(cols+1)+j,b=a+1,c=a+cols+1,d=c+1;fi.push(a,c,b,b,c,d);
  }
  const fringeGeo=new T.BufferGeometry();fringeGeo.setAttribute('position',new T.Float32BufferAttribute(fv,3));fringeGeo.setIndex(fi);fringeGeo.computeVertexNormals();
  head.add(new T.Mesh(fringeGeo,hair));
  for(const u of [-.78,-.5,-.24,.17,.43,.69]){
    const points=[.2,.39,.61,.81,.96].map(t=>{const p=fringePoint(u+t*.015,t);p[2]+=.003;return p;});
    sweep(head,hairMid,points,.006,.002,.6);
  }
  // Long layered curls: thicker shadow masses behind, thinner glossy locks framing the face.
  oval(head,hairShade,0,-.25,-.12,.27,.42,.15);                             // the length down her back
  for(const side of [-1,1]){
    const x=(v)=>side*v;
    sweep(head,hair,[[x(.2),.1,-.09],[x(.3),-.16,-.07],[x(.25),-.4,-.03],[x(.34),-.6,.0],[x(.28),-.8,.03],[x(.2),-.9,.06]],.085,.012,.9);
    sweep(head,hairMid,[[x(.1),.0,-.16],[x(.17),-.3,-.17],[x(.1),-.56,-.15],[x(.18),-.78,-.12],[x(.12),-.93,-.1]],.09,.02,.9);
    sweep(head,hairLight,[[x(.25),-.05,.02],[x(.31),-.24,.03],[x(.265),-.44,.06],[x(.33),-.62,.07]],.014,.004,.7);
    sweep(head,hair,[[x(.12),.2,.14],[x(.2),.1,.13],[x(.235),-.06,.11],[x(.215),-.2,.12]],.03,.008,.6);          // side-swept fringe piece framing the cheek
    sweep(head,hairShade,[[x(.15),.15,-.105],[x(.231),-.09,-.12],[x(.192),-.30,-.094],[x(.264),-.49,-.07],[x(.226),-.66,-.045]],.095,.035,.93);
    sweep(head,hair,[[x(.17),.16,-.061],[x(.217),-.06,-.005],[x(.19),-.25,.026],[x(.267),-.41,.035],[x(.221),-.59,.06],[x(.155),-.63,.095]],.066,.009,.87);
    sweep(head,hairMid,[[x(.197),.017,.038],[x(.242),-.14,.071],[x(.204),-.29,.115],[x(.272),-.46,.131],[x(.239),-.56,.113]],.045,.012,.8);
    sweep(head,hairLight,[[x(.202),.074,.076],[x(.218),-.09,.073],[x(.197),-.22,.092],[x(.242),-.37,.13],[x(.249),-.46,.144]],.011,.003,.72);
    oval(head,blush,x(.125),-.072,.146,.04,.014,.005);
    // Layered anime-like blue eyes, with soft half-lidded upper lash.
    const lid=new T.Group();lid.position.set(x(.09),-.008,.168);lid.rotation.y=side*.2;lid.scale.x=1.14;head.add(lid);
    oval(lid,eyes,0,0,0,.066,.058,.014);
    oval(lid,shine,0,-.004,.008,.057,.047,.009);
    const irisGroup=new T.Group();lid.add(irisGroup);
    oval(irisGroup,iris,0,-.001,.017,.041,.047,.009);
    oval(irisGroup,irisDeep,0,.014,.02,.038,.03,.007);                        // darker upper iris
    oval(irisGroup,irisLight,0,-.018,.023,.031,.022,.006);
    oval(irisGroup,eyes,0,.004,.026,.017,.028,.006);
    oval(irisGroup,shine,-side*.014,.018,.032,.013,.014,.004);
    oval(irisGroup,shine,side*.016,-.018,.029,.005,.006,.003);
    sweep(lid,eyes,[[x(-.058),.012,.012],[x(-.03),.047,.016],[x(.016),.05,.014],[x(.058),.02,.01],[x(.078),.034,.004]],.0075,.002,.8);   // upper lash with an outer flick
    sweep(lid,eyes,[[x(.03),.044,.014],[x(.06),.05,.008],[x(.074),.058,.002]],.004,.001,.8);
    sweep(lid,hairShade,[[x(-.03),-.05,.012],[x(.01),-.056,.014],[x(.046),-.044,.01]],.002,.001,.8);                              // lower lash line
    sweep(head,hairShade,[[x(.04),.084,.185],[x(.09),.098,.176],[x(.14),.086,.152]],.004,.002,.8);                               // brow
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
    for(const {lid,irisGroup,side} of lids){
      lid.scale.y=.84*Math.max(.07,1-clamp((side>0?p.blinkL:p.blinkR)*1.2));
      irisGroup.position.set(clamp(p.gazeX,-1,1)*.009,clamp(p.gazeY,-1,1)*.006,0);
    }
    lipMesh.scale.x=.034*(1+smile*.45-pucker*.35);lipMesh.scale.y=.007+jaw*.016;
    lipMesh.position.y=-.112-jaw*.005+smile*.005;
    lowerLip.position.y=lipMesh.position.y-.005-jaw*.010;
    mouth.visible=jaw>.045;mouth.position.y=lipMesh.position.y;mouth.scale.x=lipMesh.scale.x*.81;mouth.scale.y=.003+jaw*.020;
    mouthShine.visible=jaw>.35;mouthShine.position.y=mouth.position.y+mouth.scale.y*.56;mouthShine.scale.x=mouth.scale.x*.56;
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
