/* Original organic sonification patch: elastic droplet attack, FM glints and diffuse echoes. */
window.OracleMushroom=function(ctx,note,intensity,volume,tones,output){
 const now=ctx.currentTime, f=440*Math.pow(2,(note-69)/12), level=.18*intensity*volume;
 if(level<.00001)return;
 const bus=ctx.createGain(), dry=ctx.createGain(), wet=ctx.createGain(), rev=ctx.createConvolver();bus.gain.value=.72;dry.gain.value=.88;wet.gain.value=.25;
 if(!window.OracleMushroom.impulses)window.OracleMushroom.impulses=new WeakMap();
 let ir=window.OracleMushroom.impulses.get(ctx);
 if(!ir){const L=Math.floor(ctx.sampleRate*1.18);ir=ctx.createBuffer(2,L,ctx.sampleRate);for(let ch=0;ch<2;ch++){const a=ir.getChannelData(ch);let sm=0;for(let i=0;i<L;i++){sm=.63*sm+.37*(Math.random()*2-1);a[i]=sm*Math.pow(1-i/L,2.6)*.36}}window.OracleMushroom.impulses.set(ctx,ir)}
 rev.buffer=ir;bus.connect(dry);bus.connect(rev).connect(wet);output(dry);output(wet);
 let count=0,release=()=>{if(--count===0)setTimeout(()=>{try{bus.disconnect();dry.disconnect();wet.disconnect();rev.disconnect()}catch(e){}},1400)};
 function pop(at,base,strength,pan=0){const o=ctx.createOscillator(), fm=ctx.createOscillator(), depth=ctx.createGain(), amp=ctx.createGain(), shape=ctx.createBiquadFilter(), p=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain(), dur=.20+Math.random()*.09;
 o.type='sine';o.frequency.setValueAtTime(base*1.39,at);o.frequency.exponentialRampToValueAtTime(base*.99,at+.032);o.frequency.exponentialRampToValueAtTime(base*.97,at+dur);
 fm.type='sine';fm.frequency.setValueAtTime(base*2.72,at);depth.gain.setValueAtTime(base*.95,at);depth.gain.exponentialRampToValueAtTime(Math.max(1,base*.035),at+.045);fm.connect(depth).connect(o.frequency);
 shape.type='lowpass';shape.frequency.setValueAtTime(Math.min(5200,base*8),at);shape.frequency.exponentialRampToValueAtTime(Math.max(500,base*2.2),at+.11);shape.Q.value=.6;
 amp.gain.setValueAtTime(.0001,at);amp.gain.exponentialRampToValueAtTime(Math.max(.0002,level*strength),at+.0035);amp.gain.exponentialRampToValueAtTime(Math.max(.00013,level*strength*.22),at+.045);amp.gain.exponentialRampToValueAtTime(.0001,at+dur);
 if(p.pan)p.pan.value=pan;o.connect(shape).connect(amp).connect(p).connect(bus);count+=2;for(const v of [o,fm]){tones.add(v);v.start(at);v.stop(at+dur+.015)}o.onended=()=>{tones.delete(o);o.disconnect();shape.disconnect();amp.disconnect();p.disconnect();release()};fm.onended=()=>{tones.delete(fm);fm.disconnect();depth.disconnect();release()};
 }
 // Tiny asynchronous droplets, not repeated uniform bleeps.
 pop(now,f,1,-.16);pop(now+.027+Math.random()*.021,f*(1.48+Math.random()*.045),.34,.27);
 if(Math.random()<.68)pop(now+.086+Math.random()*.055,f*(2.01+Math.random()*.12),.18,-.32);
 // A quiet, inharmonic opal shimmer glows behind the percussive sound.
 [2.01,3.02,4.13].forEach((r,i)=>{let o=ctx.createOscillator(),g=ctx.createGain(),a=now+.018+i*.009,d=.38+i*.12;o.type='sine';o.frequency.value=f*r;g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(Math.max(.0002,level*(.075/(i+1))),a+.024);g.gain.exponentialRampToValueAtTime(.0001,a+d);o.connect(g).connect(bus);count++;tones.add(o);o.start(a);o.stop(a+d+.01);o.onended=()=>{tones.delete(o);o.disconnect();g.disconnect();release()}});
};
