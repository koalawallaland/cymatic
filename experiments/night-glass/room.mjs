import {plans,arms,allocate,analyze,shuffle} from './protocol.mjs?v=1';
import {puzzles,check} from './puzzles.mjs?v=1';
import {read,save,current,changed,getDraft,putDraft,download,pack,unpack,scoresCSV} from './vault.mjs?v=1';
import {drawPlate} from './plate.mjs?v=1';

const $ = id => document.getElementById(id);
const app = $('app'), modal = $('tools');
const now = () => new Date().toISOString();
const escape = text => String(text ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const date = time => new Date(time).toLocaleString([], {month:'short', day:'numeric', hour:'numeric',minute:'2-digit'});
const button = (id,text,cls='') => `<button type="button" class="${cls}" id="${id}">${text}</button>`;
const next = text => `<button type="submit" class="primary">${text}</button>`;
const tick = (text,name='agree') => `<label class="choice"><input name="${name}" type="checkbox" required><span>${text}</span></label>`;
const radio = (name,v,text,selected=false) => `<label class="choice"><input type="radio" name="${name}" value="${v}" required ${selected?'checked':''}><span>${text}</span></label>`;
const area = (name,title,hint='',must=false) => `<label>${title}<textarea name="${name}" maxlength="4000" placeholder="${hint}" ${must?'required':''}></textarea></label>`;
const on = (id,fn) => {if ($(id)) $(id).onclick=fn;};
const formValues = form => Object.fromEntries(new FormData(form).entries());
const draftFields = ['question','rule','chance','dream','answer','notes'];

function protectDraft(form) {
  if (!s || rehearsal() || !['night','recall','answer'].includes(s.phase)) return;
  const run=s;
  const inputs=[...form.elements].filter(el=>draftFields.includes(el.name));
  try {
    const fields=getDraft(run);
    for(const el of inputs) if(typeof fields[el.name]==='string') el.value=fields[el.name];
  } catch { warn('A previous draft could not be opened.'); }
  form.oninput=e=>{
    if (!inputs.includes(e.target)) return;
    try {
      putDraft(run,Object.fromEntries(inputs.map(el=>[el.name,el.value])));
      $('persistence').textContent='Draft saved · Submit to lock';
    } catch {
      $('persistence').textContent='Draft not saved';
      warn('Keep this tab open. Your draft could not be saved. Check for another open tab or full storage.');
    }
  };
}
const runForm = fn => {
  protectDraft($('step'));
  $('step').onsubmit = event=>{
    event.preventDefault();
    const values=formValues(event.currentTarget);
    for(const k of Object.keys(values)) values[k]=values[k].trim();
    if([...event.currentTarget.querySelectorAll('textarea[required]')].some(a=>!values[a.name]))
      return warn('Please fill in the required fields.');
    fn(values);
  };
};
let s=null, audio=null, blocked=false, busy=false, helperOpen=false;
const trial = () => s.trials[s.i];
const rehearsal = () => s?.practice===true;
const puzzleMode = () => s.task==='puzzle';
const stages=['night','pass','return','ritual','sleep','recall','answer','between','sealed','done'];
const modes = {
  glass:'Two water nights per block. A helper conceals the preparation on both nights.',
  five:'Two blind water nights, a tone, visualization and a usual night in each block. Your helper is needed only for water.',
  solo:'You do all five routines yourself. All five are open, including the water comparison.'
};

function valid(x) {
  if (!x || x.schema!==1 || x.practice!==false || typeof x.id!=='string' || !Number.isInteger(x.version) ||
      !Object.hasOwn(plans,x.plan) || !['puzzle','personal'].includes(x.task) || !stages.includes(x.phase) ||
      ![3,6,12].includes(x.blocks) || !Number.isInteger(x.i) || x.i<0 || !Array.isArray(x.trials) ||
      !Array.isArray(x.deck) || !x.deck.every(i=>Number.isInteger(i) && puzzles[i])) return false;
  const order=plans[x.plan].arms;
  if (x.trials.length!==x.blocks*order.length || x.i>x.trials.length ||
      (['sealed','done'].includes(x.phase)!==(x.i===x.trials.length))) return false;
  for (let i=0;i<x.trials.length;i+=order.length) {
    if (new Set(x.trials.slice(i,i+order.length).map(t=>t.arm)).size!==order.length) return false;
  }
  return x.trials.every((t,i)=>{
    if (!order.includes(t.arm) || t.block!==1+Math.floor(i/order.length) ||
        (i<x.i && ![0,1,null].includes(t.score)) ||
        (t.puzzle!=null && (!Number.isInteger(t.puzzle) || !puzzles[t.puzzle]))) return false;
    if (plans[x.plan].helper && ['neutral','intention'].includes(t.arm))
      return ['A','B'].includes(t.target) && ['A','B'].includes(t.cup) && ((t.target===t.cup)===(t.arm==='intention'));
    return t.cup===null && t.target===null;
  });
}

function warn(message) {
  const box=$('alert');
  box.textContent=message; box.hidden=false;
  clearTimeout(warn.timer);
  warn.timer=setTimeout(()=>{box.hidden=true;},9000);
}

// Only replace the in-memory run after its next state was persisted.
// Coordinate tabs with a Web Lock and check the previous revision on write.
async function commit(change) {
  if (busy) return;
  busy=true;
  try {
    const prev=s;
    const copy=prev ? structuredClone(prev) : null;
    if (copy) copy.version++;
    const result=change(copy,copy?.trials[copy.i]);
    const after=result===undefined ? copy : result;
    if (!prev?.practice && !after?.practice) {
      const write=()=>save(prev,after);
      if (navigator.locks) await navigator.locks.request('night-glass-write',write);
      else write();
    }
    s=after;modal.close();render();
  } catch (e) {
    const message=e.message?.includes('another tab') ? e.message : 'Could not save. Keep this tab open and check browser storage before retrying.';
    if (modal.open) $('problem').textContent=message;
    else warn(message);
  } finally { busy=false; }
}

function begin(plan,blocks,task,practice=false) {
  const deck=shuffle(puzzles.map((_,i)=>i));
  const trials=allocate(plan,blocks).map(t=>({...t,puzzle:task==='puzzle'?deck.pop():null}));
  commit(()=>({id:crypto.randomUUID(),schema:1,version:1,practice,created:now(),plan,blocks,task,phase:'night',i:0,trials,deck}));
}

function display(markup) {
  stop();
  helperOpen=false;
  app.innerHTML=markup;
  $('alert').hidden=true;
  $('persistence').textContent=rehearsal()?'Rehearsal · Nothing saved':s?'Saved in this browser':'No account · No uploads';
  window.scrollTo(0,0);
  app.focus({preventScroll:true});
}

function home() {
  display(`<section class="hero"><div>
    <p class="caps">Perception rooms &nbsp; / &nbsp; 08</p>
    <h1>Night <em>Glass</em></h1>
    <p class="lede">What comes back after sleep?</p>
    <p class="blurb">Take an unsolved question to bed. Try two identical cups with a helper, or compare five bedtime rituals. Lock your morning answers before you see the pattern.</p>
    <div class="actions">${button('start','Set up a study &nbsp; →','primary')}${button('try','Try a rehearsal')}</div>
    <small>Rehearse two nights in a few minutes. No helper needed.</small>
    ${blocked?'<p class="warn">Site storage is unavailable. Rehearsal still works.</p>':button('restore','Restore a backup','link')}
    </div><canvas id="plate" role="img" aria-label="A pearl inside six rippling petals drawn from concentric waves"></canvas></section>`);
  $('start').disabled=blocked;
  on('start',setup);
  on('try',()=>begin('glass',1,'personal',true));
  on('restore',()=>backup(true));
  drawPlate($('plate'));
}

function setup() {
  display(`<section class="room"><p class="caps">Night Glass &nbsp; / &nbsp; Study plan</p>
  <h1>Choose your nights.</h1>
  <p>Each block includes every routine in your plan once, in a fresh random order. The main question is whether you solve more after directed intention than after plain water.</p>
  <form id="step"><fieldset><legend>Who’s preparing the water?</legend>
    ${Object.entries(plans).map(([key,plan])=>`<label class="choice option"><input type="radio" name="plan" value="${key}" ${key==='glass'?'checked':''}><span>${plan.label}<small>${modes[key]}</small></span></label>`).join('')}
  </fieldset>
  <div class="two">
    <label>How will you score it?<select name="task"><option value="personal">My own question</option><option value="puzzle">Make 24 · auto-scored</option></select></label>
    <label>Length<select name="blocks"><option value="3">3 blocks · pilot</option><option value="6" selected>6 blocks</option><option value="12">12 blocks</option></select></label>
  </div>
  <p id="measure" class="fine"></p>
  <div class="box"><p class="caps" aria-live="polite" id="count"></p><p>One problem per night. Take days off between entries whenever you like. The plan stays fixed until the final reveal.</p>
  <small>Use the same browser outside private mode. Your words and schedule are stored here, readable by anyone with access to this browser or its site data. No entries are sent to the studio. Save a password-protected backup regularly.</small></div>
  ${tick('Save my study on this device. I understand how the blind works.')}
  <div class="actions">${next('Lock plan & begin')}${button('cancel','Back','link')}</div></form></section>`);
  const refresh=()=>{
    const {plan,blocks,task}=formValues($('step'));
    $('count').textContent=(plans[plan].arms.length*blocks)+' nights · '+blocks+' water pairs';
    $('measure').textContent=task==='personal'?'Write a new question each night and decide in advance what will count as a solution. You score it yourself.':'Use four digits to make 24. Every set has a solution. One morning answer, checked automatically. Difficulty varies between sets.';
  };
  $('step').onchange=refresh;refresh();
  on('cancel',home);
  runForm(v=>begin(v.plan,Number(v.blocks),v.task));
}

function frame(label,title,body,skip=false) {

  display(`<section class="room"><div class="spread">
    <span class="caps ${rehearsal()?'practise':''}">${rehearsal()?'Rehearsal':'Night Glass'} &nbsp; / &nbsp; ${label}</span>
    <span class="step">${s.i} / ${s.trials.length} locked</span></div>
    <progress max="${s.trials.length}" value="${s.i}" aria-label="Nights locked"></progress>
    <h1>${title}</h1>${body}
    <hr><div class="spread"><small>${plans[s.plan].label} · ${puzzleMode()?'Make 24':'Self-scored'}</small>
    <div class="actions">${skip?button('skip','Skip this night','link'):''}
    ${rehearsal()?button('exit','Exit rehearsal','link'):button('manage','Study & data','link')}</div></div></section>`);
  on('skip',skipNight);
  on('manage',manage);
  on('exit',()=>commit(()=>null));
}

function problem(t) {
  return puzzleMode()
    ? `<div class="box"><p class="caps">Make 24</p><p class="number">${puzzles[t.puzzle].digits.join(' ')}</p>
      <p>Use each digit once with +, −, ×, ÷ and parentheses. Keep digits separate. For example, (1 + 2 + 3) × 4 makes 24.</p></div>`
    : `<div class="box"><p class="question">${escape(t.question)}</p><p>Pass if &nbsp; <strong>${escape(t.rule)}</strong></p></div>`;
}

function evening(t) {
  frame('Evening '+(s.i+1),'Leave a question open.',`
    <p>${rehearsal()?'This two-night walkthrough uses sample questions. You can play both roles. Nothing here enters a study.':'Spend about two minutes on a fresh problem. If you already have the answer, choose another before revealing your routine.'}</p>
    <form id="step">
    ${puzzleMode()?problem(t)+button('swap','Already solved it · draw another','link'):
      area('question','What are you trying to solve?','One specific question',true)+area('rule','What will count as a solution?','An observable test you can apply tomorrow',true)}
    <label>Chance you’ll solve it by morning (%)<input type="number" inputmode="numeric" min="0" max="100" name="chance" required placeholder="0–100"></label>
    ${tick(rehearsal()?'Ready to try the sample.':'I still haven’t solved it.')}
    <div class="actions">${next('Lock question & see routine →')}</div></form>`);
  if(rehearsal()){
    const fields=$('step').elements;
    fields.question.value=s.i?'What could make a keycap feel like a tiny planet?':'How could a room tell you it remembers you?';
    fields.rule.value=s.i?'Name a material and a detail I can make.':'Describe one change a returning visitor can notice.';
    fields.chance.value=50;
  }
  on('swap',()=>{
    if(!s.deck.length) return warn('No unused puzzles left. Skip this slot in Study & data if you solved it.');
    commit((run,row)=>{(row.retired??=[]).push(row.puzzle);row.puzzle=run.deck.pop();});
  });
  runForm(v=>commit((run,row)=>{
    if(!puzzleMode()) {row.question=v.question;row.rule=v.rule;}
    row.started=now();row.chance=Number(v.chance);
    run.phase=row.target?'pass':'ritual';
  }));
}

function handoff(t) {
  frame('Water night','Pass the screen.',`
    <p>${rehearsal()?'Practise the helper step yourself. In a real run, turn away before the next button is pressed.':'Ask your helper to take the screen. Turn away until both cups are ready. Keep your question to yourself.'}</p>
    <div class="box"><p class="caps">Helper only</p>
    <p>Set two identical cups side by side on slips marked A and B. Pour the same amount of plain drinking water from one source into each. Leave both cups in place. When you’re alone, open your instruction.</p>
    ${button('uncover','Show helper instruction','primary')}</div>`,true);
  on('uncover',()=>{
    if(!fresh()) return;
    display(`<section class="room"><p class="caps">${rehearsal()?'Rehearsal · ':''}Helper only</p>
      <h1>Focus on cup ${t.target}.</h1>
      <p>For 30 seconds, keep your hands off both cups. Look at <strong>${t.target}</strong> and silently wish the sleeper a solution to their question. Leave the other cup alone.</p>
      <p>Keep this letter to yourself until the entire study ends. Hide it, set the screen down and step away before the sleeper returns.</p>
      <div class="actions">${button('hide','Hide instruction & hand back','primary')}</div></section>`);
    helperOpen=true;
    on('hide',()=>{
      // Remove the cup before waiting for a write, even if storage fails.
      display('<section class="room"><h1>Instruction hidden.</h1><p>Wait for the handoff screen before you return the device. If saving fails, retry here.</p><button id="retry">Retry saving</button></section>');
      const finish=()=>commit((run,row)=>{row.prepared=now();run.phase='return';});
      on('retry',finish);
      finish();
    });
  });
}

function afterHandoff() {
  frame('Water night','Both cups are ready.',`
    <p>Helper, please step away now. Sleeper, wait until you’re alone before continuing.</p>
    ${button('take','I’m the sleeper · show my cup','primary')}`,true);
  on('take',()=>commit(run=>{run.phase='ritual';}));
}

function stop() {
  if (!audio) return;
  const current=audio;audio=null;
  current.close().catch(()=>{});
  if ($('listen')) $('listen').disabled=false;
  if ($('level')) $('level').disabled=false;
  if ($('soundStatus')) $('soundStatus').textContent='Stopped. Replay if needed.';
}

async function play() {
  stop();
  const context=window.AudioContext || window.webkitAudioContext;
  let c;
  try {
    c=new context();audio=c;
    $('listen').disabled=true;
    await c.resume();
    if(audio!==c) return;
    const wave=c.createOscillator(),gain=c.createGain(),start=c.currentTime+.04;
    wave.frequency.value=330;
    $('level').disabled=true;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(Number($('level').value),start+.4);
    gain.gain.setValueAtTime(Number($('level').value),start+3.1);
    gain.gain.linearRampToValueAtTime(0,start+4);
    wave.connect(gain);gain.connect(c.destination);
    $('soundStatus').textContent='Playing · hold the question in mind.';
    wave.onended=()=>{
      if(audio!==c) return;
      stop();
      commit((run,row)=>{row.tone=now();});
    };
    wave.start(start);wave.stop(start+4);
  } catch {
    if (c && audio!==c) return;
    stop();warn('Audio could not start. Check your device or skip this night.');
  }
}

function ritual(t) {
  const instructions={
    intention:'Hold your cup of plain water. For 30 seconds, look at the water and silently wish for a solution to this question.',
    neutral:'Hold a cup of plain water. For 30 seconds, notice its surface and the edge of the cup without making a wish.',
    sound:'Read the question once. Hold it in mind as you play a soft four-second tone. The sound ends here and never plays during sleep.',
    image:'Close your eyes if comfortable. For 30 seconds, picture yourself discovering a solution tomorrow. Imagine what you see in the room when it happens.',
    rest:'End the task here and follow your usual bedtime routine. Leave out any extra exercise for the question.'
  };
  const water=['neutral','intention'].includes(t.arm);
  const cue=`<div class="box"><p class="caps">330 Hz &nbsp; / &nbsp; 4 seconds</p>
      <label>Start at a comfortable volume<input type="range" id="level" min=".01" max=".1" value=".035" step=".005"></label>
      <div class="actions">${button('listen','Play cue')}${button('stop','Stop')}</div>
      <p id="soundStatus" role="status">${t.tone?'Cue played.':'Silent until you press play.'}</p></div>`;
  frame('Bedtime',t.cup?'Take cup '+t.cup+'.':arms[t.arm],`
    ${problem(t)}<p>${t.cup?'Use only cup <strong>'+t.cup+'</strong>. Set the other aside without telling your helper which you picked.':instructions[t.arm]}</p>
    ${water?'<p>Take a comfortable sip, cover your water and leave the rest for morning. Keep your usual hydration routine.</p>':''}
    ${t.arm==='sound'?cue:''}
    <form id="step">${tick(rehearsal()?'I understand the step.':t.arm==='sound'?'I heard the cue.':'I followed tonight’s routine.')}
    ${next(rehearsal()?'Continue rehearsal':'Save bedtime')}</form>`,true);
  on('listen',play);on('stop',stop);
  runForm(()=>{
    if (t.arm==='sound' && (!t.tone || audio)) return warn('Finish playing the cue before saving, or skip this night.');
    commit((run,row)=>{row.bed=now();run.phase='sleep';});
  });
}

function sleep(t) {
  frame('Overnight',rehearsal()?'Fast-forward to morning.':'Leave the rest to sleep.',`
    <p>${rehearsal()?'You can move through this sample straight away.':'You can close this tab now. Come back to Night Glass in the same browser when you wake. There’s no alarm or overnight audio.'}</p>
    <div class="box"><p class="caps">Bedtime saved · ${date(t.bed)}</p>
    <p>On waking, record the first thing you remember before you look back at your question.</p>
    ${button('wake',rehearsal()?'Simulate waking →':'I’ve slept · record my morning →','primary')}</div>`,true);
  on('wake',()=>commit((run,row)=>{row.woke=now();run.phase='recall';}));
}

function recall(t) {
  frame('Morning','Before it fades…',`
    <p>Write whatever is left of the night. An image, a sound, a half-finished thought. “Nothing” counts too. Your question comes back after this step.</p>
    <form id="step">${area('dream','Dreams or first impressions · optional','One detail is enough')}
    <fieldset><legend>How much do you remember?</legend><div class="radioRow">
    ${radio('recall','none','Nothing')}${radio('recall','fragment','Fragments')}${radio('recall','clear','Clear dream')}</div></fieldset>
    <label>How rested do you feel?<select required name="rested"><option value="">Choose one</option>
    <option value="1">1 · Exhausted</option><option>2</option><option value="3">3 · In between</option><option>4</option><option value="5">5 · Refreshed</option></select></label>
    ${next('Lock recall & return to my question')}</form>`,true);
  runForm(v=>commit((run,row)=>{
    row.dream=v.dream;row.recall=v.recall;row.rested=Number(v.rested);row.recalled=now();run.phase='answer';
  }));
}

function answer(t) {
  frame('Morning','What came back?',`
    <p>${['intention','neutral'].includes(t.arm)?'Finish your water if comfortable. ':''}Take about two minutes, without looking anything up. You get one submission.</p>
    ${problem(t)}
    <form id="step">
    ${puzzleMode()?`<label>Your expression<input name="answer" maxlength="160" placeholder="Leave blank if unsolved" spellcheck="false" autocomplete="off"></label>
       <small>Use + − × ÷ or + - * / and parentheses. Enter only the expression, without “= 24”. An invalid or blank answer scores zero.</small>`:
       area('answer','Your proposed solution','Write “none” if you have no answer.',true)+
       `<fieldset><legend>Does it pass the rule you set?</legend><div class="radioRow">${radio('score','1','Yes')}${radio('score','0','No')}</div></fieldset>`}
    ${t.cup?`<fieldset><legend>Which preparation do you think you got?</legend><div class="radioRow">
      ${radio('guess','intention','Intention')}${radio('guess','neutral','Plain')}${radio('guess','unsure','Unsure')}</div></fieldset>
      <label class="choice"><input type="checkbox" name="leak"><span>Something gave away the preparation.</span></label>`:''}
    ${area('notes','Anything unusual? · optional','Interruptions, a missed step or other context')}
    ${tick('Lock this answer. I won’t be able to edit it.')}
    ${next('Seal morning entry')}</form>`,true);
  runForm(v=>commit((run,row)=>{
    row.answer=v.answer;row.notes=v.notes;
    row.score=puzzleMode()?Number(check(puzzles[row.puzzle].digits,v.answer)):Number(v.score);
    row.guess=v.guess||null;row.leak=!!v.leak;
    advance(run,row);
  }));
}

function advance(run,row) {
  row.locked=now();run.i++;
  run.phase=run.i===run.trials.length?'sealed':'between';
}

function between() {
  frame('Saved','Entry sealed.',`
    <p>${rehearsal()?'Take the second sample through the same steps to see the pair.':'Come back on another night for a new problem. You can leave any number of days between entries.'}</p>
    ${button('again',rehearsal()?'Try the second night →':'Begin another night →','primary')}`);
  on('again',()=>commit(run=>{run.phase='night';}));
}

function sealed() {
  frame('Complete','The last night is sealed.',`<p>The record includes every slot, even if you skipped it. You can now see each routine, the water assignments and your answers together.</p>
    ${button('reveal','Reveal the study →','primary')}`);
  on('reveal',()=>commit(run=>{run.phase='done';}));
}

function entry(t,i) {
  const fields=[
    ['Started',t.started&&date(t.started)],['Routine',arms[t.arm]],
    ['Cups',t.cup&&('Helper focused on '+t.target+' · assigned '+t.cup)],
    ['Question',puzzleMode()?'Make 24 with '+puzzles[t.puzzle].digits.join(', '):t.question],
    ['Pass rule',t.rule],['Predicted chance',t.chance!=null?t.chance+'%':null],
    ['Bedtime',t.bed&&date(t.bed)],['Woke',t.woke&&date(t.woke)],
    ['Recall',t.recall],['First impressions',t.dream],['Rested',t.rested&&t.rested+' / 5'],
    ['Answer',t.answer],['Example solution',puzzleMode()&&puzzles[t.puzzle].solution],
    ['Guess',t.guess],['Preparation disclosed',t.cup&&t.guess&&(t.leak?'Yes':'No')],
    ['Notes',t.notes],['Skip reason',t.reason],['Sealed',date(t.locked)]
  ];
  return `<details><summary>${i+1} · ${arms[t.arm]} · ${t.score===null?'Skipped':t.score?'Solved':'Unsolved'}</summary>
    <dl>${fields.filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${escape(v)}</dd>`).join('')}</dl></details>`;
}

function results() {
  const a=analyze(s.trials);
  const diff=Math.round(a.delta*1000)/10;
  const scored=s.trials.filter(t=>t.score!=null);
  const leaks=scored.filter(t=>t.leak).length;
  const short=scored.filter(t=>Date.parse(t.woke)-Date.parse(t.bed)<7200000).length;
  const detail=plans[s.plan].arms.map(arm=>{
    const {n,hits,missing}=a.byArm[arm];
    const pct=n?Math.round(hits/n*100):0;
    return `<div class="spread"><strong>${arms[arm]}</strong><span>${n?hits+' / '+n+' · '+pct+'%':'No scores'}</span></div>
    <small>${missing} missing</small><div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
  }).join('');
  const p=a.p===null?'—':a.p<.001?'&lt; 0.001':'= '+a.p.toFixed(3);
  const headline = !a.pairs?'No complete pairs':!diff?'Even in the paired nights':Math.abs(diff)+' percentage points higher with '+(diff>0?'intention':'plain water');
  frame('Reveal',rehearsal()?'Your practice pair.':'What the nights held.',`
    ${rehearsal()?'<p class="warn">Practice only. These entries disappear when you exit or reload.</p>':''}
    <p>${scored.length} scored · ${s.trials.length-scored.length} skipped · ${s.blocks} planned blocks</p>
    <section class="box">
      <p class="caps">Primary · ${plans[s.plan].helper?'Blinded water comparison':'Open water comparison'}</p>
      <h2>${headline}</h2>
      <p>Of ${a.pairs} complete pairs, intention alone succeeded in ${a.wins}, plain water alone in ${a.losses}. The other ${a.ties} tied.</p>
      <p>${a.pairs?'Two-sided exact sign test · p '+p+'.':'Both water nights in a block need a score.'} ${a.wins+a.losses<6?'Fewer than six pairs had different outcomes. That leaves very little information.':''}</p>
      <small>Only pairs with different outcomes inform the test. A small p-value signals an unusual split under equal odds. It cannot explain why. A large value doesn’t establish that the routines are equivalent.</small>
    </section>
    <h2>All scored nights</h2>
    <p>Each bar shows the fraction solved, including scores from incomplete blocks. These comparisons are exploratory.</p>
    <div>${detail}</div>
    <div class="box"><p class="caps">Quality checks</p>
    <p>${plans[s.plan].helper?`Correct preparation guesses · ${a.correct} of ${a.guesses} definite guesses. Unsure · ${scored.filter(t=>t.guess==='unsure').length}. Reported clues · ${leaks}. Guesses within a pair can be related.`:'Solo run. You knew each routine in advance, so expectation could affect the outcome.'}</p>
    ${scored.length?`<p>Average prediction · ${Math.round(scored.reduce((v,t)=>v+t.chance,0)/scored.length)}%. Solved · ${Math.round(scored.reduce((v,t)=>v+t.score,0)*100/scored.length)}%.</p>`:''}
    ${short?`<p>${short} scored entries had less than two hours between taps for bedtime and waking. These times are self-reported. All scores are retained.</p>`:''}
    <small>${puzzleMode()?'Puzzle difficulty varies.':'You judged your own answers.'} Results describe one run. Expectations, memory and sleep can all matter. These numbers cannot establish that water retains information.</small></div>
    ${rehearsal()?button('real','Exit & set up a study','primary'):`<div class="actions">${button('csv','Save scores · CSV','primary')}${button('json','Save full journal · JSON')}</div>
    <small>CSV omits your writing. The full journal includes all text and cup assignments in plain text. Save it privately.</small>`}
    <h2>Night by night</h2>${s.trials.map(entry).join('')}`);
  on('real',async()=>{await commit(()=>null);if(!s)setup();});
  on('csv',()=>download('Night-Glass-scores.csv',new Blob([scoresCSV(s)],{type:'text/csv;charset=utf-8'})));
  on('json',()=>download('Night-Glass-journal.json',new Blob([JSON.stringify({...s,analysis:a},null,2)],{type:'application/json'})));
}

