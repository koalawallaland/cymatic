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
  const gray=material('#9796a7'),fluff=material('#dfc4d4'),black=material('#323041'),
    scarf=material('#e79bbd'),shine=material('#fff4eb'),mouthMat=material('#573b4c');
  const joints=[];
  const joint=(parent,name,x,y,z)=>{const bone=new T.Bone();bone.name=name;bone.position.set(x,y,z);parent.add(bone);joints.push(bone);return bone;};
  const body=joint(root,'koala-body',0,0,0);
  oval(body,gray,0,.29,0,.235,.27,.17);
  oval(body,fluff,0,.27,.13,.15,.17,.065);
  const head=joint(body,'koala-head',0,.60,0);
  oval(head,gray,0,0,0,.265,.225,.179);
  oval(head,black,0,-.025,.164,.075,.102,.048);
  oval(head,shine,-.017,.015,.206,.017,.023,.009);
  const jaw=joint(head,'koala-jaw',0,-.137,.138);
  const mouth=oval(jaw,mouthMat,0,-.006,.009,.033,.009,.008);
  const smile=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-.025,.003,.013),new T.Vector3(0,-.009,.016),new T.Vector3(.025,.003,.013)]),12,.004,6,false),black);
  jaw.add(smile);mouth.visible=false;
  const eyes=[],ears=[],arms=[],feet=[];
  for(const side of [-1,1]){
    const ear=joint(head,'koala-ear-'+(side>0?'left':'right'),side*.196,.102,0);
    oval(ear,gray,side*.024,.023,0,.135,.138,.081);
    oval(ear,fluff,side*.042,.029,.057,.096,.102,.037);
    const eye=new T.Group();eye.name='koala-eye-'+(side>0?'left':'right');eye.position.set(side*.111,.028,.15);head.add(eye);
    const pupil=new T.Group();eye.add(pupil);
    oval(pupil,black,0,0,0,.028,.031,.017);
    oval(pupil,shine,.006,.009,.016,.008,.008,.005);
    const arm=joint(body,'koala-arm-'+(side>0?'left':'right'),side*.173,.36,.045);
    oval(arm,gray,side*.022,-.09,.028,.075,.14,.076).rotation.z=side*.25;
    const foot=joint(body,'koala-foot-'+(side>0?'left':'right'),side*.14,.12,.04);
    oval(foot,gray,0,-.04,.035,.105,.073,.116);
    eyes.push({eye,pupil,side});ears.push({ear,side});arms.push({arm,side});feet.push({foot,side});
  }
  oval(body,scarf,0,.445,.035,.21,.05,.16);
  const scarfJoint=joint(body,'koala-scarf',.095,.417,.15);
  oval(scarfJoint,scarf,.015,-.06,.002,.045,.11,.028).rotation.z=.2;
  const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number(v)||0));
  function update(p={}){
    const yaw=clamp(p.yaw,-.65,.65),pitch=clamp(p.pitch,-.55,.55),roll=clamp(p.roll,-.6,.6),
      open=clamp((clamp(p.jaw)-.035)*1.65),smileAmount=clamp(p.smile),wave=clamp(p.wave),bounce=clamp(p.bounce);
    head.rotation.set(-pitch,yaw,-roll,'YXZ');
    body.rotation.z=-roll*.10;body.rotation.y=yaw*.10;
    for(const {eye,pupil,side} of eyes){
      const amount=1-clamp((side>0?p.blinkL:p.blinkR)*1.2);eye.scale.y=Math.max(.06,amount);
      pupil.position.set(clamp(p.gazeX,-1,1)*.007,clamp(p.gazeY,-1,1)*.005,0);
    }
    for(const {ear,side} of ears){ear.rotation.z=side*(clamp(p.brow)*.19+smileAmount*.06);ear.rotation.y=side*wave*.12;}
    for(const {arm,side} of arms){arm.rotation.z=-side*(side>0?wave*1.2:smileAmount*.11);arm.rotation.x=-bounce*.16;}
    for(const {foot,side} of feet){foot.rotation.x=bounce*.18;foot.rotation.z=side*bounce*.05;}
    scarfJoint.rotation.z=-roll*.24+wave*.12;
    mouth.visible=open>.045;smile.visible=!mouth.visible;mouth.scale.y=.009+open*.026;mouth.scale.x=.033*(1+smileAmount*.18);jaw.position.y=-.137-open*.009;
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
  const skin = material('#efc8b6',{roughness:.8}), roots=material('#4b2e30'),
    hair=material('#80513e',{roughness:.77}), hairLight=material('#b58060',{roughness:.7}),
    hairMid=material('#926047',{roughness:.73}), hairShade=material('#654035',{roughness:.8});
  const knit=material('#f3eef3',{roughness:.91}), knitShadow=material('#d9d1df',{roughness:.94}),
    skirt=material('#353043',{roughness:.9}), boot=material('#28232f',{roughness:.62});
  const eyes=material('#302232'), iris=material('#4b91bf',{roughness:.48}), irisLight=material('#87c9df',{roughness:.48}),
    shine=material('#fff7ed'), blush=material('#db9299',{roughness:.88}), lip=material('#c8838c');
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
  mesh(body,new T.CylinderGeometry(.145,.252,.30,40),skirt,0,.745,0,[1,1,.83]);
  for(let side of [-1,1]){
    const arm=oval(body,knit,side*.22,1.01,0,.069,.187,.068);arm.rotation.z=side*.22;
    const forearm=oval(body,knit,side*.266,.842,.015,.052,.13,.055);forearm.rotation.z=side*.08;
    oval(body,knitShadow,side*.277,.743,.025,.053,.025,.057);
    oval(body,skin,side*.279,.696,.043,.049,.065,.047);
    oval(body,skin,side*.104,.495,0,.073,.218,.076);
    oval(body,boot,side*.105,.235,.012,.079,.19,.079);
    oval(body,boot,side*.105,.064,.064,.083,.064,.137);
    oval(body,knitShadow,side*.105,.407,.009,.081,.015,.081);
  }
  const head=new T.Group();
  head.name='KT-head';
  head.position.y=1.48;
  body.add(head);
  oval(head,roots,0,.036,-.074,.254,.292,.235);
  oval(head,hairShade,0,.067,-.08,.252,.278,.219);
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
    const top=.276-.028*edge*edge, bottom=.073+.019*edge+.009*Math.cos(u*Math.PI*5);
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
  for(const side of [-1,1]){
    const x=(v)=>side*v;
    sweep(head,hairShade,[[x(.15),.15,-.105],[x(.231),-.09,-.12],[x(.192),-.30,-.094],[x(.264),-.49,-.07],[x(.226),-.66,-.045]],.095,.035,.93);
    sweep(head,hair,[[x(.17),.16,-.061],[x(.217),-.06,-.005],[x(.19),-.25,.026],[x(.267),-.41,.035],[x(.221),-.59,.06],[x(.155),-.63,.095]],.066,.009,.87);
    sweep(head,hairMid,[[x(.197),.017,.038],[x(.242),-.14,.071],[x(.204),-.29,.115],[x(.272),-.46,.131],[x(.239),-.56,.113]],.045,.012,.8);
    sweep(head,hairLight,[[x(.202),.074,.076],[x(.218),-.09,.073],[x(.197),-.22,.092],[x(.242),-.37,.13],[x(.249),-.46,.144]],.011,.003,.72);
    oval(head,blush,x(.117),-.067,.148,.036,.012,.005);
    // Layered anime-like blue eyes, with soft half-lidded upper lash.
    const lid=new T.Group();lid.position.set(x(.085),.006,.172);head.add(lid);
    oval(lid,eyes,0,0,0,.057,.045,.014);
    oval(lid,shine,0,-.003,.008,.048,.035,.009);
    const irisGroup=new T.Group();lid.add(irisGroup);
    oval(irisGroup,iris,0,-.001,.017,.031,.035,.009);
    oval(irisGroup,irisLight,0,-.01,.023,.024,.018,.006);
    oval(irisGroup,eyes,0,.002,.026,.014,.025,.006);
    oval(irisGroup,shine,-.01,.012,.032,.009,.010,.004);
    oval(irisGroup,shine,.012,-.012,.029,.004,.005,.003);
    sweep(lid,eyes,[[x(-.049),.012,.012],[x(-.025),.035,.016],[x(.014),.037,.014],[x(.05),.012,.01],[x(.058),.022,.006]],.005,.002,.8);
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
      lid.scale.y=.81*Math.max(.07,1-clamp((side>0?p.blinkL:p.blinkR)*1.2));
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
