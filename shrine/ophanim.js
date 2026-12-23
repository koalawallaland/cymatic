(()=>{
const host=document.getElementById('ophanim');
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>
*{box-sizing:border-box} :host{display:block;scroll-margin-top:12px;margin:34px 0}
section{display:grid;grid-template-columns:1.3fr 1fr;align-items:center;background:radial-gradient(ellipse at 30% 50%,#492336,transparent 55%),#140e19;border:1px solid #774357;border-radius:26px;overflow:hidden;color:#fae6dc;font:16px/1.5 system-ui}
canvas{width:100%;display:block;aspect-ratio:1.12}div{padding:30px 10% 30px 0;min-width:0}
small,label,button{font:12px/1.5 monospace;letter-spacing:.075em;text-transform:uppercase;color:#ffca95}
h2{font:normal clamp(27px,3.4vw,44px)/1.1 Georgia;margin:12px 0;letter-spacing:-.04em}i,a{color:#ffb3cb}a{text-underline-offset:4px}p{margin:14px 0}
form,footer{display:flex;gap:8px;flex-wrap:wrap}input,button{border:1px solid #9e6879;border-radius:23px;padding:12px 16px;background:#241525;color:#fff0e3}input{font:16px system-ui;flex:1;min-width:110px;width:100%}button{cursor:pointer}button:hover{border-color:#ffcf92}form button{background:#ffd499;color:#281525}label{width:100%}output{display:block;margin:12px 0;font:14px/1.5 Georgia;color:#ffd398}.note{font-size:13px;color:#d9b9c3}
@media(max-width:760px){section{display:block;background-position:center top}canvas{max-width:440px;margin:auto}div{padding:0 20px 24px}h2{margin:6px 0}p{margin:9px 0}}
</style>
<section aria-label="Interactive ophanim"><canvas role="img" aria-label="A sleeping eye surrounded by three faint wheels"></canvas>
<div><small>✦　Ophanim　/　A word offering</small><h2>BE NOT AFRAID<i>.exe</i></h2>
<p>What do you wish someone would remember? Each word builds a wheel. At three, six and nine words, more eyes open.</p>
<form autocomplete="off"><label for="wish">A word or a sentence</label><input maxlength="180" id="wish" spellcheck="false" autocomplete="off" placeholder="I was here" required><button>Offer</button></form>
<output aria-live="polite">The eye is sleeping.</output>
<footer><button id="pause">Pause</button><button id="clear">Release</button></footer>
<p class="note">Only the last 24 words stay on these wheels. Nothing is sent or saved by the shrine. Release clears them all.</p>
<a href="../blog/be-not-afraid/">Read the journal entry ↗</a></div></section>`;
const $=s=>root.querySelector(s),cv=$('canvas'),c=cv.getContext('2d'),field=$('input'),tau=2*Math.PI;
let words=[],time=0,last=0,visible=false,frame=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,fade=0;
const gold='#ffd398',rose='#ffabc4',mint='#a5f7db';
function oval(x,y,w,h,color,fill=false){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.strokeStyle=c.fillStyle=color;fill?c.fill():c.stroke()
}
function line(x,y,u,v,color){c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function eye(x,y,r,open,tint){
 c.save();c.translate(x,y);c.scale(r,r);c.lineWidth=1.1/r;
 const h=.76*open;
 c.beginPath();c.moveTo(-1,0);c.quadraticCurveTo(0,-h*1.5,1,0);c.quadraticCurveTo(0,h*1.5,-1,0);c.fillStyle='#170e20';c.fill();c.strokeStyle=tint;c.stroke();
 if(open>.02){
 c.clip();oval(0,0,.55,.55,tint,true);
 for(let i=0;i<60;i++){c.rotate(tau/60);line(.24,0,.4+.13*Math.sin(i*54),0,'#67294799')}
 oval(0,0,.32,.32,'#431d40',true);oval(0,0,.23,.23,'#100a18',true);oval(.14,-.15,.085,.085,'white',true);oval(-.15,.12,.034,.034,'white',true)
 }c.restore()
}
function draw(){
 const n=words.length, t=time;
 c.setTransform(cv.width/640,0,0,cv.height/570,cv.width/2,cv.height/2);c.clearRect(-320,-285,640,570);
 c.lineWidth=1;
 for(let i=1;i<166;i++){
 const x=Math.sin(i*33)*310,y=Math.cos(i*73)*275;
 oval(x,y,i%7?.75:1.6,i%7?.75:1.6,i%7?'#edb3cd61':gold,true)
 }
 c.save();c.rotate(t*.025);c.setLineDash([1,6]);oval(0,0,259,259,'#df9f9a88');c.restore();
 for(let i=0;i<96;i++){
 c.rotate(tau/96);line(228,0,i%4?232:247,0,i%4?'#f7b38248':'#ffc58b99')
 }
 for(let side of [-1,1])for(let k=-1;k<=1;k++){
 c.save();c.scale(side,1);c.rotate(k*.82+.035*Math.sin(t+k));
 for(let j=0;j<14;j++){
 let u=j/13,L=294-94*u,dy=-72+142*u;
 c.beginPath();c.moveTo(75,0);c.bezierCurveTo(135,-45+dy*.48,L-36,dy+48,L,dy);c.quadraticCurveTo(L-21,dy+71,75,0);
 c.strokeStyle=j<2+n?'#ffcc97ac':'#f5a5bb31';c.stroke()
 }c.restore()
 }
 for(let k=0;k<3;k++){
 const color=[gold,rose,mint][k],group=words.filter((_,i)=>i%3===k);
 c.save();c.rotate(k*Math.PI/3+t*.065);
 const a=216,b=82+12*Math.sin(t*.35+k);
 for(let d of [-14,14]){
 oval(0,0,a+d,b+d,group.length?color+'b0':'#ffb3cb3d')
 }
 if(group.length){

 for(let j=0;j<group.length;j++){
 const item=group[j],angle=t*(k===1?-.17:.17)+tau*j/group.length;
 const f=paused?1:Math.min(1,Math.max(0,(t-item.born)*1.4));
 const x=a*Math.cos(angle),y=b*Math.sin(angle);
 c.save();c.globalAlpha=f;c.translate(x*f,y*f);let rot=Math.atan2(b*Math.cos(angle),-a*Math.sin(angle));
 if(Math.cos(rot+k*Math.PI/3+t*.065)<0)rot+=Math.PI;
 c.rotate(rot);c.font='bold 20px Georgia';c.textBaseline='middle';c.textAlign='center';
 c.lineWidth=5;c.strokeStyle='#170f1e';c.fillStyle=color;const w=Math.min(165,420/group.length);
 c.strokeText(item.word,0,0,w);c.fillText(item.word,0,0,w);c.restore();
 }
 }
 for(let j=0;j<8;j++){
 const q=(j+.5)*tau/8-t*.10;
 eye((a+14)*Math.cos(q),(b+14)*Math.sin(q),13,n>=3*(k+1)?1:0,color)
 }
 c.restore()
 }
 const halo=c.createRadialGradient(0,0,8,0,0,85);halo.addColorStop(0,'#f99a88aa');halo.addColorStop(1,'#ff9e8900');oval(0,0,85,85,halo,true);
 for(let i=0;i<48;i++){c.rotate(tau/48);line(51,0,i%3?56:64,0,gold)}
 oval(0,0,49,49,'#210f21',true);oval(0,0,49,49,gold);
 eye(0,0,47,n?1:.16,gold);
 if(fade>0)for(let j=0;j<72;j++){c.rotate(tau/72);oval(55+(1-fade)*(120+j%5*26),0,fade*3,fade*2,mint,true)}
}
function loop(now){
 frame=0;if(!visible||paused)return;
 if(now-last>=33){const dt=Math.min(.06,(now-last)/1000);last=now;time+=dt;fade=Math.max(0,fade-dt);draw()}
 frame=requestAnimationFrame(loop)
}
function refresh(){draw();$('#pause').textContent=paused?'Animate':'Pause';if(!frame&&visible&&!paused)frame=requestAnimationFrame(loop)}
new ResizeObserver(()=>{cv.width=Math.min(1600,Math.max(640,Math.round(cv.clientWidth*devicePixelRatio)));cv.height=Math.round(cv.width*570/640);refresh()}).observe(cv);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(cv);
$('form').onsubmit=e=>{
 e.preventDefault();const list=field.value.trim().split(/\s+/u).filter(Boolean).slice(-24);
 if(!list.length){field.focus();return}
 fade=0;words=words.concat(list.map((word,i)=>({word,born:time+i*.045}))).slice(-24);field.value='';
 const n=words.length;
 $('output').textContent=n+(n===1?' word':' words')+' held　·　'+(n>=9?'All eyes are open.':n>=6?'Two rings are awake.':n>=3?'The first ring wakes.':'The eye opens.');
 refresh()
};
$('#pause').onclick=()=>{paused=!paused;words.forEach(w=>w.born=time-2);fade=0;refresh()};
function release(){words=[];field.value='';fade=paused?0:1;$('output').textContent='Released. The eye is sleeping.';refresh()}
$('#clear').onclick=release;document.getElementById('reset')?.addEventListener('click',release);window.addEventListener('pagehide',release);
})();