function sheet(title,body) {
  stop();
  modal.innerHTML=`<form method="dialog"><button class="link">Close ×</button></form><h2 id="toolTitle">${title}</h2>
    ${body}<p id="problem" role="alert" class="warn"></p>`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}

function skipNight() {
  sheet('Skip this slot?',`<p>This slot will stay in the record as missing. It will not count as a failure or be reassigned. A water pair with a missing result drops out of the paired comparison.</p>
  <form id="skipForm" class="stack"><label>What happened?<input name="reason" required maxlength="300"></label>
  <button type="submit" class="danger">Confirm skip</button></form>`);
  $('skipForm').onsubmit=e=>{
    e.preventDefault();
    const reason=formValues(e.currentTarget).reason.trim();
    if(!reason) return;
    commit((run,row)=>{row.reason=reason;row.score=null;advance(run,row);});
  };
}

function manage() {
  sheet('Study & data',`<p>${plans[s.plan].label} · ${s.blocks} blocks · ${s.i} of ${s.trials.length} locked</p>
    <p>${modes[s.plan]} ${puzzleMode()?'Puzzles are checked automatically.':'You score your own questions.'}</p>
    <p class="fine">Save a backup after each night. It includes your writing and assignments up to the last submitted step. Drafts stay in this browser only.</p>
    <div class="actions">${button('backup','Save a backup','primary')}
    ${s.phase==='night'?button('skipHere','Skip this night'):''}</div>
    <hr>${button('erase','Erase this study','danger')}`);
  on('backup',()=>backup(false));
  on('skipHere',skipNight);
  on('erase',()=>{
    sheet('Erase this study?',`<p>This removes all nights from this browser. Downloaded files stay separate. There is no undo. Close this window to keep the study.</p>
    <form id="eraseForm" class="stack"><label>Type ERASE to confirm<input name="confirm" autocomplete="off" required pattern="ERASE"></label><button class="danger" type="submit">Erase permanently</button></form>`);
    $('eraseForm').onsubmit=e=>{e.preventDefault();if(formValues(e.currentTarget).confirm==='ERASE')commit(()=>null);};
  });
}

