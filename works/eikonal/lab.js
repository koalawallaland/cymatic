import {clamp,radialMap,cloakPaths,solveEikonal,contourSegments,traceRay,fft2,cymaticPhase,stereoRow} from './math.js?v=1';
const $=id=>document.getElementById(id), art=$('art'), ctx=art.getContext('2d'), TAU=2*Math.PI, N=81, M=57;
const modes=[
 {id:'cloak',name:'Eikonal cloak',short:'Geometry',type:'TRANSFORMATION OPTICS / IDEALIZED',formula:'r′ = a + (b − a)r/b',desc:'Open a hole in an optical coordinate grid. Cyan rays and lilac phase fronts bend through a transformed annulus and return to their original external geometry. In a real cloak a tailored anisotropic medium would be required.',zh:'座標變換：在光學空間建立排除區域，讓光線繞行。真實隱形斗篷需要特別設計的各向異性材料。',hint:'Change the inner radius and incident angle. The dashed circle is the unchanged outer boundary.',params:[['warp','Inner radius',0,85,52,'%'],['density','Line density',10,44,26,''],['angle','Incident angle',0,180,0,'°']]},
 {id:'index',name:'Index sketch',short:'Paint light',type:'NUMERICAL EIKONAL / ISOTROPIC',formula:'|∇S| = n(x,y)',desc:'Paint regions of higher refractive index directly onto the plane. A fast-sweeping numerical solver estimates optical path-length contours from a plane source; cyan paths follow the gradient backwards from the right edge.',zh:'以筆刷繪製折射率分布；利用數值解估算等光程面與光線路徑。',hint:'Drag on the artwork to paint. Use Lens, Twin or Clear to change the index field without drawing.',params:[['strength','Index increase',5,95,65,'%'],['brush','Brush radius',4,24,13,' cells'],['density','Wavefront spacing',3,12,5,' cells']]},
 {id:'moire',name:'Moiré atelier',short:'Interference',type:'GEOMETRIC SUPERPOSITION / ART',formula:'Δk = k₁ − k₂',desc:'Two nearly identical lattices produce large-scale moiré bands when rotated or displaced. Here the pattern is a superposition of printed lines, not a coherent optical intensity measurement.',zh:'兩層略有差異的線條疊加，形成尺度較大的莫列波紋。',hint:'Make very small changes to the angle to reveal surprisingly large changes in the pattern.',params:[['density','Line count',12,70,52,''],['angle','Relative rotation',0,45,8,'°'],['warp','Radial curvature',0,90,58,'%']]},
 {id:'stereo',name:'Hidden depth',short:'Stereogram',type:'BINOCULAR DISPARITY / AUTOSTEREOGRAM',formula:'Repeat period − disparity',desc:'A repeating texture encodes a raised shape by shifting horizontal correspondence. Use relaxed parallel viewing (look through the image, not at a specific dot). The depth preview reveals the hidden shape without requiring stereo vision.',zh:'自動立體圖透過水平視差隱藏圖形；也可切換為深度圖。',hint:'View full size, relax your eyes and stop if it feels uncomfortable. Depth preview is always available.',params:[['depth','Disparity',0,27,15,' px'],['period','Repeat width',52,126,84,' px'],['seed','Texture seed',1,30,7,'']]},
 {id:'op',name:'Op-art press',short:'Perception',type:'GEOMETRIC OPTICAL ART / ORIGINAL',formula:'Polar phase + warped lattice',desc:'An original high-resolution optical plate built from continuously warped contour lines. The perception of relief or movement arises from the pattern, not physical depth.',zh:'以連續變形的等值線生成原創光學圖案，利用視覺知覺產生立體感。',hint:'Try the ink palette for a vintage optical book, or pearl for the SERAPH family.',params:[['density','Line density',12,62,40,''],['sym','Symmetry',2,12,6,''],['warp','Warp',0,100,58,'%']]},
 {id:'phase',name:'Cymatic hologram',short:'Phase mask',type:'FOURIER OPTICS / SIMULATED FAR FIELD',formula:'I ∝ |FFT{A·exp(iφ)}|²',desc:'A standing-wave function defines a phase-only mask within a circular aperture. The ideal scalar Fraunhofer far field is calculated with a 2D FFT, rather than invented as a decorative pattern. It is not a calibrated lens or material design.',zh:'以駐波函數建構相位遮罩，再使用二維快速傅立葉轉換計算理想遠場光強。',hint:'The left panel is the phase design; the right is its calculated far-field intensity. Export the grayscale phase design for further computational work.',params:[['m','Mode m',1,10,3,''],['n','Mode n',1,10,5,''],['depth','Phase depth',0,100,58,'%'],['zoom','Far-field zoom',1,4,3,'×']]},
 {id:'caustic',name:'Caustic chamber',short:'Ray focus',type:'THIN-PHASE RAY MODEL / PARAXIAL',formula:'x(z) = x₀ + z·θ(x₀)',desc:'An ideal one-dimensional phase surface deflects initially parallel rays. Their crossings and screen-density plot show where light would concentrate in a geometric approximation. Diffraction and finite spot size are omitted.',zh:'薄相位面使平行光偏折；光線聚集的位置形成焦散。此模型未計入繞射。',hint:'Move the screen and change the ripple strength. The intensity profile is a normalized ray histogram.',params:[['warp','Ripple strength',0,100,58,'%'],['density','Surface cycles',1,6,3,''],['distance','Screen distance',15,100,78,'%']]}
];
const palettes={pearl:{bg:[19,16,31],a:[207,164,247],b:[118,231,228],c:[244,166,207]},chroma:{bg:[16,13,31],a:[248,105,206],b:[117,213,253],c:[227,245,128]},ink:{bg:[38,31,44],a:[244,229,211],b:[192,184,175],c:[235,211,207]},blue:{bg:[13,20,41],a:[163,182,247],b:[123,229,238],c:[191,169,232]}};
const state={mode:0,palette:'pearl',contrast:65,motion:false,time:0,rays:true,fronts:true,stereoPreview:false};let values={},strokes=[],indexShape='lens',frame=0,prev=0,drag=false,lastPoint=null;
const savedKey='cymatic-eikonal-plates-v1';let saved=[];try{const v=JSON.parse(localStorage.getItem(savedKey)||'[]');if(Array.isArray(v))saved=v.filter(x=>x&&x.settings&&x.image).slice(0,12);}catch{}
function rgb(a){return 'rgb('+a.map(Math.round).join(',')+')'}
function blend(a,b,f){return a.map((v,i)=>v+(b[i]-v)*f)}
function color(q,s=state){const p=palettes[s.palette],f=s.contrast/100;return rgb(blend(p.bg,p[q],f));}
function hue(t,s=state){const p=palettes[s.palette],f=((t%1)+1)%1,k=f*3,i=Math.floor(k),q=[p.a,p.b,p.c,p.a];return rgb(blend(p.bg,blend(q[i],q[i+1],k-i),s.contrast/100))}
function background(c,w,h,s){const p=palettes[s.palette],g=c.createRadialGradient(w*.52,h*.47,0,w*.52,h*.47,w*.7);g.addColorStop(0,rgb(blend(p.bg,p.a,.07*s.contrast/100)));g.addColorStop(1,rgb(p.bg));c.fillStyle=g;c.fillRect(0,0,w,h)}
function lines(c,pts,stroke,width=1){if(!pts.length)return;c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
function text(c,t,x,y,col,size=13,align='left'){c.fillStyle=col;c.textAlign=align;c.font=size+'px ui-monospace,monospace';c.fillText(t,x,y)}
function circle(c,x,y,r,col,fill=false){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=1.3;c.stroke()}}
function cloak(c,w,h,v,s){
 background(c,w,h,s);const R=h*.37,a=R*v.warp/100,ang=(v.angle+s.time*4)*Math.PI/180,all=cloakPaths(v.density,a,R,w/2,h/2,ang);
 c.save();c.translate(w/2,h/2);c.beginPath();c.rect(-w/2,-h/2,w,h);c.clip();circle(c,0,0,R,rgb(blend(palettes[s.palette].bg,palettes[s.palette].a,.1)),true);
 c.globalAlpha=.85;
 for(const line of all){if((line.kind===0&&!s.rays)||(line.kind===1&&!s.fronts))continue;lines(c,line.pts,line.kind===0?color('b',s):color('a',s),line.kind===0?1.65:1.15)}
 c.globalAlpha=1;c.setLineDash([5,7]);circle(c,0,0,R,color('a',s));c.setLineDash([]);if(a>0){circle(c,0,0,a,rgb(palettes[s.palette].bg),true);circle(c,0,0,a,color('c',s));if(a>34&&w>250){text(c,'EXCLUDED',0,-2,color('c',s),Math.max(11,w*.018),'center');text(c,'REGION',0,18,color('c',s),Math.max(10,w*.015),'center')}}
 c.restore();if(w>300){text(c,'VIRTUAL → PHYSICAL',18,24,color('c',s),12);text(c,'a / b = '+(v.warp/100).toFixed(2),w-18,h-18,color('b',s),12,'right')}
}
function indexField(v){const f=new Float64Array(N*M).fill(1),add=(cx,cy,r,g)=>{for(let y=0;y<M;y++)for(let x=0;x<N;x++){const d=((x-cx)**2+(y-cy)**2)/(r*r);if(d<9)f[y*N+x]=clamp(f[y*N+x]+g*Math.exp(-d*1.5),1,2.7)}};
 if(indexShape==='lens')add(N*.47,M*.5,12,v.strength/100);
 if(indexShape==='twin'){add(N*.41,M*.3,10,v.strength/100);add(N*.57,M*.72,10,v.strength/100)}
 for(const o of strokes)add(o.x,o.y,o.r,o.g);
 return f;
}
function indexDraw(c,w,h,v,s){
 background(c,w,h,s);const f=indexField(v),t=solveEikonal(f,N,M),p=palettes[s.palette],sx=w/(N-1),sy=h/(M-1);
 for(let y=0;y<M;y++)for(let x=0;x<N;x++){const l=clamp((f[y*N+x]-1)/1.5,0,1);if(l>.005){c.fillStyle=rgb(blend(p.bg,p.c,l*.45*s.contrast/100));c.fillRect(x*sx-sx/2,y*sy-sy/2,sx+1,sy+1)}}
 if(s.fronts){const max=t.reduce((a,b)=>Math.max(a,b),0);for(let l=v.density;l<max;l+=v.density){const seg=contourSegments(t,N,M,l);c.beginPath();for(const [a,b] of seg){c.moveTo(a[0]*sx,a[1]*sy);c.lineTo(b[0]*sx,b[1]*sy)}c.strokeStyle=color('a',s);c.lineWidth=1.2;c.stroke()}}
 if(s.rays)for(let k=1;k<12;k++){const p=traceRay(t,N,M,k*(M-1)/12).map(([x,y])=>[x*sx,y*sy]);lines(c,p,color('b',s),1.6)}
 if(w>300){text(c,'SOURCE PLANE',14,20,color('b',s),12);text(c,'n = 1.00 – '+f.reduce((a,b)=>Math.max(a,b),1).toFixed(2),w-15,h-15,color('c',s),12,'right')}
}
function moire(c,w,h,v,s){
 background(c,w,h,s);c.save();c.translate(w/2,h/2);const R=Math.hypot(w,h)/2,step=R*2/v.density;
 for(let j=0;j<2;j++){
  c.save();c.rotate(j*(v.angle*Math.PI/180+s.time*.025));c.globalAlpha=.81;
  for(let i=-Math.ceil(v.density/2);i<=v.density/2;i++){
   const p=[];for(let x=-R;x<=R;x+=3){const d=v.warp/100,y=i*step+(j?1:-1)*d*(Math.sin(x/R*Math.PI*1.2)*R*.11+Math.sin(x/R*Math.PI*3+i*.16)*22);p.push([x,y]);}
   lines(c,p,j?hue(i*.033+.33,s):hue(i*.033,s),Math.max(1,w*.0025));
  }c.restore();
 }c.restore();
}
function heart(x,y){const q=x*x+y*y-1;return q*q*q-x*x*y*y*y<0}
function stereogram(c,w,h,v,s){
 const thumb=w<300,scale=thumb?1:2,P=Math.max(12,Math.round(v.period*w/900/scale)),d=Math.round(v.depth*w/900/scale),p=palettes[s.palette];let seed=v.seed|0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};
 const ww=Math.floor(w/scale),hh=Math.floor(h/scale);const image=c.createImageData(ww,hh),table=Array.from({length:12},(_,i)=>blend(p.bg,blend([p.a,p.b,p.c][i%3],[p.a,p.b,p.c][(i+1)%3],(i%4)/4),(.2+.65*(i%4)/3)*s.contrast/100));
 for(let y=0;y<hh;y++){let result;if(y%2===0||y===0){result=stereoRow(ww,P,x=>heart((x-ww*.5)/(ww*.185),-(y-hh*.5)/(hh*.29))?d:0,()=>Math.floor(rand()*12));stereogram.row=result}else result=stereogram.row;
  for(let x=0;x<ww;x++){const inside=heart((x-ww*.5)/(ww*.185),-(y-hh*.5)/(hh*.29));const col=s.stereoPreview?blend(p.bg,p.a,(inside?.85:.12)*s.contrast/100):table[result[x]],i=(y*ww+x)*4;image.data.set([...col,255],i)}}
 const off=document.createElement('canvas');off.width=ww;off.height=hh;off.getContext('2d').putImageData(image,0,0);c.imageSmoothingEnabled=false;c.drawImage(off,0,0,w,h);c.imageSmoothingEnabled=true;
 if(w>300&&!s.stereoPreview){const dist=P*scale;circle(c,w/2-dist/2,17,5,color('a',s),true);circle(c,w/2+dist/2,17,5,color('a',s),true)}
}
function op(c,w,h,v,s){
 background(c,w,h,s);c.save();c.translate(w/2,h/2);const R=Math.min(w,h)*.39,d=v.warp/100,phase=s.time*.13;
 for(let i=1;i<=v.density;i++){const radius=R*i/v.density,p=[];for(let a=0;a<=TAU+.03;a+=.018){const r=radius*(1+d*.24*Math.cos(v.sym*a+radius/R*TAU*1.2+phase)+d*.06*Math.sin((v.sym+2)*a-phase));p.push([r*Math.cos(a),r*Math.sin(a)])}lines(c,p,hue(i/v.density+phase*.11,s),Math.max(1,R/v.density*.44));}
 c.restore();
}
function phaseArray(v,size=128){const phi=new Float64Array(size*size),re=new Float64Array(size*size),im=new Float64Array(size*size),depth=v.depth/100*Math.PI;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const X=(x-size/2)/(size*.46),Y=(y-size/2)/(size*.46),k=y*size+x;if(X*X+Y*Y>1)continue;const q=cymaticPhase(X,Y,v.m,v.n,depth);phi[k]=q;re[k]=Math.cos(q);im[k]=Math.sin(q)}return {phi,re,im,size};}
function phaseDraw(c,w,h,v,s){
 background(c,w,h,s);const {phi,re,im,size}=phaseArray(v,128);fft2(re,im,size);const imgs=[document.createElement('canvas'),document.createElement('canvas')],p=palettes[s.palette],power=new Float64Array(re.length);let peak=0;
 for(let i=0;i<re.length;i++){power[i]=re[i]*re[i]+im[i]*im[i];peak=Math.max(peak,power[i]);}
 for(let k=0;k<2;k++){const z=imgs[k];z.width=z.height=size;const q=z.getContext('2d'),img=q.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=y*size+x,shift=((Math.floor((y-size/2)/(v.zoom||1))+size)%size)*size+((Math.floor((x-size/2)/(v.zoom||1))+size)%size);let b;
   if(k===0){const X=(x-size/2)/(size*.46),Y=(y-size/2)/(size*.46);b=X*X+Y*Y>1?p.bg:blend(p.bg,blend(p.a,p.b,.5+phi[i]/(2*Math.PI)),(.48+.52*Math.abs(phi[i])/Math.PI)*s.contrast/100)}
   else{const g=Math.pow(Math.log1p(50000*power[shift]/Math.max(1,peak))/Math.log1p(50000),.64);b=blend(p.bg,blend(p.c,p.b,g),g*s.contrast/100)}
   img.data.set([...b,255],i*4);
  }q.putImageData(img,0,0);
 }
 const sizeDraw=Math.min(w*.455,h*.79),space=w*.04,xx=(w-2*sizeDraw-space)/2,yy=(h-sizeDraw)/2;c.imageSmoothingEnabled=true;
 for(let k=0;k<2;k++){const x=xx+k*(sizeDraw+space);c.drawImage(imgs[k],x,yy,sizeDraw,sizeDraw);c.strokeStyle=color('a',s);c.lineWidth=1;c.strokeRect(x,yy,sizeDraw,sizeDraw);if(w>300)text(c,k?'FAR FIELD · LOG INTENSITY · '+(v.zoom||1)+'×':'PHASE MASK · −π TO +π',x,yy-12,color('c',s),12)}
}
function caustic(c,w,h,v,s){
 background(c,w,h,s);const left=w*.12,x0=w*.25,end=x0+w*.55*v.distance/100,R=h*.35,p=palettes[s.palette],hist=new Array(55).fill(0),a=v.warp/100;const curve=[];
 for(let j=0;j<=150;j++){const u=-1+2*j/150;curve.push([x0+Math.cos(u*Math.PI*v.density)*a*w*.023,h/2+u*R])}
 lines(c,curve,color('a',s),2);
 for(let j=0;j<95;j++){const u=-1+2*j/94,y=h/2+u*R,theta=Math.sin(u*Math.PI*v.density+s.time*.14)*a*.52,y2=y+theta*(end-x0);lines(c,[[left,y],[x0,y],[end,y2]],color(j%3?'b':'c',s),.76);const bin=Math.floor(y2/h*hist.length);if(bin>=0&&bin<hist.length)hist[bin]++}
 const max=Math.max(1,...hist);for(let i=0;i<hist.length;i++){c.fillStyle=rgb(blend(p.bg,p.c,hist[i]/max*s.contrast/100));c.fillRect(end+2,i*h/hist.length,w*.10*hist[i]/max,h/hist.length)}
 c.setLineDash([4,6]);lines(c,[[end,0],[end,h]],color('a',s),1);c.setLineDash([]);if(w>300){text(c,'PHASE SURFACE',x0,25,color('a',s),12,'center');text(c,'SCREEN',end,h-14,color('c',s),12,'center')}
}
const draws=[cloak,indexDraw,moire,stereogram,op,phaseDraw,caustic];
function render(){draws[state.mode](ctx,art.width,art.height,values,state)}
function defaults(m){return Object.fromEntries(m.params.map(([id,,, ,v])=>[id,v]))}
function setStatus(t){$('status').textContent=t}
function makeToggle(id,label,checked,onChange){const l=document.createElement('label');l.className='toggle';const el=document.createElement('input');el.type='checkbox';el.id=id;el.checked=checked;el.addEventListener('change',()=>onChange(el.checked));l.append(el,document.createTextNode(label));$('extra').append(l)}
function makeButton(label,action){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;$('extra').append(b);return b}
function stopMotion(){state.motion=false;cancelAnimationFrame(frame);$('motion').setAttribute('aria-pressed','false');$('motion').textContent='▷ Slow motion';$('signal').textContent='STATIC';prev=0}
function setMode(i,recipe=null){
 stopMotion();state.mode=i;const m=modes[i];values=defaults(m);if(recipe){for(const [id,,min,max] of m.params){const x=Number(recipe.values?.[id]);if(Number.isFinite(x))values[id]=clamp(x,min,max)}}
 state.time=recipe&&Number.isFinite(recipe.time)?clamp(recipe.time,0,10000):0;state.rays=recipe?.rays!==false;state.fronts=recipe?.fronts!==false;state.stereoPreview=!!recipe?.stereoPreview;indexShape=['lens','twin','clear'].includes(recipe?.indexShape)?recipe.indexShape:'lens';strokes=Array.isArray(recipe?.strokes)?recipe.strokes.filter(o=>o&&[o.x,o.y,o.r,o.g].every(Number.isFinite)).slice(0,180).map(o=>({x:clamp(o.x,0,N-1),y:clamp(o.y,0,M-1),r:clamp(o.r,4,24),g:clamp(o.g,0,.35)})):[];
 art.setAttribute('aria-label',m.name+': '+m.desc.trim());$('modeTitle').textContent=m.name;$('type').textContent=m.type;$('formula').textContent=m.formula;$('explanation').textContent=m.desc.trim();$('zh').textContent=m.zh;$('interaction').textContent=m.hint;
 $('display').dataset.sketch=m.id==='index'?'true':'false';$('motion').disabled=['index','stereo','phase'].includes(m.id);
 $('params').replaceChildren();for(const [id,label,min,max,,unit] of m.params){const l=document.createElement('label');l.className='field';const span=document.createElement('span'),o=document.createElement('output');span.append(document.createTextNode(label),o);o.textContent=values[id]+unit;const input=document.createElement('input');input.type='range';input.min=min;input.max=max;input.value=values[id];input.id='p-'+id;input.addEventListener('input',()=>{values[id]=+input.value;o.textContent=input.value+unit;render()});l.append(span,input);$('params').append(l)}
 $('extra').replaceChildren();$('special').hidden=true;$('special').onclick=null;
 if(['cloak','index'].includes(m.id)){makeToggle('rayToggle','Ray paths',state.rays,x=>{state.rays=x;render()});makeToggle('frontToggle','Wavefronts',state.fronts,x=>{state.fronts=x;render()})}
 if(m.id==='index'){const group=document.createElement('div');group.className='index-presets';$('extra').append(group);for(const [shape,label] of [['clear','Clear field'],['lens','Lens'],['twin','Twin']]){const b=makeButton(label,()=>{indexShape=shape;strokes=[];render()});group.append(b)}makeButton('Add central brush',()=>{paint(N*.5,M*.5);render()})}
 if(m.id==='stereo')makeToggle('depthPreview','Reveal depth map',state.stereoPreview,x=>{state.stereoPreview=x;render()});
 if(m.id==='cloak'){$('special').hidden=false;$('special').textContent='↓ SVG lines';$('special').onclick=exportSVG}
 if(m.id==='phase'){$('special').hidden=false;$('special').textContent='↓ Phase PNG';$('special').onclick=exportPhase}
 for(const [j,b] of [...$('modes').children].entries())b.setAttribute('aria-pressed',String(j===i));setStatus('');render()
}
function paint(x,y){strokes.push({x,y,r:values.brush,g:values.strength/100*.24});if(strokes.length>180)strokes.shift()}
function pointer(e){const r=art.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width*(N-1),0,N-1),clamp((e.clientY-r.top)/r.height*(M-1),0,M-1)]}
art.addEventListener('pointerdown',e=>{if(modes[state.mode].id!=='index')return;art.setPointerCapture(e.pointerId);drag=true;lastPoint=pointer(e);paint(...lastPoint);render()});
art.addEventListener('pointermove',e=>{if(!drag||modes[state.mode].id!=='index')return;const p=pointer(e);if(Math.hypot(p[0]-lastPoint[0],p[1]-lastPoint[1])>=1.8){paint(...p);lastPoint=p;render()}});
for(const e of ['pointerup','pointercancel','lostpointercapture'])art.addEventListener(e,()=>{drag=false});
function run(t){if(!state.motion)return;if(prev)state.time+=Math.min(.06,(t-prev)/1000);prev=t;render();frame=requestAnimationFrame(run)}
$('motion').onclick=()=>{if(state.motion){stopMotion();return}state.motion=true;prev=0;$('motion').setAttribute('aria-pressed','true');$('motion').textContent='Ⅱ Pause motion';$('signal').textContent='SLOW MOTION';frame=requestAnimationFrame(run)};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMotion()});matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',e=>{if(e.matches)stopMotion()});
$('importRecipe').onchange=async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>200000)throw Error('large file');const r=JSON.parse(await file.text()),i=modes.findIndex(m=>m.id===r.mode);if(r.version!==1||i<0)throw Error('invalid recipe');state.palette=palettes[r.palette]?r.palette:'pearl';state.contrast=clamp(Number(r.contrast)||65,15,100);$('palette').value=state.palette;$('contrast').value=state.contrast;$('contrastValue').textContent=state.contrast+'%';setMode(i,r);setStatus('Settings restored.')}catch{setStatus('Could not read this EIKONAL settings file.')}finally{e.target.value=''}};
$('palette').onchange=e=>{state.palette=e.target.value;render()};$('contrast').oninput=e=>{state.contrast=+e.target.value;$('contrastValue').textContent=state.contrast+'%';render()};$('reset').onclick=()=>setMode(state.mode);
const fname=()=> 'eikonal-'+modes[state.mode].id;
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('png').onclick=()=>{art.toBlob(b=>{if(b)download(b,fname()+'.png')},'image/png')};
function recipe(){return {version:1,mode:modes[state.mode].id,values:{...values},palette:state.palette,contrast:state.contrast,time:state.time,rays:state.rays,fronts:state.fronts,stereoPreview:state.stereoPreview,indexShape,strokes:strokes.map(x=>({...x}))}}
$('recipe').onclick=()=>download(new Blob([JSON.stringify(recipe(),null,2)],{type:'application/json'}),fname()+'.json');
function exportSVG(){const w=900,h=620,R=h*.37,a=R*values.warp/100,paths=cloakPaths(values.density,a,R,w/2,h/2,(values.angle+state.time*4)*Math.PI/180);const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+(-w/2)+' '+(-h/2)+' '+w+' '+h+'"><rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" fill="'+rgb(palettes[state.palette].bg)+'"/>'+paths.filter(o=>o.kind===0?state.rays:state.fronts).map(o=>'<polyline fill="none" stroke="'+color(o.kind===0?'b':'a')+'" stroke-width="'+(o.kind===0?1.65:1.15)+'" points="'+o.pts.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ')+'"/>').join('')+'<circle r="'+a+'" fill="'+rgb(palettes[state.palette].bg)+'" stroke="'+color('c')+'"/></svg>';download(new Blob([svg],{type:'image/svg+xml'}),fname()+'.svg')}
function exportPhase(){const {phi,size}=phaseArray(values,128),c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),img=g.createImageData(size,size);for(let i=0;i<phi.length;i++){const v=Math.round((phi[i]+Math.PI)/(TAU)*255);img.data.set([v,v,v,255],i*4)}g.putImageData(img,0,0);c.toBlob(b=>{if(b)download(b,'eikonal-phase-mask-uncalibrated.png')})}
function persist(){try{localStorage.setItem(savedKey,JSON.stringify(saved));return true}catch{return false}}
function renderSaved(){const root=$('savedGrid');root.replaceChildren();if(!saved.length){const p=document.createElement('p');p.className='empty';p.textContent='Keep a plate to revisit your settings here. Stored only on this device.';root.append(p);return}for(const [i,entry] of saved.entries()){const card=document.createElement('div');card.className='saved-item';const img=document.createElement('img');img.src=entry.image;img.alt='Saved '+entry.settings.mode+' optical plate';const row=document.createElement('div');row.className='row';const b=document.createElement('button');b.textContent=modes.find(m=>m.id===entry.settings.mode)?.name||'Saved plate';b.onclick=()=>{const r=entry.settings,j=modes.findIndex(m=>m.id===r.mode);if(j<0)return;state.palette=palettes[r.palette]?r.palette:'pearl';state.contrast=clamp(Number(r.contrast)||65,15,100);$('palette').value=state.palette;$('contrast').value=state.contrast;$('contrastValue').textContent=state.contrast+'%';setMode(j,r);$('bench').scrollIntoView()};const del=document.createElement('button');del.textContent='×';del.setAttribute('aria-label','Remove saved plate');del.onclick=()=>{saved.splice(i,1);persist();renderSaved()};row.append(b,del);card.append(img,row);root.append(card)}}
$('save').onclick=()=>{const t=document.createElement('canvas');t.width=240;t.height=166;t.getContext('2d').drawImage(art,0,0,t.width,t.height);saved.unshift({image:t.toDataURL('image/jpeg',.68),settings:recipe()});saved=saved.slice(0,12);setStatus(persist()?'Plate kept on this device.':'Plate kept for this session only.');renderSaved()};
$('clearSaved').onclick=()=>{if(saved.length&&confirm('Clear every locally saved EIKONAL plate?')){saved=[];persist();renderSaved()}};
$('fullscreen').onclick=async()=>{const el=$('display');if(el.classList.contains('expanded')){el.classList.remove('expanded');return}if(el.requestFullscreen){try{await el.requestFullscreen();return}catch{}}el.classList.add('expanded')};$('display').addEventListener('click',()=>{$('display').classList.remove('expanded')});document.addEventListener('keydown',e=>{if(e.key==='Escape')$('display').classList.remove('expanded')});
for(const [i,m] of modes.entries()){const button=document.createElement('button');button.className='mode';button.setAttribute('aria-pressed','false');const thumb=document.createElement('canvas');thumb.width=100;thumb.height=70;draws[i](thumb.getContext('2d'),100,70,defaults(m),{...state,contrast:90});const label=document.createElement('span');label.textContent=m.name;const small=document.createElement('small');small.textContent=m.short;label.append(small);button.append(thumb,label);button.onclick=()=>setMode(i);$('modes').append(button)}
setMode(0);renderSaved();

let linkedReference=null;
window.CymaticResearch?.mount({source:'eikonal',applyLabel:'Apply reference to phase mask',captureLabel:'Capture replayable optical recipe',
apply(r){const m=window.CymaticResearch.modes(r.hz,r.harmonics);setMode(modes.findIndex(x=>x.id==='phase'),{values:{...m,zoom:3}});linkedReference=r;return 'Phase design updated from the chosen numerical mapping (not a physical Hz-to-optics conversion).'},
capture(){return {kind:'model',title:modes[state.mode].name,note:'Computed optical model; replay settings included. Transferred reference is context; parameters may have been edited since transfer.',params:{recipe:recipe(),referenceAtApply:linkedReference}}}});
