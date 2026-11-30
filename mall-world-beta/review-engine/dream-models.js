import * as T from 'three';

export const material = (color, extra = {}) => new T.MeshStandardMaterial({color, roughness:.72, ...extra});
export function mesh(group, geometry, surface, x, y, z, scale = [1,1,1]) {
  const object = new T.Mesh(geometry,surface);
  object.position.set(x,y,z);
  object.scale.set(...scale);
  group.add(object);
  return object;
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

  const skin = material('#e8b09d'), hair=material('#261e35'), hairLight=material('#49334f'), dress=material('#53426b');
  const eyes=material('#281a36'), shine=material('#fff4eb'), blush=material('#d57791'), boot=material('#211c32');
  const avatar=new T.Group();
  avatar.position.set(-2.7,0,13.1);
  avatar.rotation.y=.65;
  parent.add(avatar);
  const body=new T.Group();
  avatar.add(body);
  oval(body,dress,0,1.02,0,.235,.31,.135);
  oval(body,skin,0,1.26,0,.08,.13,.077);
  mesh(body,new T.CylinderGeometry(.145,.29,.32,32),dress,0,.78,0);
  for(let side of [-1,1]){
    oval(body,trim,side*.19,1.15,.005,.09,.09,.095);
    oval(body,dress,side*.245,1.02,0,.069,.16,.067).rotation.z=side*.25;
    oval(body,skin,side*.28,.86,.025,.055,.14,.054).rotation.z=side*-.13;
    oval(body,skin,side*.28,.73,.045,.05,.065,.045);
    oval(body,skin,side*.10,.52,0,.074,.23,.075);
    oval(body,boot,side*.10,.245,.015,.08,.20,.076);
    oval(body,boot,side*.10,.068,.06,.087,.07,.14);
  }
  const head=new T.Group();
  head.position.y=1.47;
  body.add(head);
  oval(head,hair,0,.035,-.095,.267,.29,.23);
  oval(head,skin,0,0,0,.207,.228,.181);
  oval(head,skin,0,-.027,.173,.025,.027,.027);
  oval(head,blush,0,-.102,.164,.036,.011,.009);
  const lids=[];
  for(const side of [-1,1]){
    oval(head,hair,side*.19,-.17,-.06,.073,.34,.12).rotation.z=side*.14;
    oval(head,hairLight,side*.177,-.155,.015,.024,.26,.068).rotation.z=side*.12;
    oval(head,blush,side*.116,-.063,.146,.041,.016,.009);
    oval(head,eyes,side*.085,.006,.159,.055,.048,.017);
    const lid=new T.Group();
    lid.position.set(side*.085,.003,.175);
    head.add(lid);
    oval(lid,shine,0,0,0,.044,.034,.009);
    oval(lid,eyes,-side*.007,0,.009,.027,.033,.009);
    oval(lid,shine,-.009,.012,.016,.009,.009,.004);
    lids.push(lid);
    oval(head,hair,side*.081,.142,.113,.10,.111,.092).rotation.z=side*.42;
    const wing=new T.Group();
    wing.position.set(side*.19,.19,0);
    head.add(wing);
    for(let i=0;i<3;i++) oval(wing,trim,side*(.04+i*.037),.055+i*.025,0,.095,.027,.017).rotation.z=side*(.9-i*.19);
  }

  const koala=new T.Group();
  koala.position.set(-1.8,.03,13.4);
  koala.rotation.y=.25;
  parent.add(koala);
  const gray=material('#9796a7'), fluff=material('#dfc4d4'), black=material('#323041'), scarf=material('#e79bbd');
  oval(koala,gray,0,.29,0,.235,.27,.17);
  oval(koala,fluff,0,.27,.13,.15,.17,.065);
  const koalaHead=new T.Group();
  koalaHead.position.set(0,.60,0);
  koala.add(koalaHead);
  oval(koalaHead,gray,0,0,0,.265,.225,.179);
  oval(koalaHead,black,0,-.025,.164,.075,.102,.048);
  oval(koalaHead,shine,-.017,.015,.206,.017,.023,.009);
  for(const side of [-1,1]){
    oval(koalaHead,gray,side*.22,.125,0,.135,.138,.081);
    oval(koalaHead,fluff,side*.238,.131,.057,.096,.102,.037);
    oval(koalaHead,black,side*.111,.028,.15,.028,.031,.017);
    oval(koalaHead,shine,side*.11+.006,.037,.166,.008,.008,.005);
    oval(koala,gray,side*.195,.27,.073,.075,.14,.076).rotation.z=side*.25;
    oval(koala,gray,side*.14,.08,.075,.105,.073,.116);
  }
  oval(koala,scarf,0,.445,.035,.21,.05,.16);
  oval(koala,scarf,.11,.357,.152,.045,.11,.028).rotation.z=.2;
  let openness=0;
  return (time,quiet)=>{
    const target=chair.userData.open?1:0;
    openness=quiet?target:openness+(target-openness)*.12;
    for(const {hinge,side} of wings)hinge.rotation.y=side*openness*.86;
    const t=quiet?0:time;
    body.position.y=Math.sin(t*2)*.014;
    head.rotation.x=.15+Math.sin(t*.85)*.1;
    head.rotation.z=Math.sin(t*.72)*.07;
    for(const lid of lids) lid.scale.y=t%4.7>4.53?.12:1;
    koalaHead.rotation.z=Math.sin(t*1.4)*.13;
    koala.position.y=.03+Math.max(0,Math.sin(t*1.3-.6))*.055;
  };
}
