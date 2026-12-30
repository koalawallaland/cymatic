import * as L from './lines.js?v=3';
import {reply,tidy} from './brain.js?v=3';
import {createVoice} from './voice.js?v=3';
import {createRoom,picture} from './room.js?v=3';
const $=i=>document.getElementById(i),{SAY}=L,still=matchMedia('(prefers-reduced-motion:reduce)').matches,KEY='sonny-room-v1';
let D={v:1,ready:false,pin:'',mic:false,walkVR:false,limit:20,sound:true,done:{},jar:[],flags:[],used:0,rest:0};
try{Object.assign(D,JSON.parse(localStorage[KEY]||'{}'))}catch{}
const save=()=>{try{localStorage[KEY]=JSON.stringify(D)}catch{}};
const voice=createVoice();voice.on=D.sound;let room=null,mode='talk',turn=0,game=0,started=false,resting=false,jokeI=Math.floor(Math.random()*L.JOKES.length),ridI=Math.floor(Math.random()*8),ratI=Math.floor(Math.random()*8);
const el=(tag,o={},...kids)=>{const e=document.createElement(tag);for(const k in o)k==='on'?e.onclick=o[k]:k in e?e[k]=o[k]:e.setAttribute(k,o[k]);e.append(...kids);return e};
const mood=m=>room?.sonny.mood(m||'Happy'),show=x=>room?.show(x),next=(a,i)=>a[i%a.length];
const finished=()=>L.LEARN.filter(t=>t.l.every((_,i)=>D.done[t.id]?.includes(i))).map(t=>t.id);

// Put words in the bubble, then say them. Returns false if something newer interrupted.
async function say(text,m,{about,then='Happy'}={}){$('about').textContent=about||'';$('about').hidden=!about;$('words').textContent=text;mood(m);const ok=await voice.say(text);if(ok&&then)mood(then);return ok}
const choices=(list,cls='')=>{$('picks').className='picks '+cls;$('picks').replaceChildren(...list.map(([t,fn,c])=>el('button',{type:'button',className:c||'',on:fn},t)))};
const chips=l=>choices((l||[]).map(t=>[t,()=>hear(t)]));
const START=['Why do cats purr?','Teach me something','Tell me a joke'];

// ---------- talk ----------
function hear(raw){if(resting)return;stopMic();const me=++game,r=reply(raw,D.jar);if(!r)return;$('you').textContent=raw.slice(0,140);$('you').hidden=false;$('alert').hidden=true;
 if(r.act)return go({joke,riddle,story,rather,number,breathe,play:()=>tab('play'),learn:()=>tab('learn')}[r.act]);
 if(mode!=='talk')tab('talk',true);show({});
 if(r.math)return math(r.math,me);
 if(r.flag){D.flags.push({d:new Date().toISOString(),k:r.safe});D.flags=D.flags.slice(-50);save();$('alert').hidden=false;$('line988').hidden=r.safe!=='selfharm';$('you').hidden=true;$('alert').scrollIntoView({block:'nearest'})}
 if(r.safe==='private')$('you').textContent='(Hidden, because it was private)';
 if(r.ask)choices([['Yes, put it in the jar',()=>{if(!D.jar.some(j=>tidy(j.q)===tidy(r.ask)))D.jar.push({q:r.ask,a:'',d:new Date().toISOString()});save();say(SAY.jarYes,'Excited');chips(START)},'yes'],['No thanks',()=>{say(SAY.jarNo,'Happy');chips(START)}]]);else chips(r.go||START);
 (async()=>{if(r.lead&&!await say(r.lead,'Wink',{then:null}))return;say(r.say,r.m,{about:r.about,then:r.m==='Caring'?'Caring':'Happy'})})()}
async function math({a,b,op,n},me){chips(['What is 6 x 7?','What is 9 x 4?','Teach me something']);const eq=`${a} ${op} ${b} = `;
 if(!Number.isInteger(n)||n<0||n>144||(op==='×'&&(a>12||b>12)))return say(SAY.dotsBig,'Surprised');
 const dots=op==='×'?[a,b]:n>0&&n<=60?[Math.ceil(n/10),Math.min(10,n)]:null;if(op==='×'&&a&&b)show({dots});else show({text:String(n)});
 if(op==='×'&&n&&!await say(SAY.dots,'Excited',{about:eq+'?',then:null}))return;if(me===game){show(op==='×'&&n?{dots}:{text:String(n)});say(`It's ${n}!`,'Excited',{about:eq+n})}}

