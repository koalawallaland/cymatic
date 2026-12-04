export const PHRASE = [57,60,64,67,64,60,57,57];
const NOTES = {57:'A3',60:'C4',64:'E4',67:'G4'};
const SOURCE = 'https://www.instagram.com/meowy.pie/reel/DghISqJgAQJ/';
const ABLETON = 'https://www.ableton.com/en/live-manual/12/live-instrument-reference/';
export const STEPS = [
  {title:'Stack the saw',knob:'Unison voices',min:1,max:4,step:1,value:4,unit:'',
    task:'Play A3 once with one voice, then with four. Listen for the rough shimmer.',
    daw:'In Vital, use an initialized patch, select a saw for Oscillator 1, and set Unison to 4. Keep the detune low so it sounds like one note.'},
  {title:'Soften the front',knob:'Attack',min:0,max:120,step:5,value:25,unit:' ms',
    task:'Turn Attack up, then tap the same note. You’re changing how quickly it gets loud, not when you press the key.',
    daw:'On the amp envelope, try 25 ms Attack and 220 ms Release. In the synth, choose a low-pass filter and lower the cutoff until the initial buzz softens.'},
  {title:'Widen it and add an echo',knob:'Chorus + delay mix',min:0,max:40,step:1,value:22,unit:'%',
    task:'Listen after you let go. Chorus widens the note; delay repeats it.',
    daw:'Add Chorus and Delay. Start around 15–25% wet. Try a dotted-eighth delay (3/16 of a bar) with about 20% feedback. If the repeats fight the notes, turn down mix before changing the rhythm.'},
  {title:'Make room for the bass',knob:'Low cut',min:20,max:240,step:5,value:100,unit:' Hz',
    task:'Move the low cut up and back down. The lead should lose weight without losing its tune.',
    daw:'Put a high-pass EQ around 100 Hz on the lead, not the entire mix. Ayonium then uses OTT at 100%; compare at matched volume and start lower if it’s sharp. This lesson uses light single-band compression, not an OTT emulation.'},
  {title:'Put the sound in a room',knob:'Reverb mix',min:0,max:50,step:1,value:28,unit:'%',
    task:'Play a short note and let it ring. Reverb makes a wash; delay gives separate repeats.',
    daw:'Use a high-diffusion reverb with about 1.2 seconds decay and roughly 25–33% wet to start. Keep the dry note audible.'},
  {title:'Make the filter move',knob:'Cutoff movement',min:0,max:100,step:1,value:65,unit:'%',
    task:'Play the phrase and hear it get brighter and darker. The notes don’t change, just the amount of high end.',
    daw:'Add a final low-pass after the effects; start around 2.5 kHz. Draw cutoff automation across the phrase, e.g. 1.2 kHz → 2.5 kHz → 1.2 kHz. In Ableton, use the cutoff’s automation lane or map a controller knob to it.'},
];
const hz=n=>440*2**((n-69)/12);
export function nextNote(index,note){
  return index<PHRASE.length&&PHRASE[index]===note?index+1:index;
}
function roomImpulse(ctx){
  const samples=Math.floor(ctx.sampleRate*1.2);
  const impulse=ctx.createBuffer(2,samples,ctx.sampleRate);
  let seed=131;
  for(let ch=0;ch<2;ch++){
    const d=impulse.getChannelData(ch);let prev=0;
    for(let i=0;i<samples;i++){seed=(1664525*seed+1013904223)>>>0;prev=prev*.63+(seed/2147483648-1)*.37;d[i]=prev*(1-i/samples)**3.1;}
  }
  return impulse;
}
function voice(ctx, output, cfg, stage, note, at, held, impact, impulse){
  const env=ctx.createGain(), oscMix=ctx.createGain();
  const count=stage<0?1:cfg[0], attack=stage<1?.007:Math.max(.004,cfg[1]/1000), release=stage<1?.10:.22;
  const stopAt=at+held+release+.04;
  const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=stage<1?9300:3200;filter.Q.value=.45;
  oscMix.connect(filter);filter.connect(env);
  env.gain.setValueAtTime(.0001,at);
  env.gain.linearRampToValueAtTime(.078*impact,at+attack);
  env.gain.linearRampToValueAtTime(.065*impact,at+attack+.075);
  env.gain.setValueAtTime(.065*impact,at+held);
  env.gain.exponentialRampToValueAtTime(.0001,stopAt-.02);
  let sum=env;
  if(stage>=3){
    const hp=ctx.createBiquadFilter(), comp=ctx.createDynamicsCompressor();
    hp.type='highpass';hp.frequency.value=cfg[3];comp.threshold.value=-25;comp.ratio.value=3;
    sum.connect(hp);hp.connect(comp);sum=comp;
  }
  const bus=ctx.createGain();sum.connect(bus);
  const nodes=[oscMix,filter,env,bus];if(sum!==env)nodes.push(sum);
  if(stage>=2&&cfg[2]>0){
    const mix=ctx.createGain();mix.gain.value=cfg[2]/100;
    const chorus=ctx.createDelay(.05), lfo=ctx.createOscillator(), depth=ctx.createGain();
    chorus.delayTime.value=.017;depth.gain.value=.003;lfo.frequency.value=.62;
    lfo.connect(depth);depth.connect(chorus.delayTime);sum.connect(chorus);
    const echo=ctx.createDelay(1), feedback=ctx.createGain();echo.delayTime.value=(60/88)*.75;feedback.gain.value=.19;
    chorus.connect(echo);echo.connect(feedback);feedback.connect(echo);
    chorus.connect(mix);echo.connect(mix);mix.connect(bus);lfo.start(at);lfo.stop(stopAt+1.4);
    nodes.push(chorus,depth,lfo,echo,feedback,mix);
  }
  if(stage>=4&&cfg[4]>0){
    const reverb=ctx.createConvolver(), wet=ctx.createGain();reverb.buffer=impulse;wet.gain.value=cfg[4]/100;
    sum.connect(reverb);reverb.connect(wet);wet.connect(bus);nodes.push(reverb,wet);
  }
  if(stage>=5){
    const final=ctx.createBiquadFilter();final.type='lowpass';final.Q.value=.3;
    const open=2400+(impact-.5)*2100*cfg[5]/100, from=open-1050*cfg[5]/100;
    final.frequency.setValueAtTime(from,at);final.frequency.linearRampToValueAtTime(open,at+held*.65);
    final.frequency.linearRampToValueAtTime(from,stopAt+.16);
    bus.connect(final);final.connect(output);nodes.push(final);
  }else bus.connect(output);
  for(let i=0;i<count;i++){
    const osc=ctx.createOscillator();osc.type='sawtooth';osc.frequency.value=hz(note);
    osc.detune.value=(i-(count-1)/2)*7;oscMix.gain.value=1/count;
    osc.connect(oscMix);osc.start(at);osc.stop(stopAt);nodes.push(osc);
  }
  return ()=>{for(const node of nodes)node.disconnect();};
}

