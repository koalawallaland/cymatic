// Two-mode classical parametric resonance. Normalized units, not lab data.
const w1=2*Math.PI, w2=2*Math.PI*Math.SQRT2, gamma=.12, beta=.8;
export const sumHz=1+Math.SQRT2;
export const threshold=4*gamma*Math.sqrt(w1*w2);
export function simulate({pump=6,detune=0,seed=1,dt=.004}={}){
 const f=sumHz+detune, cut=140, end=160;
 if (![pump,detune,seed,dt].every(Number.isFinite)||pump<0||pump>8||Math.abs(detune)>.3||!Number.isInteger(seed)||seed<1||seed>100000||![.004,.002].includes(dt)) throw new RangeError("Outside the model's tested range");
 let rng=seed>>>0;
 const random=()=>((rng=(1664525*rng+1013904223)>>>0)/4294967296-.5);
 let s=Array.from({length:4},()=>.01*random());
 const time=[],x=[],y=[],energy=[];
 const deriv=(t,[a,v,b,u],drive)=>{const c=drive*pump*Math.cos(2*Math.PI*f*t);
 return [v,-w1*w1*a-2*(gamma+beta*a*a)*v-c*b,u,-w2*w2*b-2*(gamma+beta*b*b)*u-c*a]};
 const modeEnergy=([a,v,b,u])=>.5*(v*v+u*u+w1*w1*a*a+w2*w2*b*b);
 const hop=Math.round(.02/dt);
 for(let i=0;i<=Math.round(end/dt);i++){
  const t=i*dt;
  if(i%hop===0){time.push(t);x.push(s[0]);y.push(s[2]);energy.push(modeEnergy(s))}
  if(i===Math.round(end/dt))break;
  const drive=t<cut?1:0;
  const a=deriv(t,s,drive), b=deriv(t+dt/2,s.map((z,j)=>z+dt*a[j]/2),drive), c=deriv(t+dt/2,s.map((z,j)=>z+dt*b[j]/2),drive), d=deriv(t+dt,s.map((z,j)=>z+dt*c[j]),drive);
  s=s.map((z,j)=>z+dt*(a[j]+2*b[j]+2*c[j]+d[j])/6);
 }
 function average(arr,lo,hi){let n=0,total=0;for(let i=0;i<time.length;i++)if(time[i]>=lo&&time[i]<hi){total+=arr[i];n++}return total/n}
 function coefficient(arr,freq,lo,hi){let re=0,im=0,n=0;for(let k=0;k<time.length;k++){const t=time[k];if(t<lo||t>=hi)continue;const h=.5-.5*Math.cos(2*Math.PI*(t-lo)/(hi-lo));re+=h*arr[k]*Math.cos(2*Math.PI*freq*t);im-=h*arr[k]*Math.sin(2*Math.PI*freq*t);n+=h}
 return {amp:2*Math.hypot(re,im)/n,phase:Math.atan2(im,re)}}
 const spectrum=[];
 for(let j=0;j<=200;j++){const hz=.6+j*.006; spectrum.push({hz,x:coefficient(x,hz,100,140).amp,y:coefficient(y,hz,100,140).amp})}
 function best(key,lo,hi){return spectrum.filter(o=>o.hz>=lo&&o.hz<=hi).reduce((a,b)=>b[key]>a[key]?b:a)}
 const a=best("x",.85,1.15),b=best("y",1.25,1.6), active=a.x>0.01&&b.y>0.01;
 const phaseWindows=Array.from({length:4},(_,i)=>{const lo=100+10*i,hi=lo+10;const A=coefficient(x,1,lo,hi),B=coefficient(y,Math.SQRT2,lo,hi);return {x:A.phase,y:B.phase,sum:Math.atan2(Math.sin(A.phase+B.phase),Math.cos(A.phase+B.phase)),reliable:A.amp>.01&&B.amp>.01}});
 const early=average(energy,139,140),late=average(energy,149,150);
 return {time,x,y,energy,spectrum,driveHz:f,pump,detune,seed,active,peakX:a.hz,peakY:b.hz,amplitudeX:a.x,amplitudeY:b.y,meanEnergy:average(energy,120,140),fraction:early>1e-8?late/early:null,phaseWindows,cut};
}