function backup(restore) {
  if (!crypto.subtle) return sheet('Secure connection needed','<p>Use the HTTPS version of Night Glass for backups.</p>');
  sheet(restore?'Restore a study':'Protect your backup',`
    <p>${restore?'Choose your own Night Glass backup and enter its passphrase. The saved study will be stored on this device.':'Use a private passphrase of at least 12 characters. Keep it separately. We cannot recover it.'}</p>
    <form id="backupForm" class="stack">
    ${restore?'<label>Backup file<input required type="file" name="backup"></label>':''}
    <label>Passphrase<input type="password" name="pass" autocomplete="off" required minlength="12" maxlength="256"></label>
    ${restore?'':'<label>Repeat passphrase<input type="password" name="repeat" autocomplete="off" required></label>'}
    ${next(restore?'Restore here':'Download encrypted backup')}</form>`);
  $('backupForm').onsubmit=async e=>{
    e.preventDefault();
    const form=e.currentTarget, data=formValues(form), submit=form.querySelector('button');
    submit.disabled=true;
    try {
      if (restore) {
        const imported=await unpack(data.backup,data.pass);
        if(!valid(imported)||s) throw Error();
        if(form.isConnected&&modal.open) await commit(()=>imported);
      } else {
        if (data.pass!==data.repeat) { $('problem').textContent='The two passphrases differ.';return; }
        const blob=await pack(s,data.pass);
        if(form.isConnected&&modal.open){
          download('Night-Glass-'+s.i+'-'+s.version+'.nglass',blob);
          modal.close();
        }
      }
    } catch {
      if(form.isConnected) $('problem').textContent=restore?'Could not restore. Check the passphrase and file.':'Backup failed. Please try again.';
    } finally {submit.disabled=false;}
  };
}