// ---------- learn ----------
function learnHome(quiet){show({});$('you').hidden=true;const got=finished();if(!quiet)say(got.length===L.LEARN.length?SAY.allDone:SAY.pickTopic,'Happy');$('picks').className='topics';
 $('picks').replaceChildren(...L.LEARN.map(t=>{const c=el('canvas',{width:320,height:200}),n=D.done[t.id]?.length||0;picture(c.getContext('2d'),320,200,t.id);return el('button',{type:'button',on:()=>lesson(t)},c,el('b',{},t.name),el('span',{},n>=3?'Done! Play again':`${n} of 3`))}))}
async function lesson(t,at){const me=++game,d=D.done[t.id]||[],i=at??([0,1,2].find(k=>!d.includes(k))??0),l=t.l[i];show({id:t.id});$('you').hidden=true;
 choices([['Ask me the question',()=>ask(),'yes']]);const ok=await say(l.i,'Happy',{about:l.t});if(ok&&me===game)ask();
 function ask(){const now=++game;say(l.q,'Listen',{about:l.t,then:'Listen'});let tries=0;choices(l.c.map((c,k)=>[c,async e=>{if(now!==game)return;const b=e.currentTarget;
   if(k!==l.a){tries++;b.classList.add('no');b.disabled=true;if(tries<2)return say(next(SAY.retry,turn++),'Caring',{about:l.q,then:'Listen'})}
   const on=++game;[...$('picks').children].forEach((x,q)=>{x.disabled=true;if(q===l.a)x.classList.add('ok')});const before=finished().length;D.done[t.id]=[...new Set([...(D.done[t.id]||[]),i])];save();
   if(k===l.a)room?.sonny.hop();if(!await say(next(k===l.a?SAY.right:SAY.close,turn++),k===l.a?'Excited':'Caring',{then:null}))return;if(!await say(l.w,'Happy'))return;if(on!==game)return;
   const full=finished();room?.shelf(full);const left=[0,1,2].find(q=>!D.done[t.id].includes(q));
   choices([left!==undefined?['Next one',()=>lesson(t),'yes']:['Pick another topic',()=>{++game;learnHome()},'yes'],['Say that again',()=>lesson(t,i)],...(left!==undefined?[['Pick another topic',()=>{++game;learnHome()}]]:[])]);
   if(full.length>before){room?.sonny.hop();say(full.length===L.LEARN.length?SAY.allDone:SAY.topicDone,'Excited')}},'big']),'stack')}}

