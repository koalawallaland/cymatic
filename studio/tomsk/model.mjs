// All frequencies are image coordinates, in vertical pixels. No sample rate in Hz is assumed.
export const W=544, H=510;
export const fitted={drift:100, fold:1361.35, harmonics:100, shift:0};
// Smoothed comb spacing read from the crop at eight-column intervals, then the right edge.
// These are the only time-dependent fit parameters. No reference image is read at render time.
const knots=[
  47.777,47.829,47.897,47.948,48.042,48.195,48.248,48.273,48.287,48.277,
  48.224,48.241,48.289,48.445,48.694,48.895,49.127,49.330,49.499,49.638,
  49.798,49.979,50.157,50.390,50.543,50.712,50.868,51.039,51.270,51.488,
  51.716,51.974,52.214,52.599,52.782,52.948,53.062,52.997,52.630,52.108,
  51.913,51.326,50.805,50.217,49.980,49.931,49.781,49.397,48.876,48.252,
  47.526,46.775,46.466,46.665,47.221,47.611,47.574,47.673,48.137,48.403,
  48.623,48.777,49.137,49.346,49.200,48.975,48.879,48.801,48.756
];
const clamp=(n,m=1)=>Math.min(m,Math.max(0,n));
export function pitch(x,{drift,shift}){
  const t=clamp(x-shift,W-1), i=Math.min(67,Math.floor(t/8)), u=(t-8*i)/(i===67?7:8);
  const a=knots[i-1]??knots[i], b=knots[i], c=knots[i+1], d=knots[i+2]??c;
  const p=b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
  return 49.3+(p-49.3)*drift/100;
}

export function alias(f,period){
  return Math.abs(f-period*Math.round(f/period));
}

// Closed-form short-window power model. Each locally stationary, random-phase
// partial contributes a Gaussian line and a broader skirt. Powers add incoherently.
const palette=['060620','001063','0017ae','005dd0','00c4cb','1cd992','9be577','ffdf76','fffce3','ffffff'];
const lut=new Uint8ClampedArray(1024*3);
for(let i=0;i<1024;i++){
  const z=i/1023*(palette.length-1), n=Math.min(palette.length-2,Math.floor(z));
  for(let c=0;c<3;c++){
    const at=j=>parseInt(palette[j].slice(2*c,2*c+2),16);
    lut[3*i+c]=at(n)+(z-n)*(at(n+1)-at(n));
  }
}
const line=Float32Array.from({length:8193},(_,i)=>{
  const d=i/1024;
  return Math.exp(-.5*d*d)+.175*Math.exp(-.049*d*d);
});
const envelope=Float32Array.from({length:H},(_,y)=>Math.exp(-((y-108)**2)/11200));
export function synthesize(settings,rgba=new Uint8ClampedArray(W*H*4)){
  let seed=1719;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296-.5;
  const power=new Float32Array(H);
  for(let x=0;x<W;x++){
    const p=pitch(x,settings);
    power.fill(0);
    for(let n=1;n<=99;n++){
      const y0=alias(n*p,settings.fold);
      if(y0>H+30)continue;
      const group=Math.round(n*p/settings.fold);
      const gain=group===0?1:(group===1 ? .31 : group===2 ? .086 : .027)*settings.harmonics/100;
      if(!gain)continue;
      const width=(group===0?1.75:1.05)+2.65*Math.exp(-y0*y0/24500)*(group===0?1:.15);
      const span=8*width;
      for(let y=Math.max(0,Math.floor(y0-span));y<=Math.min(H-1,y0+span);y++){
        const d=(y-y0)/width;
        power[y]+=gain*line[Math.min(8192,Math.round(Math.abs(d)*1024))];
      }
    }
    const streak=noise();
    for(let y=0;y<H;y++){
      const low=envelope[y];
      const floor=.025+.16*low+.033*(1-y/H);
      const response=clamp(y/47)**3;
      const energy=response*(floor+power[y]*(1+low));
      const grain=.069*noise()+streak*(.045+.1*low);
      const level=clamp(Math.log1p(energy*23)/3.91+grain);
      const i=(y*W+x)*4, j=Math.round(level*1023)*3;
      rgba[i]=lut[j];rgba[i+1]=lut[j+1];rgba[i+2]=lut[j+2];rgba[i+3]=255;
    }
  }
  return rgba;
}
export function luma(rgba){
  const a=new Float32Array(rgba.length/4);
  for(let i=0;i<a.length;i++)a[i]=(.299*rgba[4*i]+.587*rgba[4*i+1]+.114*rgba[4*i+2])/255;
  return a;
}
