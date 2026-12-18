// Optional condo-scale companion to Lantern Lane's load-shedding lesson.
// These are fictional, discrete game cycles, not performance estimates for hardware.
import * as T from 'three';

const STORE = 'mw-condo-eco-v1';
const CAP = 4;
export const ecoStart = () => ({ charge: CAP, water: 0, growth: 0, harvest: 0 });

export function ecoAction(s, action, phase) {
  if (phase !== 'day' && phase !== 'limbo') return [s, 'Wait until the shaking passes.'];
  if (action === 'solar') {
    if (phase !== 'day') return [s, 'No usable sun in Limbo. Use the stored charge; the main grid is still down.'];
    if (s.charge === CAP) return [s, 'The balcony battery is full.'];
    return [{...s, charge:CAP}, 'Daylight topped up the balcony battery.'];
  }
  if (action === 'water') {
    if (s.water >= 2) return [s, 'The tank is full. Water the greens before running another cycle.'];
    if (s.charge < 2) return [s, 'The air-water generator needs two bars. Save the last bar or wait for daylight.'];
    return [{...s, charge:s.charge-2, water:s.water+1}, 'A little water condenses from the air. Two battery bars spent.'];
  }
  if (action === 'garden') {
    if (s.growth === 2) return [{...s, growth:0, harvest:s.harvest+1}, 'You picked a handful of greens. The tray is ready for another crop.'];
    if (!s.water) return [s, 'The soil is dry. Run the air-water generator first.'];
    return [{...s, water:s.water-1, growth:s.growth+1}, s.growth ? 'The second watering filled out the leaves. Ready to harvest.' : 'The leaves perk up. Water once more to finish this crop.'];
  }
  return [s, ''];
}

export function mountCondoEco({world, morning, storage}) {
  const make = (color, light = false) => new T.MeshStandardMaterial({color, roughness:.68, ...(light ? {emissive:color,emissiveIntensity:.6} : {})});
  const shell=make('#dcd9ed'), dark=make('#2d384a'), glass=make('#4daaaa',true), soil=make('#514338'), leaf=make('#74c083'), lime=make('#aada83',true);
  const box=(x,y,z,w,h,d,m,solid=false)=>world.box(x,y,z,w,h,d,m,solid);
  const at={solar:[864.45,1.62],water:[867.1,-2.28],garden:[864.48,-2.68]};
  const fallback=ecoStart();
  let state=fallback;
  try {
    const saved=JSON.parse(storage.getItem(STORE));
    if (saved) state=Object.fromEntries(Object.entries(fallback).map(([key,value])=>{
      const max=key==='charge'?CAP:key==='harvest'?Number.MAX_SAFE_INTEGER:2;
      return [key,Number.isInteger(saved[key]) ? Math.max(0,Math.min(max,saved[key])) : value];
    }));
  } catch {}
  // The collector sits just beyond the west glass, on a small exterior platform;
  // its battery is accessible from indoors without crossing the window collider.
  box(862.25,.76,1.6,1.17,.12,1.56,dark);
  const panel=box(862.23,1.00,1.6,1.03,.055,1.37,dark);panel.rotation.z=-.34;
  for(let i=0;i<5;i++) for(let j=0;j<3;j++){
    const cell=box(861.88+i*.17,1.155-i*.06,1.17+j*.42,.135,.02,.35,glass);cell.rotation.z=-.34;
  }
  box(863.50,.25,1.62,.54,.50,.63,dark,true);
  const bars=Array.from({length:CAP},(_,i)=>box(863.79,.35,1.42+.13*i,.02,.074,.075,lime));
  box(867.1,.38,-3.49,.68,.76,.63,shell,true);
  box(867.1,.47,-3.163,.45,.32,.03,dark);
  const tank=box(867.1,.46,-3.142,.32,.06,.014,glass);
  for(const z of [-3.03,-2.32]){
    box(863.61,.42,z,.59,.83,.044,dark);
  }
  box(863.61,.86,-2.67,.67,.11,1.04,shell,true);
  box(863.61,.93,-2.67,.55,.04,.91,soil);
  const leaves=[];
  for(let i=0;i<6;i++){
    const px=863.45+(i%2)*.31,pz=-3+(i%3)*.32;
    for(let j=0;j<3;j++){
      const o=box(px+Math.cos(j*2.1)*.065,1.02,pz+Math.sin(j*2.1)*.072,.08,.11,.17,leaf);o.rotation.y=j*2.1;o.rotation.z=(j-1)*.48;leaves.push(o);
    }
  }
  function refresh(){
    bars.forEach((o,i)=>{o.visible=i<state.charge;});
    tank.visible=state.water>0;
    tank.scale.y=state.water || 1;
    leaves.forEach(o=>o.scale.setScalar(.47+state.growth*.25));
  }
  function run(id){
    const [next,msg]=ecoAction(state,id,morning.phase);state=next;
    try{storage.setItem(STORE,JSON.stringify(state));}catch{}
    refresh();
    morning.say(msg+' Solar '+state.charge+'/'+CAP+' · tank '+state.water+'/2 · greens '+state.growth+'/2',6);
  }
  morning.hooks.push(({dist,home})=>{
    if(!home || !['day','limbo'].includes(morning.phase)) return null;
    for(const [id,[x,z]] of Object.entries(at)){
      if(dist(x,z)> .82) continue;
      const label={solar:'Check balcony solar · '+state.charge+'/'+CAP,
        water:'Run air-water generator · 2 bars',
        garden:state.growth===2?'Harvest the greens':'Water the indoor greens · '+state.growth+'/2'}[id];
      return {label,run:()=>run(id),low:true};
    }
    return null;
  });
  refresh();
}
