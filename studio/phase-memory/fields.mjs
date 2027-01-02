// Matched Fourier synthesis on a periodic square. Every k has one representative
// from ±k, below Nyquist, so changing its angle cannot redistribute spatial power.
import { simulate } from './model.mjs?v=phase1';
import { protocol } from './protocol.mjs?v=fields1';

export const conditions = ['Coherent', 'Randomized', 'Recursive'];
const tau = 2*Math.PI, n = protocol.size;
const directions = [[1,0],[0,1],[1,1],[1,-1],[2,1],[1,2],[2,-1],[1,-2],
                    [3,1],[1,3],[3,-1],[1,-3],[3,2],[2,3],[3,-2],[2,-3]];
const modes = directions.flatMap(([a,b])=>[1,2,4,8].map(h=>({a:a*h,b:b*h,h})));
const basis = modes.map(({a,b})=>{
  const cos=new Float64Array(n*n), sin=new Float64Array(n*n);
  for(let i=0;i<n*n;i++){
    const u=tau*(a*(i%n)+b*Math.floor(i/n))/n;
    cos[i]=Math.cos(u); sin[i]=Math.sin(u);
  }
  return {cos,sin};
});

function randomSource(seed){
  let x=seed;
  return ()=>{
    x=(x+0x6D2B79F5)>>>0;
    let t=Math.imul(x^x>>>15,1|x);
    t^=t+Math.imul(t^t>>>7,61|t);
    return ((t^t>>>14)>>>0)/4294967296;
  };
}

// The original bench supplies two reference angles and a shared energy trace.
// This is an added spatial model, not a measured image of a resonator.
export function setup(seed){
  const run=simulate({pump:6,detune:0,seed});
  const p=run.phaseWindows.at(-1);
  if(!p.reliable) throw Error('No reliable phase reference for this seed.');
  const energy=protocol.times.map(t=>run.energy[(run.cut+t)*50]);
  const rand=randomSource(seed);
  const waves=modes.map(({a,b,h})=>{
    const r=Math.hypot(a,b);
    const amp=(.65+.7*rand())/Math.pow(r,.65);
    const hz=.12*Math.sqrt(r)+.016*(rand()-.5);
    return {a,b,h,amp,hz,aligned:a*p.x+b*p.y,random:tau*rand()};
  });
  const rms=Math.sqrt(waves.reduce((s,w)=>s+w.amp*w.amp/2,0));
  // The recursive arm begins at the same random angles as the surrogate.
  // Each octave responds to its parent simultaneously, only before release.
  let angles=waves.map(w=>w.random);
  for(let step=0;step<64;step++){
    angles=angles.map((phi,i)=>waves[i].h===1 ? phi :
      phi+.1*Math.sin(2*angles[i-1]-phi));
  }
  return {seed,energy,waves:waves.map((w,i)=>({
    ...w,amp:w.amp/rms,phase:[w.aligned,w.random,angles[i]]
  }))};
}

export function field(model,arm,t){
  const grid=new Float64Array(n*n);
  const envelope=Math.sqrt(model.energy[t]/model.energy[0]);
  for(let j=0;j<modes.length;j++){
    const {amp,hz,phase}=model.waves[j], angle=phase[arm]+tau*hz*t;
    const x=amp*envelope*Math.cos(angle), y=amp*envelope*Math.sin(angle);
    const {cos,sin}=basis[j];
    for(let i=0;i<grid.length;i++) grid[i]+=x*cos[i]-y*sin[i];
  }
  return grid;
}

// Unbiased Fisher–Yates for the six possible display orders.
export function shuffle(){
  const a=[0,1,2], u=new Uint32Array(1);
  for(let i=2;i>0;i--){
    const limit=2**32-(2**32%(i+1));
    do { crypto.getRandomValues(u); } while(u[0]>=limit);
    const j=u[0]%(i+1);
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
