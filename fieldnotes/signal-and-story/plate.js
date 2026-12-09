(() => {
  const panel=document.querySelector('#plate'), player=panel.querySelector('audio'), canvas=panel.querySelector('canvas'), g=canvas.getContext('2d');
  const msg=panel.querySelector('[role=status]'), meter=panel.querySelector('output');
  const bands=[[45,250],[250,1400],[1400,6200]], modes=[[1,2],[2,3],[3,5]], colors=['#8ff0c9','#e5b3fe','#ffe0a6'];
  const grids=modes.map(([m,n])=>Array.from({length:64*64},(_,i)=>{
    const x=(i%64+.5)*Math.PI/64,y=(Math.floor(i/64)+.5)*Math.PI/64;
    return Math.abs(Math.cos(m*x)*Math.cos(n*y)-Math.cos(n*x)*Math.cos(m*y));
  }));
  let ctx,an,spec,url,frame=0,smooth=[0,0,0];
  function wire(){
    if(!ctx){
      const AudioCtx=window.AudioContext||window.webkitAudioContext;
      if(!AudioCtx)throw Error('Audio analysis is not available in this browser.');
      ctx=new AudioCtx();
      an=ctx.createAnalyser();an.fftSize=2048;an.smoothingTimeConstant=.73;
      spec=new Uint8Array(an.frequencyBinCount);
      ctx.createMediaElementSource(player).connect(an);an.connect(ctx.destination);
    }
    return ctx.resume();
  }
  async function load(blob,name){
    cancelAnimationFrame(frame); player.pause();
    if(url)URL.revokeObjectURL(url);
    url=URL.createObjectURL(blob);player.src=url;
    smooth=[0,0,0];
    try { await wire(); await player.play(); msg.textContent=name+' · analyzed on this device'; }
    catch(e){msg.textContent=e.name==='NotSupportedError'?'This audio format did not open. Try MP3 or WAV.':name+' · tap Play if audio did not start.';}
  }
  function draw(){
    const w=canvas.width,h=canvas.height,step=w/64;g.fillStyle='#0e1320';g.fillRect(0,0,w,h);
    for(let b=0;b<3;b++){
      const v=smooth[b];g.fillStyle=colors[b];
      g.globalAlpha=.14+.62*v;
      for(let i=0;i<4096;i++){
        const d=grids[b][i];if(d>.038+v*.10)continue;
        const x=(i%64)*step+step/2,y=Math.floor(i/64)*step+step/2;
        const size=1+v*2.8;g.fillRect(x-size/2,y-size/2,size,size);
      }
    }
    g.globalAlpha=1;
  }
  let last=0;
  function tick(ts){
    if(!player.paused&&an){
      an.getByteFrequencyData(spec);
      const hz=ctx.sampleRate/an.fftSize;
      bands.forEach(([l,h],b)=>{
        const lo=Math.ceil(l/hz),hi=Math.min(spec.length,Math.floor(h/hz)+1);
        let sum=0;for(let i=lo;i<hi;i++)sum+=Math.pow(spec[i]/255,2);
        const v=Math.min(1,Math.sqrt(sum/Math.max(1,hi-lo))*2.6);
        smooth[b]=smooth[b]*.82+v*.18;
      });
      draw();
      if(ts-last>180){meter.value=['Low','Mid','High'].map((l,i)=>l+' '+Math.round(smooth[i]*100)+'%').join(' · ');last=ts;}
    }
    if(!player.paused)frame=requestAnimationFrame(tick);
  }
  function demo(){
    const rate=22050, len=rate*9, buf=new ArrayBuffer(44+len*2), d=new DataView(buf);
    function txt(offset,s){[...s].forEach((c,i)=>d.setUint8(offset+i,c.charCodeAt(0)));}
    txt(0,'RIFF');d.setUint32(4,36+len*2,true);txt(8,'WAVEfmt ');
    d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);
    d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);
    txt(36,'data');d.setUint32(40,len*2,true);
    for(let i=0;i<len;i++){
      const t=i/rate,k=Math.min(2,Math.floor(t/3)),p=t%3;
      const env=Math.min(1,p*6,(3-p)*6)*(.63+.37*Math.sin(t*7)**2);
      const f=[110,535,2440][k], amp=[.16,.11,.07][k];
      d.setInt16(44+i*2,Math.round(32767*amp*env*(Math.sin(2*Math.PI*f*t)+.16*Math.sin(2*Math.PI*f*1.48*t))),true);
    }
    return new Blob([buf],{type:'audio/wav'});
  }
  panel.querySelector('input').addEventListener('change',e=>{const f=e.target.files[0];if(f)load(f,f.name);});
  panel.querySelector('button').addEventListener('click',()=>load(demo(),'Original low / mid / high calibration'));
  player.addEventListener('play',()=>{try{wire().catch(()=>{});}catch{}cancelAnimationFrame(frame); frame=requestAnimationFrame(tick);});
  player.addEventListener('pause',()=>cancelAnimationFrame(frame));
  player.addEventListener('error',()=>{if(player.getAttribute('src'))msg.textContent='This audio format did not open. Try MP3 or WAV.';});
  draw();
})();