function render() {
  if(!s) return home();
  const screens={night:evening,pass:handoff,return:afterHandoff,ritual,sleep,recall,answer,between,sealed,done:results};
  screens[s.phase](trial());
}

// Prevent a second tab or the back/forward cache from reviving a spent
// helper screen, including when a storage event has not yet been delivered.
function fresh() {
  if (rehearsal() || blocked) return true;
  try { if (current(s)) return true; } catch { /* Fail closed. */ }
  modal.close();
  $('guide').close();
  display('<section class="room"><h1>Study updated elsewhere.</h1><p>Reload to continue from the saved step.</p><button id="latest">Reload study</button></section>');
  on('latest',()=>location.reload());
  return false;
}

// Conceal helper information if the tab is put down or sent to the background.
function conceal() {
  stop();
  if (helperOpen) render();
}
on('method',()=>{stop();$('guide').showModal();$('guide').scrollTop=0;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)conceal();else fresh();});
window.addEventListener('pageshow',e=>{if(e.persisted)fresh();});
window.addEventListener('pagehide',conceal);
window.addEventListener('keydown',e=>{if(e.key==='Escape')conceal();});
window.addEventListener('storage',e=>{if(changed(e))fresh();});

try {
  s=read();
  if(s&&!valid(s)) throw Error();
} catch {
  blocked=true;s=null;
}
render();