// ---------- play ----------
const go=f=>{if(mode!=='play')tab('play',true);f()};
function playHome(quiet){show({});$('you').hidden=true;if(!quiet)say(SAY.playPick,'Excited');choices([['Jokes',joke],['Riddles',riddle],['Guess my number',number],['Would you rather',rather],['Make a story',story],['Breathe with me',breathe]].map(([a,f])=>[a,()=>{++game;f()},'big']),'grid')}
const after=(again,label='Another one')=>choices([[label,()=>{++game;again()},'yes'],['More games',()=>{++game;playHome()}]]);
async function joke(){const me=++game,[q,a]=next(L.JOKES,jokeI++);const punch=async()=>{const on=++game;room?.sonny.hop();choices([]);await say(a,'Giggle');if(on===game)after(joke,'Another joke')};choices([['Tell me!',punch,'yes']]);say(q,'Wink',{then:'Wink'})}
function riddle(){const me=++game,r=next(L.RIDDLES,ridI++);say(r.q,'Listen',{then:'Listen'});choices(r.c.map((c,k)=>[c,async e=>{if(me!==game)return;if(k!==r.a){e.currentTarget.classList.add('no');e.currentTarget.disabled=true;return say(next(SAY.retry,turn++),'Caring',{about:r.q,then:'Listen'})}const on=++game;room?.sonny.hop();[...$('picks').children].forEach((x,q)=>{x.disabled=true;if(q===r.a)x.classList.add('ok')});await say(r.w,'Excited');if(on===game)after(riddle,'Another riddle')},'big']),'stack')}
function rather(){const me=++game,[q,c]=next(L.RATHER,ratI++);say(q,'Listen',{then:'Listen'});choices(c.map(t=>[t,async()=>{const on=++game;$('you').textContent=t;$('you').hidden=false;choices([]);await say(next(L.RATHERSAY,turn++),'Excited');if(on===game){$('you').hidden=true;after(rather)}},'big']),'grid')}
function number(){const me=++game,n=1+Math.floor(Math.random()*20);let lo=1,hi=20,tries=0;show({text:'?'});say(L.NUMBER.start,'Wink',{then:'Wink'});const grid=()=>{choices(Array.from({length:20},(_,i)=>[String(i+1),async()=>{if(me!==game)return;const k=i+1;tries++;if(k===n){const on=++game;show({text:String(n)});room?.sonny.hop();choices([]);await say(L.NUMBER.win,'Excited',{about:`${n} in ${tries} ${tries===1?'guess':'guesses'}`});if(on===game&&tries>5)await say(L.NUMBER.tip,'Happy');if(on===game)after(number,'Play again');return}
  if(k<n)lo=Math.max(lo,k+1);else hi=Math.min(hi,k-1);say(next(k<n?L.NUMBER.up:L.NUMBER.down,tries),'Surprised',{about:`It’s between ${lo} and ${hi}`,then:'Wink'});grid()},'num']),'nums');[...$('picks').children].forEach((b,i)=>b.disabled=i+1<lo||i+1>hi)};grid()}
async function story(){const me=++game,{STORY}=L;let told=[];say(STORY.start,'Excited',{then:'Listen'});const step=i=>choices(STORY.parts[i].map(([t,line])=>[t,async()=>{const on=++game;told.push(line);choices([]);if(!await say(line,'Happy',{then:null})||on!==game)return;if(i<3){step(i+1);say(STORY.ask[i],'Listen',{then:'Listen'})}else{await say(STORY.end,'Excited');if(on!==game)return;$('words').textContent=told.join(' ');after(story,'New story')}},'big']),'stack');step(0)}
async function breathe(){const me=++game,{BREATHE:B}=L,wait=s=>new Promise(r=>setTimeout(r,s*1000));choices([['I feel ready to stop',()=>{++game;tab('talk')}]]);if(!await say(B.start,'Caring',{then:'Caring'})||me!==game)return;$('breath').hidden=false;for(let i=0;i<3&&me===game;i++){$('breath').className='in';say(B.in,'Caring',{then:'Caring'});await wait(4);if(me!==game)break;$('breath').className='out';say(B.out,'Caring',{then:'Caring'});await wait(5.5)}$('breath').hidden=true;$('breath').className='';if(me!==game)return;tab('talk',true);chips(["I'm happy","I'm a little sad",'Play a game']);say(B.end,'Happy')}

// ---------- tabs ----------
function tab(m,quiet){mode=m;++game;$('breath').hidden=true;$('alert').hidden=true;for(const t of['talk','learn','play'])$('tab-'+t).setAttribute('aria-selected',t===m);$('ask').hidden=m!=='talk';$('panel').dataset.mode=m;if(m==='learn')quiet||learnHome();else if(m==='play')quiet||playHome();else{show({});if(!quiet){$('you').hidden=true;voice.stop();$('about').hidden=true;$('words').textContent='What do you want to talk about?';mood('Happy');chips(START)}}}
for(const t of['talk','learn','play'])$('tab-'+t).onclick=()=>tab(t);
$('ask').onsubmit=e=>{e.preventDefault();const v=$('type').value.trim();if(v){$('type').value='';hear(v)}};

