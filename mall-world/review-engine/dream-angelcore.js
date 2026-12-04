const track = new URL('./audio/halo-in-the-static.mp3', import.meta.url);

export function createAngelcore({claim, wasClaimed, quietMusic, audio = new Audio()}){
  audio.preload='none';
  audio.volume=.55;
  let view=null, pending=false, attempt=0, error='', heardThrough=false;
  function refresh(){
    if(!view)return;
    view.button.textContent=pending?'Tuning…':!audio.paused?'Pause':audio.currentTime>0&&!audio.ended?'Resume':'Play';
    view.button.disabled=pending;
    view.progress.max=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:1;
    view.progress.value=audio.currentTime;
    view.status.textContent=error || (wasClaimed()?'First listen: sanity −8 · resonance +16.':heardThrough?'Finished.':'First full listen: sanity −8 · resonance +16.');
  }
  audio.addEventListener('timeupdate',refresh);
  audio.addEventListener('loadedmetadata',refresh);
  audio.addEventListener('ended',()=>{
    if(!view)return;
    heardThrough=true;
    claim();
    refresh();
  });
  async function toggle(){
    if(!audio.paused){audio.pause();refresh();return;}
    if(pending)return;
    const run=++attempt;
    pending=true; error='';
    quietMusic();
    if(!audio.getAttribute('src'))audio.src=track.href;
    refresh();
    try { await audio.play(); }
    catch { if(run===attempt)error='Couldn’t start that track. Tap Play to try again.'; }
    finally { if(run===attempt){pending=false;refresh();} }
  }
  return {
    stop(){
      ++attempt; pending=false; audio.pause(); refresh(); view=null;
    },
    render(content){
      const card=document.createElement('article');
      card.innerHTML='<small>OPTIONAL LISTENING SESSION · M-VAVE</small><h3>Halo in the Static</h3><p>Glass bells, a soft choir, and a bass note underneath.</p><progress aria-label="Track progress"></progress><button type="button">Play</button><p role="status"></p>';
      content.append(card);
      view={button:card.querySelector('button'),progress:card.querySelector('progress'),status:card.querySelector('[role=status]')};
      view.button.onclick=toggle;
      refresh();
    },
  };
}
