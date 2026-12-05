const lessons = [
  {
    "id": "measure",
    "lane": "01 · Foundations",
    "name": "Measure the unreachable",
    "icon": "◈",
    "ch": "I_05",
    "ref": "Time and Distance",
    "intro": "Hold a thumb in front of your face and close one eye, then the other. Your thumb seems to jump against the wall. A nearby object jumps more than a distant one. That apparent shift is called parallax.",
    "prompt": "Move the star twice as far away. What happens to its apparent jump between the two viewpoints?",
    "predict": [
      "It gets bigger",
      "It gets smaller",
      "It stays the same"
    ],
    "expected": 1,
    "variable": "Distance to star",
    "unit": " model units",
    "min": 20,
    "max": 100,
    "step": 5,
    "pair": [
      25,
      50
    ],
    "result": "Apparent shift",
    "scale": 30,
    "why": "The two viewpoints are the same distance apart in both trials. From farther away, their lines of sight have a smaller angle between them.",
    "limit": "Two viewpoints are 10 units apart. The readout is the angle they make at the star, not a measured distance in space.",
    "quiz": "With a nearby street sign in front of a faraway hill, which appears to jump more if you look from two different places?",
    "opts": [
      "The sign",
      "The hill",
      "Both jump equally"
    ],
    "ok": 0,
    "feedback": [
      "Yes. The nearer sign shifts more.",
      "Try the smaller star distance. The closer target shows a larger shift.",
      "Equal shifts would suggest equal distances in this simple setup."
    ],
    "teach": "Explain to a friend how two viewpoints can tell you which object is closer.",
    "words": [
      "two viewpoints",
      "larger shift for a nearer object"
    ]
  },
  {
    "id": "motion",
    "lane": "02 · Motion",
    "name": "Same shove, different cart",
    "icon": "↗",
    "ch": "I_09",
    "ref": "Newton’s Laws of Dynamics",
    "intro": "A shopping cart is harder to get moving when it’s full. With the same push, the heavier cart gains less speed each second. That change in speed is acceleration.",
    "prompt": "Give a 4 kg cart the same push as a 2 kg cart. How does its acceleration compare?",
    "predict": [
      "Half as much",
      "Twice as much",
      "The same"
    ],
    "expected": 0,
    "variable": "Cart mass",
    "unit": " kg",
    "min": 1,
    "max": 10,
    "step": 1,
    "pair": [
      2,
      4
    ],
    "result": "Acceleration",
    "scale": 12,
    "why": "The push stays at 12 newtons. Stretch that same push across twice the mass, and the acceleration halves.",
    "limit": "Flat track, constant push and no friction. The visual shows the position after one second from rest.",
    "quiz": "If two carts weigh the same but you double the push on one, what changes?",
    "opts": [
      "It takes twice as long to speed up",
      "Its acceleration doubles",
      "Its acceleration stays fixed"
    ],
    "ok": 1,
    "feedback": [
      "A stronger net push increases acceleration, so think faster, not slower.",
      "Yes. With mass fixed, double the net push gives double the acceleration.",
      "Same mass isn’t enough to give equal acceleration if the pushes differ."
    ],
    "teach": "Explain why mass and push matter separately, using a cart or a bicycle.",
    "words": [
      "same push",
      "heavier cart speeds up more slowly"
    ]
  },
  {
    "id": "energy",
    "lane": "03 · Energy",
    "name": "Find the missing energy",
    "icon": "✧",
    "ch": "I_04",
    "ref": "Conservation of Energy",
    "intro": "A rolling ball can end up slower than you expect. That doesn’t mean energy vanished. Some of the energy moved into the wheel, track or air as warming.",
    "prompt": "Make the track rougher. With the same starting energy, what happens to the final motion energy?",
    "predict": [
      "It increases",
      "It stays the same",
      "It decreases"
    ],
    "expected": 2,
    "variable": "Energy transferred to warming",
    "unit": " J",
    "min": 0,
    "max": 90,
    "step": 5,
    "pair": [
      10,
      50
    ],
    "result": "Motion energy at bottom",
    "scale": 100,
    "why": "Both trials start with 100 joules. The rougher run turns more of that budget into warming and leaves less for motion. The total is still 100.",
    "limit": "A toy energy ledger. It treats motion and warming as the only destinations and sets the height energy at the bottom to zero.",
    "quiz": "Bike brakes warm up as you slow down. Where did some of the energy of motion go?",
    "opts": [
      "It stopped existing",
      "Into warming the brakes and surroundings",
      "Into creating new matter"
    ],
    "ok": 1,
    "feedback": [
      "Look at the total. Slowing down changes where the energy is, not whether it exists.",
      "Yes. Braking transfers energy from motion into warming.",
      "Ordinary braking does not require a measurable conversion into new matter."
    ],
    "teach": "Tell the story of a moving ball from the top of a ramp to the bottom. Account for the warmth as well as the motion.",
    "words": [
      "energy changes form",
      "count everything in the system"
    ]
  },
  {
    "id": "gravity",
    "lane": "04 · Gravity",
    "name": "Turn down a planet’s pull",
    "icon": "●",
    "ch": "I_07",
    "ref": "The Theory of Gravitation",
    "intro": "Move away from a planet and its pull drops quickly. Distance is measured from the planet’s center, not from the ground beneath you.",
    "prompt": "Double the distance from a planet’s center. How much of the original pull remains?",
    "predict": [
      "Half",
      "A quarter",
      "None"
    ],
    "expected": 1,
    "variable": "Distance from center",
    "unit": " radii",
    "min": 1,
    "max": 5,
    "step": 0.25,
    "pair": [
      1,
      2
    ],
    "result": "Pull relative to the surface",
    "scale": 100,
    "why": "At twice the distance the pull is one quarter, because the distance factor is squared: 2 times 2 makes 4.",
    "limit": "A spherical non-rotating planet, with no atmosphere or other bodies. We aren’t simulating an orbit.",
    "quiz": "At three times the distance from the center, how much surface gravity remains?",
    "opts": [
      "One third",
      "Three times as much",
      "One ninth"
    ],
    "ok": 2,
    "feedback": [
      "That would be true if distance weren’t squared. Try setting three radii.",
      "Going farther away weakens gravity.",
      "Yes. Three times three gives nine."
    ],
    "teach": "Explain why doubling the distance does more than merely halve the pull.",
    "words": [
      "distance from the center",
      "distance factor squared"
    ]
  },
  {
    "id": "wave",
    "lane": "05 · Waves",
    "name": "Make two waves disappear",
    "icon": "∿",
    "ch": "I_50",
    "ref": "Harmonics",
    "intro": "At one spot, two waves can reinforce each other or cancel. A crest plus a crest makes a taller crest. A crest plus an equal trough adds to zero.",
    "prompt": "Shift one of two identical waves by half a cycle. What happens when you add them?",
    "predict": [
      "They cancel",
      "The result doubles",
      "One wave gets twice as fast"
    ],
    "expected": 0,
    "variable": "Offset between waves",
    "unit": "°",
    "min": 0,
    "max": 360,
    "step": 15,
    "pair": [
      0,
      180
    ],
    "result": "Size of the combined wave",
    "scale": 2,
    "why": "At a half-cycle offset, every crest lines up with a trough. Equal and opposite displacements cancel when added.",
    "limit": "Two equal sine waves at one frequency. Cancellation at a location doesn’t mean the waves vanish everywhere or energy is destroyed.",
    "quiz": "One crest is +2 cm and the other wave is at a trough of −1 cm. What is the combined height there?",
    "opts": [
      "0 cm",
      "1 cm above",
      "3 cm above"
    ],
    "ok": 1,
    "feedback": [
      "Only equal and opposite displacements cancel completely.",
      "Yes. Add +2 and −1 to get +1.",
      "The trough is negative. Add the signed heights."
    ],
    "teach": "Show with your hands how two equally sized waves can add to zero without the sources switching off.",
    "words": [
      "crest meets trough",
      "add signed heights"
    ]
  },
  {
    "id": "heat",
    "lane": "06 · Heat",
    "name": "Watch the invisible jostling",
    "icon": "⁙",
    "ch": "I_39",
    "ref": "The Kinetic Theory of Gases",
    "intro": "Imagine a container full of flying particles. When a simple gas gets hotter, its particles have more motion energy on average. Individual particles still move at different speeds.",
    "prompt": "Warm the same gas in a sealed rigid box. What happens to the typical particle speed?",
    "predict": [
      "It increases",
      "It decreases",
      "It stays fixed"
    ],
    "expected": 0,
    "variable": "Temperature",
    "unit": " K",
    "min": 100,
    "max": 650,
    "step": 25,
    "pair": [
      200,
      450
    ],
    "result": "Typical speed relative to 300 K",
    "scale": 150,
    "why": "Heating raises the average motion energy. Typical speed rises, but more slowly than temperature: it scales with the square root of temperature measured from absolute zero.",
    "limit": "Same kind of gas, treated as ideal. The meter is a typical speed, not the speed of every molecule. K is kelvin, an absolute temperature scale.",
    "quiz": "Two samples of the same gas have different temperatures. Is every particle in the hotter sample faster than every particle in the cooler one?",
    "opts": [
      "Yes, without exception",
      "Only if the boxes are the same size",
      "No, the hotter sample is faster on average"
    ],
    "ok": 2,
    "feedback": [
      "The average changes, not every particle’s position in the speed range.",
      "Container size does not make every particle’s speed identical.",
      "Yes. Hotter and cooler samples can have overlapping speeds."
    ],
    "teach": "Explain what gets faster on average when air warms up, and what ‘on average’ leaves room for.",
    "words": [
      "particle motion",
      "different speeds in either sample"
    ]
  },
  {
    "id": "circuit",
    "lane": "07 · Electricity",
    "name": "Give current a narrower path",
    "icon": "◇",
    "ch": "I_25",
    "ref": "Linear Systems and Review · Electrical circuits",
    "intro": "A battery supplies a push for electric charge, called voltage. Resistance makes it harder for charge to flow. With the same battery, a larger resistance means a smaller current.",
    "prompt": "Keep a 6 volt battery and double the resistance. What happens to the flow of charge?",
    "predict": [
      "It halves",
      "It doubles",
      "It does not change"
    ],
    "expected": 0,
    "variable": "Resistance",
    "unit": " Ω",
    "min": 2,
    "max": 12,
    "step": 1,
    "pair": [
      3,
      6
    ],
    "result": "Current",
    "scale": 3,
    "why": "Current is voltage divided by resistance in this model. Twice the resistance with the same voltage gives half the current.",
    "limit": "An ideal battery and resistor only. Ω means ohms. This is a virtual model, not wiring instructions.",
    "quiz": "Can a battery push a steady current around this loop if a switch opens a gap in the wire?",
    "opts": [
      "Yes, the current stays the same",
      "No, the loop is broken",
      "Yes, and it doubles"
    ],
    "ok": 1,
    "feedback": [
      "Steady current in this simple model needs a complete path.",
      "Yes. The broken loop stops a steady current.",
      "A gap does not make more current flow through this simple circuit."
    ],
    "teach": "Explain the separate jobs of the battery, resistor, and complete loop.",
    "words": [
      "battery supplies voltage",
      "resistance limits flow",
      "complete path"
    ]
  },
  {
    "id": "induct",
    "lane": "08 · Fields",
    "name": "Make a pulse without a battery",
    "icon": "↔",
    "ch": "II_17",
    "ref": "The Laws of Induction",
    "intro": "Move a magnet toward a coil of wire and a meter can twitch. Hold the magnet still and the twitch goes away. The effect comes from the changing magnetic field through the coil, not just having a magnet nearby.",
    "prompt": "Compare a magnet held still by a coil with one swept past it. When is a voltage induced?",
    "predict": [
      "Only while the field through the coil changes",
      "Whenever the magnet is nearby",
      "Only while the magnet is still"
    ],
    "expected": 0,
    "variable": "Magnet speed and direction",
    "unit": " model units/s",
    "min": -5,
    "max": 5,
    "step": 1,
    "pair": [
      0,
      4
    ],
    "result": "Induced voltage (model)",
    "scale": 5,
    "why": "A resting magnet can make a steady field. Moving it changes how much field passes through the coil. Reverse the movement and the voltage flips sign in this setup.",
    "limit": "A local, simplified model: the change is proportional to speed around a fixed point near the coil. Real signals depend on geometry and position.",
    "quiz": "The same magnet moves back the other way through the same part of the coil. What reverses?",
    "opts": [
      "Earth’s magnetic field",
      "The coil’s induced voltage",
      "The magnet’s north pole"
    ],
    "ok": 1,
    "feedback": [
      "Our setup is changing the field through a local coil, not Earth’s field.",
      "Yes. The change through the coil has the opposite sign.",
      "The magnet’s poles stay the same. The direction of motion changes."
    ],
    "teach": "Explain why a magnet sitting beside a coil is not a continuing source of induced voltage.",
    "words": [
      "field through the coil has to change",
      "stationary is not the same as zero magnetic field"
    ]
  },
  {
    "id": "relativity",
    "lane": "09 · Spacetime",
    "name": "Compare two clocks",
    "icon": "◷",
    "ch": "I_15",
    "ref": "The Special Theory of Relativity",
    "intro": "Clocks do not all accumulate the same elapsed time between measurements in one reference frame. From the lab’s frame, a clock moving quickly through it ticks off less time than the lab clocks over the same lab interval.",
    "prompt": "In 10 seconds measured by the lab, which clock accumulates less time: stationary or moving at 80% of light speed?",
    "predict": [
      "The moving clock",
      "The stationary clock",
      "Both accumulate the same time"
    ],
    "expected": 0,
    "variable": "Speed as a percentage of light speed",
    "unit": "%",
    "min": 0,
    "max": 95,
    "step": 5,
    "pair": [
      0,
      80
    ],
    "result": "Seconds on the moving clock",
    "scale": 10,
    "why": "For 10 seconds in the lab frame at 80% of light speed, the moving clock accumulates 6 seconds. Everyday speeds make the effect tiny, not zero.",
    "limit": "A constant-velocity clock, compared over a lab-frame interval. This is not about visual delays or a round trip.",
    "quiz": "At road-trip speeds, would the effect make a wristwatch noticeably slow compared with a roadside clock?",
    "opts": [
      "Yes, by minutes each hour",
      "No. The effect is real but far too small to notice",
      "No. The rule begins only at half the speed of light"
    ],
    "ok": 1,
    "feedback": [
      "Try a speed very close to zero; the modeled difference nearly vanishes.",
      "Yes. Compare normal driving speeds with the speed of light.",
      "There’s no threshold. At common speeds the difference is just tiny."
    ],
    "teach": "Explain what the lab measures without saying the traveler feels time run slower.",
    "words": [
      "compared in the lab frame",
      "the moving clock still ticks normally for its traveler"
    ]
  },
  {
    "id": "quantum",
    "lane": "10 · Quantum",
    "name": "Build a pattern one dot at a time",
    "icon": "⋮",
    "ch": "III_01",
    "ref": "Quantum Behavior",
    "intro": "In a double-slit experiment, electrons arrive as individual dots. Many dots can build alternating bands when both paths are open and nothing records which slit each electron used.",
    "prompt": "Open both identical slits and leave the path unrecorded. After many hits, what should the pattern look like?",
    "predict": [
      "Two plain piles only",
      "Alternating dense and sparse bands",
      "All the electrons arrive at one exact point"
    ],
    "expected": 1,
    "variable": "Open slits",
    "unit": "",
    "min": 1,
    "max": 2,
    "step": 1,
    "pair": [
      1,
      2
    ],
    "result": "Visible pattern",
    "scale": 1,
    "why": "Each detection is one dot. The two alternatives contribute probability amplitudes that can reinforce or cancel; the fringes emerge only after many hits.",
    "limit": "Simplified equal slits and an ideal detector. One slit still makes a broad diffraction pattern; two unrecorded paths give fringes within that envelope. The dots are simulated.",
    "quiz": "If the experiment reliably records which slit each electron used, what happens to the original two-slit fringes?",
    "opts": [
      "They disappear",
      "They become twice as bright",
      "They turn into a single precise dot"
    ],
    "ok": 0,
    "feedback": [
      "Yes. Reliable path information removes the interference between paths in this setup.",
      "Path recording does not strengthen the original fringes.",
      "Many detections still spread across the screen even without interference."
    ],
    "teach": "Explain the difference between what one electron leaves and what hundreds of electrons reveal.",
    "words": [
      "individual dots",
      "pattern after many hits",
      "no which-path record"
    ]
  }
];