// ---------- microphone: speech becomes words, and only the words reach Sonny ----------
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let mic=null,dict=null;
window.claude?.use?.('dictation').then(d=>{dict=d;micUI()}).catch(()=>{});
const framed=!!window.claude,canMic=()=>dict||(!framed&&SR);
function micUI(){$('mic').hidden=!(D.mic&&canMic())}
function stopMic(){if(mic){const m=mic;mic=null;try{m.stop()}catch{}}$('mic').classList.remove('on');$('micText').textContent='Talk'}
$('mic').onclick=async()=>{if(mic)return stopMic();voice.stop();let text='';const live=t=>{$('you').hidden=false;$('you').textContent=t||SAY.listening},end=t=>{if(t.trim())hear(t)};mood('Listen');$('mic').classList.add('on');$('micText').textContent='Listening';live('');
 if(dict){let offs=[],finish=()=>{};const p=dict.start();mic={stop:()=>dict.stop().catch(()=>{})};offs.push(dict.onPartial(({text:t})=>live(text+' '+t)),dict.onFinal(({text:t})=>{text+=' '+t;live(text);finish()}),dict.onState(({state})=>{if(state==='idle'){offs.forEach(f=>typeof f==='function'&&f());stopMic();end(text)}}));let w;finish=()=>{clearTimeout(w);w=setTimeout(()=>mic&&stopMic(),1100)};p.catch(()=>{offs.forEach(f=>typeof f==='function'&&f());stopMic();$('you').hidden=true;$('words').textContent="I couldn't hear you. You can type to me instead!"});return}
 const r=new SR;r.lang='en-US';r.interimResults=true;r.onresult=e=>{text=[...e.results].map(x=>x[0].transcript).join(' ');live(text)};r.onerror=()=>{};r.onend=()=>{stopMic();if(text)end(text);else{$('you').hidden=true;mood('Happy');$('words').textContent="I couldn't hear you. Try again, or type to me!"}};mic=r;try{r.start()}catch{stopMic()}};

