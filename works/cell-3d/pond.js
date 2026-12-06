import {species,makeSlide,step,startEncounter,clamp} from './pond-model.js';
const $=s=>document.getElementById(s),cv=$('pond'),ctx=cv.getContext('2d');
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let slide=makeSlide(), selected=0, running=!motionPreference.matches, follow=false,dark=false,last=0,mag=1,focus=50,flow=.2,center={x:0,y:0},map={x:0,y:0,k:1,r:0},dirty=true,shownEvent='';
const descriptions=Object.fromEntries(species.map(s=>[s.id,s]));
const speck=Array.from({length:280},(_,i)=>{const a=i*2.399963,r=Math.sqrt((i+.5)/280)*246;return {x:Math.cos(a)*r,y:Math.sin(a)*r,r:1+(i*7%13)/6,alpha:.12+(i%8)/25};});
function oval(x,y,rx,ry,fill,stroke='#6c594a99',width=1){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(points,stroke,width=1){ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function glass(x,y,r,palette){const g=ctx.createRadialGradient(x-r*.3,y-r*.4,2,x,y,r);g.addColorStop(0,palette[0]);g.addColorStop(.65,palette[1]);g.addColorStop(1,palette[2]);return g;}
const amber=['#fff7c4b8','#d8ac6c66','#6c603a9c'],rose=['#fff3dbb8','#dbb18d55','#8b615e99'],green=['#e7fcacbf','#91ba65aa','#385b3d99'];
function granules(n,rx,ry,tone,phase=0){for(let i=0;i<n;i++){const a=i*2.39996+phase,r=Math.sqrt((i+.5)/n),x=Math.cos(a)*rx*r,y=Math.sin(a)*ry*r;oval(x,y,1.5+(i%5)*.7,1+(i%4)*.6,tone,'#b9b07b44',.5);}}
function bear(t){
 for(let i=0;i<4;i++){const x=34-i*24;for(const side of [-1,1]){ctx.save();ctx.translate(x,side*(20+Math.sin(t*4+i)*2));ctx.rotate(side*(.13+Math.sin(t*4+i)*.24));oval(0,side*10,10,19,glass(0,side*10,21,amber),'#786647ae',1.2);for(let c=-1;c<=1;c++)line([[c*4,side*25],[c*5+1,side*31],[c*5+4,side*27]],'#5a5146cc',1.5);ctx.restore();}}
 oval(-10,0,57,35,glass(-10,0,62,amber),'#9b8b6f',2);for(let i=0;i<4;i++){const x=-47+i*25;oval(x,-1,22,31,glass(x,0,33,['#fff4dc45','#b4ab7240','#71684944']),'#74634b66',1.15);}
 oval(42,-1,23,26,glass(42,0,25,rose),'#635d41aa',1.5);oval(59,0,6,9,'#6d684f88','#fdf6dfaa',1.2);
 line([[53,-2],[41,-2],[29,1]],'#5a554996',2);oval(29,0,10,8,'#b68f6777','#736755b0',1);oval(-13,1,27,15,'#9d80544e','#bba56d88');granules(37,46,22,'#a58a5470');oval(-32,-16,15,5,'#ffffe5aa',null);oval(41,-14,7,3,'#ffffe6ac',null);
}
function rotifer(t){
 const len=31+Math.sin(t*2)*4;
 oval(-9,0,len,19,glass(-9,0,38,rose),'#8f7064',1.5);oval(23,0,12,23,glass(23,0,24,amber),'#81715c',1.2);
 for(const sign of [-1,1]){oval(29,sign*12,10,13,glass(29,sign*12,15,amber),'#a09779',1);for(let i=0;i<18;i++){let a=(i/18)*Math.PI*2;let x=29+Math.cos(a)*9,y=sign*12+Math.sin(a)*12;line([[x,y],[x+Math.cos(a+t*11)*5+Math.cos(a)*5,y+Math.sin(a+t*11)*4+Math.sin(a)*5]],'#615e44a6',.7)}}
 oval(8,0,8,7,'#96745187','#6c5946',1);line([[3,-4],[10,0],[3,4]],'#644b43',1.4);
 oval(-16,1,12,10,'#caa46a77','#9b865e');granules(15,23,12,'#795b4966');
 line([[-36,0],[-48,1],[-56,-3]],'#b19b79',6);line([[-54,-3],[-61,-10]],'#87715d',2);line([[-54,-3],[-64,4]],'#87715d',2);
}
function ciliate(t){
 oval(0,0,34,16,glass(0,0,35,['#e4fff3ad','#b0c8b16a','#526e6299']),'#6e9681',1.4);
 for(let i=0;i<48;i++){let a=i/48*Math.PI*2,x=Math.cos(a)*34,y=Math.sin(a)*16;line([[x,y],[x+Math.cos(a)*3+Math.sin(t*18+i)*3,y+Math.sin(a)*5]],'#698c75cc',.6)}
 oval(-6,0,8,5,'#ad7cbda0','#745b86',.8);oval(18,-2,5,5,'#e9ffe5aa','#789e85');for(let i=0;i<7;i++){const a=i/7*6.28;line([[18+Math.cos(a)*5,-2+Math.sin(a)*5],[18+Math.cos(a)*9,-2+Math.sin(a)*9]],'#bfd7b7',.6)}granules(18,27,11,'#87ad737d');
}
function algae(t){
 for(let i=-3;i<=3;i++){ctx.save();ctx.translate(i*11,Math.sin(i*.55+t*.25)*4);oval(0,0,7,13,glass(0,0,14,green),'#486a3ba8',1);line([[-3,-8],[3,-4],[-3,1],[3,6],[-2,9]],'#4e7c3eaf',2);oval(2,0,2,2,'#d4fabba8',null);ctx.restore();}
}
function drawObject(o,t){ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.a);({bear,rotifer,ciliate,algae})[o.type](t+o.phase);ctx.restore();}
function render(){
 const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h||!ctx)return;
 const dpi=Math.min(devicePixelRatio||1,2);if(cv.width!==Math.round(w*dpi)||cv.height!==Math.round(h*dpi)){cv.width=Math.round(w*dpi);cv.height=Math.round(h*dpi);}
 ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h);
 const r=Math.min(w,h)*.465,k=r/250*mag;map={x:w/2,y:h/2,k,r};
 const item=slide.objects[selected];const target=follow?item:{x:0,y:0};center.x+=(target.x-center.x)*.12;center.y+=(target.y-center.y)*.12;
 const bg=ctx.createRadialGradient(w/2,h/2,r*.15,w/2,h/2,r);bg.addColorStop(0,dark?'#222d31':'#e1ddc7');bg.addColorStop(.85,dark?'#17222a':'#c2bdac');bg.addColorStop(1,dark?'#10151f':'#7e776d');
 ctx.save();ctx.beginPath();ctx.arc(w/2,h/2,r,0,Math.PI*2);ctx.clip();ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 ctx.translate(w/2,h/2);ctx.scale(k,k);ctx.translate(-center.x,-center.y);
 ctx.filter='blur('+Math.abs(focus-50)/50*3.5+'px)';
 for(const p of speck){const drift=Math.sin(slide.time*.5+p.x*.03)*2;oval(p.x+drift,p.y,p.r,p.r*.6,dark?'#94b5a2':'#827e60',null);}
 for(const p of slide.food)oval(p.x,p.y,2.3,2.1,'#81a64dcc','#b3d477',.5);
 // Detritus and moss filaments provide textured context, not a real slide image.
 for(let i=0;i<9;i++){ctx.save();ctx.translate(-210+i*46,190+Math.sin(i)*15);ctx.rotate(Math.sin(i*2)*.9);ctx.globalAlpha=.45;algae(slide.time+i);ctx.restore();}
 for(const o of slide.objects)drawObject(o,slide.time);
 ctx.filter='none';
 if(item){ctx.beginPath();ctx.arc(item.x,item.y,descriptions[item.type].r+8,0,Math.PI*2);ctx.setLineDash([4,6]);ctx.strokeStyle=dark?'#f4d3ee':'#776385';ctx.lineWidth=1.5;ctx.stroke();ctx.setLineDash([]);}
 ctx.restore();ctx.beginPath();ctx.arc(w/2,h/2,r+3,0,Math.PI*2);ctx.strokeStyle='#bca8cf';ctx.lineWidth=2;ctx.stroke();
 ctx.beginPath();ctx.arc(w/2,h/2,r+8,.13,1.08);ctx.strokeStyle='#f8d8ee77';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.arc(w/2,h/2,r+8,3.4,4.95);ctx.stroke();dirty=false;
}
function select(i){selected=i;const s=descriptions[slide.objects[i].type];$('kind').textContent=s.kind;$('name').textContent=s.name;$('latin').textContent=s.latin;$('about').textContent=s.about;$('detail').textContent=s.detail;for(const b of $('species').children)b.setAttribute('aria-pressed',b.dataset.id===s.id);dirty=true;}
for(const s of species){const b=document.createElement('button');b.dataset.id=s.id;b.innerHTML='<i aria-hidden="true">'+s.emoji+'</i>'+s.name;b.onclick=()=>{select(slide.objects.findIndex(o=>o.type===s.id));follow=true;sync();};$('species').append(b);}
function sync(){ $('play').textContent=running?'Ⅱ Pause':'▷ Play';$('play').setAttribute('aria-pressed',running);$('follow').setAttribute('aria-pressed',follow);$('follow').textContent=follow?'◎ Following':'◎ Follow';$('contrast').setAttribute('aria-pressed',dark);$('contrast').textContent=dark?'◐ Bright field':'◐ Dark field';$('encounter').setAttribute('aria-pressed',slide.encounter);$('encounter').textContent=slide.encounter?'■ End encounter':'✦ Start encounter';$('status').textContent=running?'Observing':'Paused';dirty=true;}
$('play').onclick=()=>{running=!running;sync()};$('follow').onclick=()=>{follow=!follow;sync()};$('contrast').onclick=()=>{dark=!dark;sync()};$('reset').onclick=()=>{slide=makeSlide();center={x:0,y:0};follow=false;mag=1;focus=50;flow=.2;$('mag').value=1;$('focus').value=50;$('flow').value=20;updateDials();select(0);shownEvent='';$('event').textContent='Fresh slide · choose a creature and start exploring.';sync()};
function updateDials(){mag=Number($('mag').value);focus=Number($('focus').value);flow=Number($('flow').value)/100;$('magOut').value=mag.toFixed(1)+'×';$('focusOut').value=Math.abs(focus-50)<8?'Sharp':focus<50?'Near':'Far';$('flowOut').value=flow<.1?'Still':flow<.5?'Gentle':'Strong';dirty=true;}
for(const id of ['mag','focus','flow'])$(id).oninput=updateDials;
$('encounter').onclick=()=>{if(slide.encounter){slide.encounter=false;slide.event='Encounter stopped · free observation resumed.';}else{startEncounter(slide);select(0);follow=true;running=!motionPreference.matches;}sync()};
$('food').onclick=()=>{for(let i=0;i<16;i++){let j=slide.food.length,a=j*2.39996;slide.food.push({x:Math.cos(a)*(25+j%130),y:Math.sin(a)*(30+j%110)});}if(slide.food.length>240)slide.food.splice(0,slide.food.length-240);slide.event='Algal particles added · watch the simulated current carry them.';dirty=true;};
cv.addEventListener('pointerdown',e=>{const rect=cv.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;if(Math.hypot(x-map.x,y-map.y)>map.r)return;const wx=(x-map.x)/map.k+center.x,wy=(y-map.y)/map.k+center.y;let best=-1,dist=Infinity;slide.objects.forEach((o,i)=>{let d=Math.hypot(wx-o.x,wy-o.y);if(d<descriptions[o.type].r&&d<dist){best=i;dist=d}});if(best>=0)select(best);});
cv.addEventListener('keydown',e=>{if(['ArrowRight','ArrowLeft','+','-',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowRight'||e.key==='ArrowLeft'){select((selected+(e.key==='ArrowRight'?1:-1)+slide.objects.length)%slide.objects.length);follow=true;sync();}else if(e.key===' '){running=!running;sync();}else{$('mag').value=clamp(mag+(e.key==='+'?.1:-.1),1,3);updateDials();}}});
const key='cymatic-microlab-pond-notes-v1';let notes=[];try{const n=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(n))notes=n.filter(x=>typeof x==='string').slice(0,30)}catch{}
function showNotes(){ $('observations').replaceChildren();for(const n of notes){const li=document.createElement('li');li.textContent=n;$('observations').append(li);}$('count').textContent=notes.length;$('clear').hidden=notes.length===0;}
function persist(){try{localStorage.setItem(key,JSON.stringify(notes));return true}catch{return false}}
$('record').onclick=()=>{notes.unshift(descriptions[slide.objects[selected].type].name+' · '+mag.toFixed(1)+'× · '+(slide.contact?'simulated contact observed':slide.encounter?'pursuit demonstration':'free observation')+' · '+new Date().toLocaleString());notes=notes.slice(0,30);$('saved').textContent=persist()?'♡ Added to your local slide notebook.':'Saved for this session only (browser storage unavailable).';showNotes();};
$('clear').onclick=()=>{if(confirm('Clear your saved slide observations on this device?')){notes=[];$('saved').textContent=persist()?'Notebook cleared.':'Session cleared; saved storage could not be updated.';showNotes();}};
function tick(now){const dt=last?Math.max(0,Math.min((now-last)/1000,.05)):0;last=now;if(running&&!document.hidden){step(slide,dt,flow);dirty=true;}if(slide.event&&shownEvent!==slide.event){shownEvent=slide.event;$('event').textContent=slide.event;sync();}if(dirty||Math.hypot((follow?slide.objects[selected].x:0)-center.x,(follow?slide.objects[selected].y:0)-center.y)>.3)render();requestAnimationFrame(tick);}
motionPreference.addEventListener?.('change',e=>{if(e.matches){running=false;sync();}});
document.addEventListener('visibilitychange',()=>{last=0;});
window.addEventListener('resize',()=>dirty=true);select(0);showNotes();sync();if(ctx)requestAnimationFrame(tick);else $('event').textContent='Canvas is unavailable; the specimen notes still work.';
