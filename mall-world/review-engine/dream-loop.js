import { keyLabel } from './key-label.js?v=1';
import * as T from 'three';
import { material, mesh } from '@mall/dream-models';
import { destinations } from '@mall/dream-map';
import { isOpen, PAGE, ROAD } from '../flight222-gate.js?v=look8';

const memories = {
  zeptoverse:['A room between worlds','Nothing follows you into the refuge.'],
  atrium:['Offline','The stream ended an hour ago. The chair is still warm.'],
  premium:['Complimentary sanitation','The fixtures worked in every wing. By the end, I was the only thing with a privacy setting.'],
  hotel:['Do not disturb','Someone put the cup down on the other side of the door. It was already cold.'],
  airport:['Final call','There’s a plane outside and no one at the gate. The board calls you by your screen name.'],
  aircraft:['Window seat','The captain says we will be landing at the same time we took off.'],
  pools:['Deep end','A second set of ripples reaches the stairs before yours does.'],
  standard:['Last set','The pool lights are on. Someone queued your song and went home.'],
  ahwahnee:['By the fire','You can hear the big room breathing between logs.'],
  victorian:['Postcard','The room on the postcard is yours. Your suitcase is still under its bed.'],
  cabanas:['Towels','Two towels have been folded. One of them is wet.'],
  views:['Wake-up call','The sun has been touching the horizon for forty minutes.'],
  village:['Porch light','The empty cottage turns on its porch light as you pass.'],
  delgrounds:['Beach access','The wind lifts a banquet napkin and carries it all the way to the water.'],
  shore:['Low tide','For a minute the sea sounds exactly like the room fan at your desk.'],
  jiufen:['One more stair','In the teahouse window you can see the pink of a sky that has already set.'],
  shrine:['Return path','The ribbon moves toward the wind. Tie both ends before you leave.'],
};
const chords=[[57,60,64,67,71],[55,59,62,66,69],[53,57,60,64,67],[52,55,59,62,66]];
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function mountDreamLoop({scene,renderer,world,travel,room,pause,enter}) {
  const hud=document.createElement('section');
  hud.id='dream-hud';
  hud.innerHTML=`
    <div><label for="insanity">Insanity</label> <output>0%</output></div>
    <meter id="insanity" min="0" max="100" value="0"></meter>
    <button id="dream-open">${keyLabel('Field notes · J')}</button>`;
  document.body.append(hud);
  const panel=document.createElement('dialog');
  panel.id='dream-panel';
  panel.setAttribute('aria-labelledby','dream-title');
  panel.innerHTML=`
    <header><h2 id="dream-title">Field notes</h2><button id="dream-return">Resume</button></header>
    <p id="memory"></p>
    <div class="dream-buttons"><button id="dream-brew">Brew coffee</button><button id="dream-sip">Sip</button>
    <button id="dream-audio" aria-pressed="false">Enable hotel radio</button></div>
    <fieldset><legend>Close your energetic circuit</legend>
      <label>Vibration <input id="dream-tune" type="range" min="170" max="270" value="190"> <output>190 Hz</output></label>
      <p id="dream-match">Match the incoming signal at 220 Hz.</p>
      <p><em>I am more than my physical body.</em></p><p id="gateway-cue" aria-live="polite">Gateway · Energy in</p><button id="gateway-step" type="button">Energy in</button> <button id="dream-seal" disabled>Close circuit</button><p><a href="gateway-notebook.html" target="_blank" rel="noopener">Open Gateway notebook</a></p><small>Imagined movement only; no breath holding required.</small>
    </fieldset>
    <div id="dream-local" class="dream-buttons"></div>
    <p id="dream-status" role="status"></p>
    <details><summary>Dream diary</summary><ol id="dream-diary"></ol></details>`;
  document.body.append(panel);
  const find=s=>panel.querySelector(s);
  const note=find('#memory'), status=find('#dream-status'), tune=find('#dream-tune');
  const seal=find('#dream-seal'), brew=find('#dream-brew'), sip=find('#dream-sip');
  const visits=new Set();
  const chores=new Set();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let gatewayStep=0;
  const gatewayLabels=['Energy in','Swirl energy around in head','Energy out'];
  find('#gateway-step').onclick=()=>{if(gatewayStep<3)gatewayStep++;sync();};
  let insanity=0, sips=0, brewAt=0, closedUntil=0, elapsed=0, seenRoom='', enabled=false;
  const del=['victorian','cabanas','views','village','shore','delgrounds'];
  let audio, volume, filter, nextChord=0, phrase=0, soundtrack;
  const horizon=new T.Color(), psychedelic=new T.Color('#b675d7');
  const dreamTint=new T.Color('#e8a9d4'), horrorTint=new T.Color('#422330');
  const premiumTint=new T.Color('#ece0fa');

  // The Irin (the Wakeful): the shadow and the wheel of eyes. Ancient and on the player's side, though nothing here says so
  // yet (KT, 5 Dec 2026). They are not the W4TCHERS, the surveillance drones and cameras, who are the enemy.
  const shadow=new T.Group(), wheel=new T.Group();
  scene.add(shadow,wheel);
  const soot=material('#1b1827',{emissive:'#080610'});
  const rim=material('#634d76',{metalness:.3});
  const pale=material('#f2bcd4',{emissive:'#784667',emissiveIntensity:.4});
  const orb=new T.SphereGeometry(1,18,12);
  mesh(shadow,orb,soot,0,1.72,0,[.20,.29,.18]);
  mesh(shadow,orb,soot,0,1.01,0,[.35,.68,.19]);
  for(const side of [-1,1])mesh(shadow,orb,soot,side*.33,.96,0,[.10,.53,.105]).rotation.z=side*.19;
  mesh(wheel,new T.TorusGeometry(.70,.13,12,36),rim,0,0,0);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const face=new T.Group();
    face.position.set(Math.sin(a)*.60,Math.cos(a)*.60,.04);
    face.rotation.z=-a;
    wheel.add(face);
    mesh(face,orb,pale,0,0,0,[.16,.21,.10]);
    mesh(face,orb,soot,0,-.073,.088,[.035,.061,.02]);
    for(const side of [-1,1])mesh(face,orb,soot,side*.053,.046,.088,[.027,.041,.021]);
  }
  shadow.visible=wheel.visible=false;
  const behind=new T.Vector3(), beside=new T.Vector3();

  const radioVoices = new Set();
  let radioActive = false;
  function setMusicActive(on) { if (radioActive === on) return; radioActive = on; clearInterval(soundtrack); if (!audio) return; if (!on) { volume.gain.cancelScheduledValues(audio.currentTime); volume.gain.setValueAtTime(0,audio.currentTime); for (const v of radioVoices) { v.gain.disconnect(); try { v.voice.stop(); } catch {} } radioVoices.clear(); } else if (enabled) { nextChord = audio.currentTime + .08; soundtrack=setInterval(schedule,45); } }
  function tone(frequency, when, duration, level, wave='sine') {
    const voice=audio.createOscillator(), gain=audio.createGain();
    voice.type=wave;
    voice.frequency.value=frequency;
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.exponentialRampToValueAtTime(level,when+.07);
    gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    voice.connect(gain).connect(filter);
    voice.start(when);
    voice.stop(when+duration);
    const v = {voice,gain}; radioVoices.add(v); voice.onended=()=>{radioVoices.delete(v);voice.disconnect();gain.disconnect();};
  }
  function schedule() {
    if(!radioActive||!enabled||audio.state!=='running')return;
    const mode=room();
    const isHotel=['hotel','standard','ahwahnee','victorian','cabanas','views','village','shore'].includes(mode);
    const dread=document.querySelector('#nightmare').checked;
    filter.frequency.setTargetAtTime(mode==='pools'?480:1900-insanity*7,audio.currentTime,.3);
    const target=document.hidden ? 0 : isHotel ? .32 : mode==='pools' ? .12 : .18;
    volume.gain.setTargetAtTime(target,audio.currentTime,.25);
    if(nextChord<audio.currentTime)nextChord=audio.currentTime+.03;
    if(nextChord>audio.currentTime+.11)return;
    const chord=chords[phrase%chords.length];
    chord.forEach((midi,i)=>{
      const note=midi-(i===0?12:0);
      const hz=440*2**((note-69)/12);
      tone(hz*(1+Math.sin(phrase+i)*insanity*.00023),nextChord+i*.09,2.3,.10);
    });
    if(dread&&insanity>=40)tone(68+(phrase%3)*2,nextChord+.36,1.2,.12,'triangle');
    phrase++;
    nextChord+=2.7;
  }
  find('#dream-audio').onclick=async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    try{
      if(!audio){
        const Audio=window.AudioContext||window.webkitAudioContext;
        audio=new Audio();
        filter=audio.createBiquadFilter();
        filter.type='lowpass';
        volume=audio.createGain();
        volume.gain.value=0;
        filter.connect(volume).connect(audio.destination);
      }
      if(enabled){
        setMusicActive(false);
        await audio.suspend();
      }else{
        await audio.resume();

      }
      enabled=!enabled;
      button.textContent=enabled?'Mute hotel radio':'Enable hotel radio';
      button.setAttribute('aria-pressed',String(enabled));
    }catch{status.textContent='Hotel radio is unavailable in this browser.';}
    finally{button.disabled=false;}
  };
  function sync(){
    const here=room(), ready=here==='atrium'||here==='hotel'||here==='ahwahnee';
    brew.hidden=!ready;
    brew.disabled=sips>0||elapsed<brewAt;
    sip.disabled=sips===0;
    sip.textContent=sips?'Sip · '+sips+' left':'Sip';
    const match=Math.abs(Number(tune.value)-220)<=3;
    seal.disabled=!match||elapsed<closedUntil||gatewayStep!==3;
    find('#gateway-step').disabled=gatewayStep===3||elapsed<closedUntil;
    find('#gateway-step').textContent=gatewayLabels[gatewayStep]||'Sequence complete';
    find('#gateway-cue').textContent='Gateway · '+gatewayStep+'/3 · '+(gatewayLabels[gatewayStep]||'Ready to close circuit');
    find('#dream-match').textContent=elapsed<closedUntil?'Circuit closed · '+Math.ceil(closedUntil-elapsed)+' seconds of active exploration':match?(gatewayStep===3?'Signal aligned. Close the circuit.':'Signal aligned. Complete the Gateway sequence.'):'Match the incoming signal at 220 Hz.';
    tune.nextElementSibling.value=tune.value+' Hz';
  }
  tune.oninput=()=>{
    sync();
    if(enabled&&audio.state==='running')tone(Number(tune.value),audio.currentTime+.01,.16,.1);
  };
  brew.onclick=()=>{
    sips=3;
    brewAt=elapsed+35;
    status.textContent='Coffee ready. Three sips.';
    sync();
  };
  sip.onclick=()=>{
    if(!sips)return;
    sips--;
    insanity=Math.max(0,insanity-13);
    status.textContent='The room holds still for a moment.';
    sync();
  };
  seal.onclick=()=>{
    if(gatewayStep!==3||Math.abs(Number(tune.value)-220)>3||elapsed<closedUntil)return;
    gatewayStep=0;
    closedUntil=elapsed+48;
    insanity=Math.max(0,insanity-40);
    status.textContent='The shadows lose your trail.';
    sync();
  };
  function record(here){
    if(visits.has(here)||!memories[here])return;
    visits.add(here);
    const item=document.createElement('li');
    item.textContent=memories[here].join(' · ');
    find('#dream-diary').append(item);
  }
  function route(title,where){
    const button=document.createElement('button');
    button.textContent=title;
    button.onclick=()=>{
      travel(where);
      showRoom();
    };
    find('#dream-local').append(button);
  }
  function showRoom(){
    const here=room();
    const entry=memories[here];
    note.textContent=entry?entry[1]:'Someone left the observation deck lights on.';
    const local=find('#dream-local');
    local.replaceChildren();
    status.textContent='';
    if(here==='atrium'){
      for(const [key,label] of [['chat','Reply to chat'],['laundry','Fold laundry'],['bill','Pay the electric bill']]){
        const button=document.createElement('button');
        button.textContent=label;
        button.disabled=chores.has(key);
        button.onclick=()=>{
          chores.add(key);
          insanity=Math.max(0,insanity-9);
          button.disabled=true;
          status.textContent=key==='chat'?'koala: you can go offline now.':'One less thing waiting at the desk.';
        };
        local.append(button);
      }
      const chair=scene.getObjectByName('studio-chair');
      const chairButton=document.createElement('button');
      chairButton.textContent=chair.userData.open?'Close chair wings':'Open chair wings';
      chairButton.onclick=()=>{
        chair.userData.open=!chair.userData.open;
        travel('studio');
        showRoom();
      };
      local.append(chairButton);
      route('View the desk & characters','studio');
      const rhythm=document.createElement('a'); rhythm.href='konpira.html'; rhythm.textContent='Play Konpira with KT'; local.append(rhythm);
      route('Down to the poolrooms','pools');
      route('Go to the airport','airport');
    }
    if(here==='airport'){   // Flight 222 waits for the scout's flight from the top of the Coast Road (KT, 27 Dec 2026)
      const gate=document.createElement('a');
      gate.href=isOpen()?PAGE:ROAD;gate.style.cssText='display:inline-flex;align-items:center;min-height:48px;padding:0 4px';
      gate.textContent=isOpen()?'Board Flight 222':'Drive the Coast Road';
      if(!isOpen())status.textContent='Flight 222 isn’t boarding yet. The way opens from the top of the mountain, at the end of the Coast Road.'; // [ph]
      local.append(gate);
      route('Sit in the plane at the gate','aircraft');
    }
    if(here==='aircraft'){
      route('Land at the terminal','airport');
      route('Land at Coronado','victorian');
      route('Land near Jiufen','jiufen');
    }
    if(here==='jiufen')route('Follow the pink lanterns','shrine');
    if(here==='shrine')route('Back to Jiufen','jiufen');
    if(here==='standard'||here==='hotel')route('Take the stairs to the pools','pools');
    if(here==='pools'){route('Back up to the atrium','atrium');route('Return to the hotel','hotel');}
    if(del.includes(here)){
      for(const key of del)if(key!==here)route(destinations[key][0],key);
    }
    record(here);
    sync();
  }
  function open(){
    if(panel.open||hud.hidden||room()==='zeptoverse')return;
    pause();
    showRoom();
    panel.showModal();
  }
  function dismiss(resume){
    panel.close();
    if(resume)enter();
  }
  hud.querySelector('button').onclick=open;
  panel.addEventListener('keydown',event=>event.stopPropagation());
  panel.oncancel=event=>{event.preventDefault();dismiss(false);};
  find('#dream-return').onclick=()=>dismiss(true);
  document.addEventListener('keydown',event=>{
    if(event.code==='KeyJ'&&!event.repeat&&!hud.hidden&&!panel.open)open();
  });
  return {
    setMusicActive, get radioRequested(){return enabled;},
    suspend(){if(panel.open)dismiss(false);},
    update(dt,camera,active,horror,premiumRisk){
      const here=room(),sanctuary=here==='zeptoverse';
      const quiet=motion.matches||document.querySelector('#dream-quiet').checked;
      hud.hidden=!active||sanctuary;
      if(active){
        elapsed+=dt;
        const safety=elapsed<closedUntil;
        const refuge=['atrium','ahwahnee','shrine'].includes(here);
        const risk=here==='premium'?premiumRisk:here==='pools'||here==='aircraft'?1.85:1.12;
        const pursuit=shadow.visible&&shadow.position.distanceTo(camera.position)<3?.8:0;
        insanity=clamp(insanity+dt*(sanctuary?-3.8:safety?-.48:refuge?-.52:risk*(horror?1.37:1)+pursuit),0,100);
        if(here!==seenRoom){record(here);seenRoom=here;}
      }
      const amount=insanity/100;
      hud.querySelector('meter').value=insanity;
      hud.querySelector('output').value=Math.floor(insanity)+'%';
      horizon.copy(dreamTint).lerp(horror?horrorTint:psychedelic,amount);
      // Opt into the same pursuit and meter while keeping the premium lighting intact.
      scene.fog.color.copy(here==='premium'?premiumTint:horizon);
      scene.fog.near=horror?25-amount*23:34-amount*10;
      scene.fog.far=horror?108-amount*91:130-amount*27;
      renderer.domElement.style.filter=sanctuary?'none':horror
        ?`saturate(${1-amount*.45}) contrast(${1+amount*.25})`
        :`saturate(${1+amount*.48}) hue-rotate(${quiet?0:amount*12*Math.sin(elapsed*.32)}deg)`;
      world.setNightmare(!sanctuary&&horror&&insanity>=64);
      const canFollow=!sanctuary&&elapsed>=closedUntil&&here!=='atrium'&&here!=='shrine'&&here!=='ahwahnee';
      camera.getWorldDirection(behind);
      behind.y=0;
      behind.normalize().negate();
      beside.set(-behind.z,0,behind.x);
      for(const [actor,threshold,offset] of [[shadow,horror?31:49,2.2],[wheel,horror?51:64,-2.1]]){
        const previouslyVisible=actor.visible;
        actor.visible=canFollow&&insanity>=threshold;
        if(!actor.visible)continue;
        const target=camera.position.clone().addScaledVector(behind,4.6-amount*1.5).addScaledVector(beside,offset);
        target.y=actor===wheel?1.35:0;
        if(!previouslyVisible||actor.position.distanceTo(target)>18)actor.position.copy(target);
        else if(active)actor.position.lerp(target,1-Math.exp(-dt*(horror?1.9:.9)));
        actor.lookAt(camera.position.x,actor.position.y,camera.position.z);
        if(actor===wheel)actor.rotateZ(quiet?0:elapsed*(.12+amount*.33));
      }
      return {amount,quiet};
    }
  };
}