// ---------- her room ----------
const stage=$('stage'),pt=e=>{const r=stage.getBoundingClientRect();return[(e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1]};
stage.addEventListener('pointermove',e=>room?.pointer(...pt(e),performance.now()/1000));
stage.addEventListener('click',e=>{if(!room||!started||resting)return;const hit=room.tap(...pt(e));if(hit==='sonny'&&!voice.speaking){room.sonny.hop();say(next(SAY.tap,turn++),'Giggle')}});
(async()=>{try{await document.fonts?.load('700 40px Fredoka').catch(()=>{});room=await createRoom($('view'),{still});room.shelf(finished());const loop=ms=>{const t=ms/1000;if(!$('boba-walk')?.open)room.frame(t,voice.heard(t),voice.speaking);if(!window.hold)requestAnimationFrame(loop)};window.sonnyRoom={loop,room,hear,say,voice,D};requestAnimationFrame(loop)}catch(e){console.error(e);$('view').replaceChildren(el('p',{className:'no3d'},"Sonny's room needs 3D graphics, and this browser doesn't have them turned on. You can still talk to her here."))}$('load').hidden=true})();

// ---------- start, breaks ----------
// Optional walk loads only when asked for. A failed 3D import never blocks Sonny's original chat or games.
let bobaWalk=null,walkEpoch=0,walkLoading=false;
const walkDialog=$('boba-walk');
// The walk and the way home stay open before "Say hi"; everything that needs Sonny waits for it.
function lockPanel(on){$('panel').inert=false;for(const n of $('panel').children)if(n.id!=='walkbox'&&!n.matches('.ways,script'))n.inert=on;const nap=resting,left=Math.max(1,Math.ceil((D.rest-Date.now())/6e4));$('walk-launch').hidden=nap;const link=$('walk-floor-launch');if(link.dataset.apple){link.hidden=nap;$('walk-floor-note').hidden=nap;}$('walk-rest').hidden=!nap;if(nap){const t=`🐾 Sonny and Boba are resting. They'll be ready in about ${left} ${left===1?'minute':'minutes'}.`;if($('walk-rest').textContent!==t)$('walk-rest').textContent=t;}}
function closeWalk(){walkEpoch++;walkLoading=false;bobaWalk?.close();if(walkDialog?.open)walkDialog.close();}
function authorizeWalk(kind){pinThen(()=>{if(resting||!walkDialog?.open)return;D.walkVR=true;save();bobaWalk?.permissionChanged(kind);});$('lo').textContent='Enable headset · Grown-up PIN';if($('pinAction')){$('pinAction').hidden=false;$('pinAction').textContent='Enter the PIN to enable supervised, age-appropriate headset play.';}}

async function openWalk(){if(!started||resting||!D.ready||!$('alert').hidden||!walkDialog||walkLoading||bobaWalk?.active)return;const ticket=++walkEpoch;walkLoading=true;++game;stopMic();voice.stop();if(!walkDialog.open)walkDialog.showModal();$('walk-status').textContent='Loading Sonny and Boba… You can close this any time.';
 for(const id of ['walk-step','walk-pet','walk-auto','walk-ar','walk-mr','walk-vr','walk-home'])if($(id))$(id).disabled=true;
 try{if(!bobaWalk){const mod=await import('./boba-walk.mjs?v=studio1');if(ticket!==walkEpoch||!walkDialog.open||resting)return;bobaWalk=mod.makeBobaWalk({allowVR:()=>D.walkVR,onRequestPermission:authorizeWalk,onClose:()=>{walkEpoch++;walkLoading=false;}});}if(ticket!==walkEpoch||!walkDialog.open||resting)return;await bobaWalk.launch();}
 catch(err){if(ticket===walkEpoch){console.warn('Walk is optional',err);$('walk-status').textContent='The walk could not load. Close it and reload the page to retry. Sonny’s room still works.';}}
 finally{if(ticket===walkEpoch)walkLoading=false;}}
if($('walk-launch'))$('walk-launch').onclick=()=>{if(!started)begin(true);openWalk()};
if($('walk-floor-launch'))$('walk-floor-launch').addEventListener('click',()=>{if(!started)begin(true)});
if($('walk-close'))$('walk-close').onclick=closeWalk;
walkDialog?.addEventListener('cancel',e=>{if(!bobaWalk?.active){e.preventDefault();closeWalk()}});
async function begin(quiet){if(resting)return;started=true;$('hello').hidden=true;lockPanel(false);const heard=voice.unlock().catch(()=>{});if(!quiet)await heard;voice.load('talk');voice.load('learn');voice.load('play');chips(START);if(!quiet)say(D.used>30?SAY.back:SAY.welcome,'Excited')}
$('start').onclick=()=>begin();
const restNow=()=>{closeWalk();resting=true;lockPanel(true);$('rest').hidden=false;mood('Sleepy')};
lockPanel(true);
if(D.rest>Date.now()){$('hello').hidden=true;restNow()}else if(D.rest||Date.now()-(D.last||0)>18e5){D.used=0;D.rest=0}
setInterval(async()=>{if(document.hidden&&!bobaWalk?.immersive)return;if(resting){if(D.rest&&D.rest<Date.now())wake();else lockPanel(true);return}if(!started)return;D.used+=5;D.last=Date.now();save();if(D.limit&&D.used>=D.limit*60&&!voice.speaking&&$('alert').hidden){++game;stopMic();closeWalk();resting=true;D.rest=Date.now()+18e5;save();lockPanel(true);await say(SAY.timeUp,'Wink');restNow()}},5000);
function wake(){D.rest=0;D.used=0;save();resting=false;$('rest').hidden=true;mood('Happy');lockPanel(!started);if(!started)$('hello').hidden=false;else tab('talk')}

$('sound').onclick=()=>{D.sound=!D.sound;voice.on=D.sound;save();soundUI()};const soundUI=()=>{$('sound').textContent=D.sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',D.sound)};soundUI();

// ---------- grown-ups ----------
const G=$('grown');let gate=null;
function pinThen(fn){if($('lo'))$('lo').textContent='Grown-up PIN';if($('pinAction'))$('pinAction').hidden=true;gate=fn;$('pin').value='';$('pinMsg').textContent='';$('lock').showModal()}
$('lockForm').onsubmit=e=>{e.preventDefault();if($('pin').value===D.pin){$('lock').close();gate?.()}else{$('pin').value='';$('pinMsg').textContent="That isn't the PIN."}};
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
$('setup').addEventListener('cancel',e=>e.preventDefault());
$('setupForm').onsubmit=e=>{e.preventDefault();const p=$('newPin').value;if(!/^\d{4}$/.test(p)){$('setupMsg').textContent='Use four numbers.';return}D.pin=p;D.mic=$('setMic').checked;D.limit=+$('setLimit').value;D.ready=true;save();micUI();$('newPin').value='';$('setup').close()};
if(!D.ready)$('setup').showModal();micUI();
$('grownBtn').onclick=()=>{voice.stop();pinThen(openGrown)};$('wake').onclick=()=>pinThen(wake);
function openGrown(){if($('gWalkVR'))$('gWalkVR').checked=D.walkVR;$('gMic').checked=D.mic;$('gLimit').value=D.limit;const open=D.jar.filter(j=>!j.a).length;$('jarHead').textContent=D.jar.length?`Question jar: ${open} waiting`:'Question jar';
 $('jar').replaceChildren(...(D.jar.length?D.jar.map((j,i)=>{const a=el('textarea',{id:'ans'+i,value:j.a,rows:2,maxLength:300,placeholder:'Write what Sonny should say'}),b=el('button',{type:'button',on:()=>{j.a=a.value.trim();save();b.textContent='Saved'}},'Save answer'),x=el('button',{type:'button',className:'plain',on:()=>{D.jar.splice(i,1);save();openGrown()}},'Remove');a.oninput=()=>b.textContent='Save answer';return el('li',{},el('label',{htmlFor:'ans'+i},j.q),a,el('div',{className:'row'},b,x))}):[el('li',{},'Empty for now. Questions Sonny can’t answer land here if your child says yes. Once you write an answer, Sonny knows it.')]));
 $('flags').textContent=D.flags.length?`Sonny has told your child to go find a grown-up ${D.flags.length} ${D.flags.length===1?'time':'times'}, most recently ${new Date(D.flags.at(-1).d).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}. The words aren’t saved, so check in gently.`:'No safety messages so far.';
 const n=Object.values(D.done).reduce((s,x)=>s+x.length,0);$('prog').textContent=`${n} of 24 lessons finished. ${finished().length} of 8 squishies on the shelf.`;G.open||G.showModal()}
if($('gWalkVR'))$('gWalkVR').onchange=()=>{D.walkVR=$('gWalkVR').checked;save()};
$('gMic').onchange=()=>{D.mic=$('gMic').checked;save();micUI()};$('gLimit').onchange=()=>{D.limit=+$('gLimit').value;save()};
$('all').ontoggle=()=>{if(!$('all').open||$('allList').childElementCount)return;const add=(h,l)=>$('allList').append(el('h4',{},h),el('ul',{},...l.map(x=>el('li',{},x))));add('Safety',Object.values(L.SAFE).map(x=>x.say));add('Chat',L.CHAT.flatMap(x=>x.say));add('Feelings',L.FEEL.flatMap(x=>x.say));add('Questions',L.FACTS.map(x=>`${x.q} ${x.a}`));add('Lessons',L.LEARN.flatMap(t=>t.l.map(l=>`${l.t}: ${l.i} ${l.q} ${l.w}`)));add('Games',[...L.JOKES.map(j=>j.join(' ')),...L.RIDDLES.map(r=>`${r.q} ${r.w}`),...L.RATHER.map(r=>r[0]),...L.RATHERSAY,L.STORY.start,...L.STORY.ask,...L.STORY.parts.flat().map(p=>p[1]),L.STORY.end,...Object.values(L.NUMBER).flat(),...Object.values(L.BREATHE)]);add('Everything else',[...Object.values(SAY).flat(),...Object.values(L.TOPICS).map(x=>x[1]),'It’s 0! to It’s 144! for math'])};
let sure=0;$('erase').onclick=()=>{if(!sure){sure=1;$('erase').textContent='Tap again to erase everything';setTimeout(()=>{sure=0;$('erase').textContent='Erase everything on this device'},4000);return}try{localStorage.removeItem(KEY)}catch{}location.reload()};
