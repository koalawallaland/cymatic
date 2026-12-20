(()=>{'use strict';const $=id=>document.getElementById(id),card=$('ghostCard'),launch=$('ghostLaunch'),steps=[
['#audio','Let’s wake up the keyboard','Tap Sound off to switch sound on. It starts muted so I won’t surprise you.'],
['#voice','Choose a little voice','Try Mushroom pop for soft, organic, sparkling bubbles; Glass FM is more crystalline. Dream pad melts into long notes.'],
['#keys','Play your first notes','Tap any key, or use A–K on a computer keyboard. Watch the little key lights and the planchette respond.'],
['#ghost','Let the ghost play','Ghost plays a repeating melody. Dream is slower and more spacious. Stop ends the animation and sound.'],
['#freq','Find your resonance','Tuning chooses the visual frequency and the closest playable note. Harmonics changes the field’s structure; Intensity controls the note strength.'],
['#visuals','Look through the planchette','CYMA forms nodal particle patterns. GLOSSA creates symbolic geometry; SCOPE draws the wave and SPECTRA shows the frequency spread.'],
['#visualSource','Hear the desk','Choose Desk playlist, press Play, and the field will move with the record’s timing and palette. Select Audio file for directly measured music.'],
['#micSync','Let the room resonate','Mic sync listens to room sound locally and measures its frequency content. No recording or upload. Tap it again to disconnect.'],
['#motion','Soft motion, always','Switch Motion off to arrest the animation; the display still reports the selected sound source.'],
['#source','Ask the board','SIGNAL shows sound data or an explicitly modeled signal. CHANCE and demo AI are creative responses, not verified messages.'],
['#responseMode','Give the response a shape','Telemetry gives signal info; MIDI displays the note; Translate creates symbolic codes; Lyric shows text you type. Voice transcription is not connected.'],
['#respond','Catch a response','Receive adds a response to the history. Hold freezes the LCD; Clear resets responses.'],
['#log','Keep the trail','Response history keeps your most recent messages. Copy / export opens the text for saving.'],
['#reset','Make a fresh start','Reset returns the keyboard and board to the starting settings; the Stop button ends sound and motion sources.']
];let step=0,tour=true,open=false,active=null;const get=k=>{try{return localStorage.getItem(k)}catch(e){return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let tips=get('oracle-guide-tips')!=='off',seen=new Set((get('oracle-guide-seen')||'').split(',').filter(Boolean));
function mark(sel,scroll){active?.classList.remove('guide-focus');active=document.querySelector(sel);if(scroll&&active){active.classList.add('guide-focus');active.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'})}}
function render(i,scroll=false,isTour=true){step=i;tour=isTour;open=true;card.hidden=false;launch.setAttribute('aria-expanded','true');const [sel,title,body]=steps[step];$('ghostTitle').textContent=title;$('ghostBody').textContent=body;$('ghostProgress').textContent=isTour?'Guide '+(step+1)+' of '+steps.length:'Little ghost tip';$('ghostBack').hidden=!tour||step===0;$('ghostNext').textContent=tour?(step===steps.length-1?'Done':'Next'):'Got it';$('ghostSkip').textContent=tour?'Skip tour':'Close';$('ghostTips').textContent=tips?'Tips on':'Tips off';mark(sel,scroll)}
function close(done=false){open=false;card.hidden=true;launch.setAttribute('aria-expanded','false');active?.classList.remove('guide-focus');active=null;if(done)put('oracle-guide-welcomed','yes')}
$('ghostClose').onclick=()=>close(true);$('ghostSkip').onclick=()=>close(true);$('ghostBack').onclick=()=>render(Math.max(0,step-1),true);$('ghostNext').onclick=()=>{if(!tour||step===steps.length-1)close(true);else render(step+1,true)};$('ghostTips').onclick=()=>{tips=!tips;put('oracle-guide-tips',tips?'on':'off');$('ghostTips').textContent=tips?'Tips on':'Tips off'};launch.onclick=()=>open?close(true):render(0,false,true);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open)close(true)});
const groups=[['#audio,#volume',0],['#voice',1],['#keys',2],['#ghost,#dream,#stop',3],['#freq,#harm,#velocity',4],['#visuals',5],['#visualSource,#recordPlay,#trackSelect,#nextRecord,#prevRecord,#audioFile,#autoAdvance',6],['#micSync',7],['#motion',8],['#source',9],['#responseMode,#lyrics',10],['#respond,#freeze,#clear',11],['#copy,#log',12],['#reset',13]];
function tip(e){if(open||!tips)return;let group=groups.find(([selector])=>e.target.closest?.(selector));if(!group)return;let i=group[1];if(seen.has(String(i)))return;seen.add(String(i));put('oracle-guide-seen',[...seen].join(','));render(i,false,false)}
document.addEventListener('click',tip);document.addEventListener('change',tip);if(!get('oracle-guide-welcomed')){render(0,false,true)}
})();