const $=s=>document.querySelector(s);
const key='cymatic-feynman-studio-v1';
const startNotes=()=>({done:{},notes:{},last:'measure'});
let data=startNotes(), saved=true;
try{const v=JSON.parse(localStorage.getItem(key)||'null');if(v&&typeof v==='object'){data={done:v.done||{},notes:v.notes||{},last:v.last};}}catch{saved=false;}
function save(){try{localStorage.setItem(key,JSON.stringify(data));}catch{saved=false;}if(!saved)$('#storage').textContent='Storage is unavailable. Progress lasts until you close this page.';}
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const idx=x=>lessons.findIndex(l=>l.id===x);
let current=Math.max(0,idx(location.hash.slice(1))>=0?idx(location.hash.slice(1)):idx(data.last));
let review=null;
function stats(){
  const n=lessons.filter(x=>data.done[x.id]).length;
  $('#count').textContent=n+' / '+lessons.length+' practiced';
  $('#progress').value=n;
  $('#stations').innerHTML='<span class="caps">Choose a station</span>'+lessons.map((l,i)=>'<button type="button" data-station="'+i+'" aria-pressed="'+(!review&&i===current)+'"><span aria-hidden="true">'+l.icon+'</span><span>'+esc(l.lane)+'</span><span class="tag" aria-label="'+(data.done[l.id]?'Practiced':'Not yet practiced')+'">'+(data.done[l.id]?'✓':'')+'</span></button>').join('');
  $('#review').setAttribute('aria-pressed',String(!!review));
}
function writeAnchor(){history.replaceState(null,'','#'+lessons[current].id);}
function read(l,v){
  switch(l.id){
  case 'measure': return [2*Math.atan(5/v)*180/Math.PI,'°'];
  case 'motion': return [12/v,' m/s²'];
  case 'energy': return [100-v,' J'];
  case 'gravity': return [100/(v*v),'%'];
  case 'wave': return [2*Math.abs(Math.cos(v*Math.PI/360)),' relative units'];
  case 'heat': return [100*Math.sqrt(v/300),'%'];
  case 'circuit':return [6/v,' A'];
  case 'induct':return [v*.8,' V'];
  case 'relativity':return [10*Math.sqrt(1-(v/100)**2),' s'];
  default:return [0,''];
  }
}
const num=n=>Number(n.toFixed(2));
const size=(l,v)=>v+l.unit;
const word=(l,v)=>l.id==='quantum'?(v===1?'One broad band':'Alternating bands'):num(read(l,v)[0])+read(l,v)[1];
const M='#c1efd8',P='#f0b7e5',G='#ffe2a6',F='#77628b',W='#f9edf6';
function picture(l,v,dots=0){
  const id=l.id,r=read(l,v)[0];
  const line=(x,y,a,b,c=F,w=2)=>'<line x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+b+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round"/>';
  const rect=(x,y,w,h,c=F,rad=5)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+rad+'"/>';
  const cir=(x,y,s,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+s+'" fill="'+c+'"/>';
  const label=(x,y,t,c=W)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" font-size="10" font-family="system-ui,sans-serif">'+esc(t)+'</text>';
  const curve=(fn,c,w=2)=>'<polyline points="'+Array.from({length:121},(_,i)=>(18+i*2.7)+','+fn(i/120)).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'"/>';
  let s='';
  if(id==='measure'){
    const y=118-(v/100)*100;
    s=line(134,126,180,y,P)+line(226,126,180,y,M)+line(134,126,226,126)+cir(134,126,5,P)+cir(226,126,5,M)+cir(180,y,6,G)+label(198,y+3,'star')+label(80,147,'fixed viewpoints');
  }else if(id==='motion'){
    let x=30+(r/12)*247;s=line(18,116,340,116)+line(29,64,x+38,64,M)+rect(x,80,45,24,v>=4?P:M)+cir(x+9,109,6,G)+cir(x+35,109,6,G)+label(24,138,'START')+label(24,52,'Distance after 1 second')+label(x+4,96,v+' kg','#251c35');
  }else if(id==='energy'){
    s=label(20,35,'100 J at the start')+rect(20,45,320,14,P)+label(20,88,'At the bottom')+rect(20,98,320,14,G)+rect(20,98,3.2*r,14,M)+label(20,134,r+' J motion',M)+label(185,134,v+' J warming',G);
  }else if(id==='gravity'){
    const x=73+50*v;s=cir(73,83,43,P)+cir(x,83,8,M)+line(x,101,x-Math.max(2,r*.42),101,G,4)+label(21,144,'Arrow length = pull')+label(24,25,'Planet')+label(Math.min(x-17,302),65,'object');
  }else if(id==='wave'){
    const z=v*Math.PI/180,k=x=>4*Math.PI*x;
    s=line(18,43,342,43)+line(18,104,342,104)+curve(x=>43+16*Math.sin(k(x)),P)+curve(x=>43+16*Math.sin(k(x)+z),G)+curve(x=>104+16*(Math.sin(k(x))+Math.sin(k(x)+z)),M,3)+label(20,18,'Two input waves')+label(20,151,'Their sum',M);
  }else if(id==='heat'){
    s=rect(12,15,336,125,'#2a2136',8);
    for(let i=0;i<17;i++){const x=36+(i*47)%275,y=37+(i*31)%72,d=.26*r*(.2+(i%5)*.17),a=i*2.4;s+=line(x,y,x+Math.cos(a)*d,y+Math.sin(a)*d,P)+cir(x,y,3.5,i%2===0?M:G);}
    s+=label(19,154,'Longer tails point in the direction of faster motion');
  }else if(id==='circuit'){
    s='<path d="M63 72V35H139l8 -10 12 21 12 -21 12 21 12 -21 10 10H299V123H63V91" fill="none" stroke="'+M+'" stroke-width="3"/>'+line(47,72,79,72,G,4)+line(54,91,72,91,G,4)+label(19,113,'6 V')+label(142,61,v+' Ω resistor')+label(116,105,num(r)+' A around loop',M);
  }else if(id==='induct'){
    s=rect(32,64,79,32,P)+rect(71,64,40,32,G)+label(44,84,'N','#251c35')+label(83,84,'S','#251c35');
    if(v!==0)s+=line(v>0?39:108,48,v>0?108:39,48,M,Math.abs(v)+1)+label(32,33,v>0?'toward coil →':'← away from coil',M);
    else s+=label(36,43,'held still');
    for(let i=0;i<6;i++)s+='<ellipse cx="'+(156+i*10)+'" cy="80" rx="12" ry="29" fill="none" stroke="'+M+'" stroke-width="2"/>';
    s+=line(278,80,334,80)+line(306,70,306,92)+cir(306+r*6,80,5,G)+label(274,110,'−     0     +')+label(278,58,'meter');
  }else if(id==='relativity'){
    s=label(23,27,'Lab time: 10 s')+rect(23,40,305,14,P)+label(23,90,'Moving clock: '+num(r)+' s')+rect(23,103,30.5*r,14,M)+label(23,145,'Same lab-frame interval');
  }else{
    s=rect(14,23,332,116,'#282135')+label(19,17,'Detector hits · '+dots);
    let state=173;
    const rnd=()=>{state=(state*16807)%2147483647;return state/2147483647;};
    function intensity(x){const k=x*2.45,si=Math.abs(k)<.001?1:Math.sin(k)/k;return si*si*(v===2?Math.cos(x*11)**2:1);}
    if(!dots)s+=label(85,85,'Collect hits to build a pattern',M);
    for(let i=0;i<dots;i++){let px,p;do{px=rnd()*2-1;p=rnd();}while(p>intensity(px));s+=cir(180+px*159,29+rnd()*104,1.38,i%4===0?P:M);}
  }
  return '<svg viewBox="0 0 360 160" aria-hidden="true">'+s+'</svg>';
}
function choices(opts,name){return '<div class="choices">'+opts.map((x,i)=>'<label class="choice"><input type="radio" name="'+name+'" value="'+i+'"><span>'+esc(x)+'</span></label>').join('')+'</div>';}
const go=id=>document.getElementById(id);
function focus(id){go(id)?.focus();}
function show(i,move=false){
  review=null;current=i;const l=lessons[i];data.last=l.id;writeAnchor();save();stats();
  let tested=false,practice=false,tries=0,dots=0,selected=l.pair[1];
  const first=' <span class="muted">('+esc(size(l,l.pair[0]))+')</span>',second=' <span class="muted">('+esc(size(l,l.pair[1]))+')</span>';
  const slot=n=>'<div class="result"><p class="caps">Trial '+(n?'B':'A')+'</p><p>'+esc(l.variable)+(n?second:first)+'</p><strong>'+esc(word(l,l.pair[n]))+'</strong>'+(l.id==='quantum'?'<div class="visual">'+picture(l,l.pair[n],300)+'</div>':'<span class="signal" aria-hidden="true"><i style="width:'+Math.min(100,Math.abs(read(l,l.pair[n])[0])/l.scale*100)+'%"></i></span>')+'</div>';
  $('#lesson').innerHTML='<p class="caps">'+esc(l.lane)+'</p><h2 id="title" tabindex="-1">'+esc(l.name)+'</h2><p>'+esc(l.intro)+'</p>'+
    '<section class="stage"><p class="caps">01 / Predict</p><form id="predict"><fieldset><legend>'+esc(l.prompt)+'</legend>'+choices(l.predict,'guess')+'</fieldset><button class="main-btn" id="run" disabled>Run the two trials</button></form><p id="predictionNote" class="note" role="status"></p></section>'+
    '<section class="stage" id="do" hidden><h3 id="testTitle" tabindex="-1">02 / Try it</h3><p class="micro">Same setup, one thing changed.</p><div class="pair">'+slot(0)+slot(1)+'</div><p>'+esc(l.why)+'</p><div class="try-it"><label for="slider">'+esc(l.variable)+'</label><input id="slider" type="range" min="'+l.min+'" max="'+l.max+'" step="'+l.step+'" value="'+selected+'"><p id="knob" class="micro"></p><div class="visual" id="visual"></div><output id="readout" for="slider"></output>'+(l.id==='quantum'?'<div class="controls"><button type="button" id="dots">Collect 40 more hits</button><button type="button" id="clearDots">Clear detector</button></div>':'')+'</div><details><summary>What this model leaves out</summary><p>'+esc(l.limit)+'</p></details></section>'+
    '<section class="stage" id="apply" hidden><h3>03 / Try a new example</h3><form id="quiz"><fieldset><legend>'+esc(l.quiz)+'</legend>'+choices(l.opts,'answer')+'</fieldset><button id="check" disabled>Check my answer</button></form><p id="feedback" class="note" role="status"></p></section>'+
    '<section class="stage" id="teach" hidden><h3>04 / Teach it back</h3><label for="explain">'+esc(l.teach)+'</label><textarea id="explain" maxlength="1800" placeholder="I’d explain it like this…"></textarea><details><summary>Compare with the key ideas</summary><ul>'+l.words.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></details><label class="check"><input type="checkbox" id="verify">I compared my explanation with the key ideas.</label><div class="controls"><button type="button" class="main-btn" id="complete" disabled>Save as practiced</button><button type="button" id="next" hidden>'+(i===lessons.length-1?'Open quick review':'Next station →')+'</button></div><p class="micro">The question has a checked answer. Your written explanation is self-checked, not graded by the studio.</p><p id="written" class="note" role="status"></p></section>'+
    '<p class="end micro">Go deeper: <a href="https://www.feynmanlectures.caltech.edu/'+l.ch+'.html">Caltech · '+esc(l.ref)+' ↗</a></p>';
  if(move)focus('title');
  go('explain').value=typeof data.notes[l.id]==='string'?data.notes[l.id]:'';
  const paint=()=>{go('knob').textContent=size(l,selected);go('slider').setAttribute('aria-valuetext',size(l,selected));go('visual').innerHTML=picture(l,selected,dots);go('readout').textContent=l.id==='quantum'?(dots===0?'No hits yet':dots+' hits · '+(dots<120?'keep collecting to see the pattern':word(l,selected))):l.result+': '+word(l,selected);};
  go('predict').onchange=()=>{if(!tested)go('run').disabled=false;};
  go('predict').onsubmit=e=>{e.preventDefault();const guess=new FormData(e.currentTarget).get('guess');if(guess===null||tested)return;tested=true;go('predictionNote').textContent=Number(guess)===l.expected?'Your prediction matched the model. Now see how far it holds.':'The model disagreed with your prediction. Compare the two trials to see why.';go('run').disabled=true;e.currentTarget.querySelector('fieldset').disabled=true;go('do').hidden=false;go('apply').hidden=false;paint();focus('testTitle');};
  go('slider').oninput=e=>{selected=Number(e.target.value);dots=0;paint();};
  if(l.id==='quantum'){go('dots').onclick=()=>{dots=Math.min(600,dots+40);paint();go('dots').disabled=dots===600;};go('clearDots').onclick=()=>{dots=0;paint();go('dots').disabled=false;};go('slider').oninput=e=>{selected=Number(e.target.value);dots=0;paint();go('dots').disabled=false;};}
  go('quiz').onchange=()=>{if(!practice)go('check').disabled=false;};
  go('quiz').onsubmit=e=>{e.preventDefault();const a=new FormData(e.currentTarget).get('answer');if(a===null||practice)return;const n=Number(a);tries++;go('feedback').textContent=l.feedback[n]+(n===l.ok?'':' Change your answer and try again.');if(n===l.ok){practice=true;go('teach').hidden=false;go('check').disabled=true;e.currentTarget.querySelector('fieldset').disabled=true;}};
  const ready=()=>{go('complete').disabled=!practice||!go('verify').checked||go('explain').value.trim().length<10;};
  go('explain').oninput=ready;go('verify').onchange=ready;
  go('complete').onclick=()=>{if(go('complete').disabled)return;data.done[l.id]={time:Date.now(),tries};data.notes[l.id]=go('explain').value.trim();save();stats();go('written').textContent=saved?'Saved to your notebook.':'Marked for this session only.';go('next').hidden=false;};
  go('next').onclick=()=>i<lessons.length-1?show(i+1,true):startReview();
}
function startReview(){
  const practiced=lessons.filter(l=>data.done[l.id]);
  review={at:0,right:0,list:practiced.sort((a,b)=>(data.done[a.id].time||0)-(data.done[b.id].time||0))};stats();drawReview();
}
function drawReview(){
  const r=review,l=r.list[r.at];
  if(!l){$('#lesson').innerHTML='<p class="caps">Notebook / quick review</p><h2 id="title" tabindex="-1">'+(r.list.length?'Review complete':'Nothing to review yet')+'</h2><p>'+(r.list.length?'Correct on the first try: '+r.right+' of '+r.list.length+'. Revisit a station if an explanation feels shaky.':'Practice at least one station, then come back here to answer from memory.')+'</p><button type="button" id="backLesson">Back to last station</button>';go('backLesson').onclick=()=>show(current,true);focus('title');return;}
  const q=(r.at+1)+' / '+r.list.length;let locked=false;
  const order=l.opts.map((_,i)=>(i+1)%l.opts.length);
  $('#lesson').innerHTML='<p class="caps">Notebook / quick review '+q+'</p><h2 id="title" tabindex="-1">'+esc(l.name)+'</h2><p>Answer from memory. Your saved explanation is hidden until you check.</p><form id="recall"><fieldset><legend>'+esc(l.quiz)+'</legend>'+choices(order.map(n=>l.opts[n]),'recall')+'</fieldset><button class="main-btn" id="reviewCheck" disabled>Check recall</button></form><p class="note" id="recallFeedback" role="status"></p><div id="compare" hidden><h3>What you wrote</h3><p id="memory"></p><button type="button" id="reviewNext">Continue review →</button></div>';
  focus('title');go('recall').onchange=()=>{if(!locked)go('reviewCheck').disabled=false;};
  go('recall').onsubmit=e=>{e.preventDefault();if(locked)return;const a=new FormData(e.currentTarget).get('recall');if(a===null)return;locked=true;const n=order[Number(a)];if(n===l.ok)r.right++;go('recallFeedback').textContent=l.feedback[n]+(n===l.ok?'':' Best answer: '+l.opts[l.ok]+'.');go('reviewCheck').disabled=true;e.currentTarget.querySelector('fieldset').disabled=true;go('compare').hidden=false;go('memory').textContent=data.notes[l.id]??'';};
  go('reviewNext').onclick=()=>{r.at++;drawReview();};
}
$('#stations').onclick=e=>{const b=e.target.closest('button[data-station]');if(b)show(Number(b.dataset.station),true);};
$('#review').onclick=()=>review?show(current,true):startReview();
addEventListener('hashchange',()=>{const i=idx(location.hash.slice(1));if(i>=0&&i!==current)show(i,true);});
show(current);