export function createWitchSynth({quietMusic=()=>{}}={}){
  let ctx=null, bus=null, impulse=null, timer=0, hold=null, midi=null, midiRequested=false, status='';
  let view=null, step=0, index=0, free=false, run=0;
  const cfg=STEPS.map(s=>s.value), pending=new Map();
  const midiChange=e=>{
    const [command,note,velocity]=e.data;
    if(view&&(command&0xF0)===0x90&&velocity>0&&Object.hasOwn(NOTES,note))playKey(note,velocity/127);
  };
  function connectInputs(active){
    for(const input of midi?.inputs?.values()??[]){
      input.removeEventListener('midimessage',midiChange);
      if(active)input.addEventListener('midimessage',midiChange);
    }
  }
  function silence(){
    ++run; if(timer){clearTimeout(timer);timer=0;}
    if(bus){bus.disconnect();bus=null;}
    for(const [id,clears] of pending){clearTimeout(id);clears.forEach(fn=>fn());}pending.clear();
    if(view)view.hear.textContent='Hear this step';
  }
  async function output(turn){
    const Ctx=window.AudioContext||window.webkitAudioContext;
    if(!Ctx)throw Error('This browser cannot play the synth.');
    if(!ctx){ctx=new Ctx();impulse=roomImpulse(ctx);}
    await ctx.resume();
    if(!view||turn!==run||document.hidden)return null;
    if(!bus){
      bus=ctx.createGain();bus.gain.value=.65;bus.connect(ctx.destination);
    }
    return bus;
  }
  function schedule(dest,stage,notes,interval,velocity=1){
    const start=ctx.currentTime+.035;
    const clears=notes.map((note,i)=>voice(ctx,dest,cfg,stage,note,start+interval*i,.24,(.70+(i%4)*.09)*velocity,impulse));
    const total=interval*(notes.length-1)+2.1;
    const key=setTimeout(()=>{clears.forEach(fn=>fn());pending.delete(key);},total*1000);
    pending.set(key,clears);return total;
  }
  function msg(text){status=text;if(view)view.feedback.textContent=text;}
  async function preview(before=false){
    silence();const turn=run;quietMusic();
    try{
      const dest=await output(turn);if(!dest)return;
      const stage=before?step-1:step;
      const length=schedule(dest,stage,PHRASE,60/88/2);
      view.hear.textContent='Stop preview';
      timer=setTimeout(()=>{timer=0;if(view)view.hear.textContent='Hear this step';},length*1000);
    }catch{msg('Audio did not start. Try the sound button again.');}
  }
  function updateCue(){
    if(!view)return;
    view.cue.textContent=step<STEPS.length-1?'Try A3 before and after changing the knob.':free?'Free play: A3 · C4 · E4 · G4. Try the phrase without the prompts.':index>=PHRASE.length?'You played the phrase. Try it once without hints, or use the settings below in your synth.':'Play '+NOTES[PHRASE[index]]+' · note '+(index+1)+' of '+PHRASE.length;
    for(const b of view.keys.querySelectorAll('button'))b.dataset.next=String(step===STEPS.length-1&&!free&&Number(b.value)===PHRASE[index]);
  }
  async function playKey(note,velocity=1){
    if(!view)return;
    if(timer)silence();
    const turn=run;
    quietMusic();
    try{const dest=await output(turn);if(!dest)return;schedule(dest,step,[note],0,velocity);}
    catch{msg('Audio did not start. Tap a key again.');return;}
    if(step===STEPS.length-1&&!free&&index<PHRASE.length){
      const next=nextNote(index,note);
      if(next===index)msg('You played '+NOTES[note]+'. Try '+NOTES[PHRASE[index]]+' next.');
      else {index=next;msg(index===PHRASE.length?'Phrase complete. No timing score.':'');updateCue();}
    }
  }
  async function useMIDI(){
    if(!navigator.requestMIDIAccess){msg('MIDI isn’t available in this browser. Use the on-screen keys, or open your music app and use the recipe.');return;}
    if(midiRequested)return;
    midiRequested=true;
    try{
      midi=await navigator.requestMIDIAccess({sysex:false});
      midi.onstatechange=()=>connectInputs(!!view);connectInputs(!!view);
      msg(midi.inputs.size?'MIDI ready. Try A3, C4, E4 or G4.':'No MIDI input found. Connect your controller, or use the keys on screen.');
    }catch{msg('MIDI permission wasn’t available. The on-screen keys still work.');}
    finally{midiRequested=false;}
  }
  function content(container){
    const doc=container.ownerDocument;
    if(!doc.getElementById('witch-css')){
      const style=doc.createElement('style');style.id='witch-css';style.textContent=
        '#witch-lesson{background:#251f30;color:#f3e5fa}#witch-lesson .witch-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:9px 0}#witch-lesson input[type=range]{width:min(220px,100%);accent-color:#dec1fa}#witch-lesson button{min-height:44px}#witch-lesson [data-next=true]{outline:2px solid #dec1fa;outline-offset:1px}#witch-lesson a{color:#efcaff}#witch-lesson li{margin:.4em 0}';doc.head.append(style);
    }
    const a=doc.createElement('article');a.id='witch-lesson';a.tabIndex=0;
    a.innerHTML='<small>OPTIONAL / SIDE QUEST SONGS</small><h3>Afterimage · Witch House Synth</h3><p>Build the sound, then play a short original phrase. No timer, and you can leave at any point.</p><h4 data-step></h4><p data-task></p><label> <span data-knob></span> <input type="range"> <output></output></label><div class="witch-row"><button type="button" data-before>Hear before</button><button type="button" data-hear>Hear this step</button></div><p data-cue aria-live="polite"></p><div class="witch-row" data-keys aria-label="Synth keys"></div><p data-feedback role="status"></p><div class="witch-row"><button type="button" data-back>Back</button><button type="button" data-nextstep>Next step</button><button type="button" data-midi>Connect MIDI (optional)</button></div><details><summary>Make the same patch in your synth</summary><ol></ol><p>Practice phrase (88 BPM, even eighth notes): A3, C4, E4, G4, E4, C4, A3, A3. C4 is MIDI 60 if your software uses different octave labels.</p><p>The M-VAVE sends notes to your instrument or music app. The patch lives in Vital, Ableton, or another synth, not in the MIDI file or controller.</p><a data-source target="_blank" rel="noopener noreferrer">Ayonium’s reference reel</a> · <a data-ableton target="_blank" rel="noopener noreferrer">Ableton synth manual</a></details>';
    container.append(a);
    const q=s=>a.querySelector(s);
    q('[data-source]').href=SOURCE;q('[data-ableton]').href=ABLETON;
    STEPS.forEach(s=>{const li=doc.createElement('li');li.textContent=s.title+'. '+s.daw;q('ol').append(li);});
    const range=q('input'), value=q('output');
    view={hear:q('[data-hear]'),cue:q('[data-cue]'),keys:q('[data-keys]'),feedback:q('[data-feedback]')};
    const paint=()=>{
      const s=STEPS[step];q('[data-step]').textContent=(step+1)+'. '+s.title;q('[data-task]').textContent=s.task;
      q('[data-knob]').textContent=s.knob;range.min=s.min;range.max=s.max;range.step=s.step;range.value=cfg[step];
      value.textContent=cfg[step]+s.unit;
      q('[data-back]').disabled=step===0;
      q('[data-nextstep]').textContent=step===STEPS.length-1?(free?'Show hints':'Hide hints'):'Next step';
      updateCue();
    };
    range.oninput=()=>{cfg[step]=Number(range.value);value.textContent=range.value+STEPS[step].unit;};
    q('[data-before]').onclick=()=>preview(true);
    view.hear.onclick=()=>timer?silence():preview();
    for(const [midi,note] of Object.entries(NOTES)){
      const b=doc.createElement('button');b.type='button';b.textContent=note;b.value=midi;b.onclick=()=>playKey(Number(midi));view.keys.append(b);
    }
    q('[data-back]').onclick=()=>{if(step>0){silence();step--;paint();}};
    q('[data-nextstep]').onclick=()=>{silence();if(step<STEPS.length-1)step++;else {free=!free;if(!free)index=0;}paint();};
    q('[data-midi]').onclick=useMIDI;
    hold=e=>{
      if(!view||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.matches?.('input,textarea,select,[contenteditable]'))return;
      const m={a:57,s:60,d:64,f:67}[e.key.toLowerCase()];
      if(m){e.preventDefault();e.stopPropagation();playKey(m);}
    };
    a.addEventListener('keydown',hold);
    const help=doc.createElement('p');help.textContent='Tap the labeled keys, or focus this panel and use A S D F.';view.keys.after(help);
    msg(status);connectInputs(true);paint();
  }
  return {
    render:content,
    stop(){silence();connectInputs(false);view=null;hold=null;},
  };
}
