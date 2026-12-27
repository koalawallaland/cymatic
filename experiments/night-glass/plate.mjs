// A polar line drawing, not a measurement. Warp a family of rings to
// suggest a standing wave. Tighter spacing makes the caustics brighter.
export function drawPlate(canvas) {
  const c = canvas.getContext('2d');
  if (!c) return;
  const T = 2 * Math.PI;
  const {sin,cos} = Math;
  const layer = document.createElement('canvas');
  layer.width = layer.height = canvas.width = canvas.height = 1080;
  const g = layer.getContext('2d');
  g.translate(540,540);
  function ring(ctx,r,col,w=1,x=0,y=0) {
    ctx.beginPath();ctx.arc(x,y,r,0,T);
    ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke();
  }
  function haze(ctx,x,y,r,colors) {
    const fill = ctx.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((a,i)=>fill.addColorStop(i/(colors.length-1),a));
    ctx.fillStyle=fill;
    ctx.beginPath();ctx.arc(x,y,r,0,T);ctx.fill();
  }
  function star(ctx,x,y,s) {
    ctx.save();ctx.translate(x,y);ctx.scale(.7,1);
    ctx.fillStyle='#fff4df';ctx.beginPath();ctx.moveTo(0,-s);
    for(let j=0;j<4;j++){ctx.quadraticCurveTo(0,0,s,0);ctx.rotate(T/4)}
    ctx.fill();ctx.restore();
  }
  haze(g,0,0,530,['#0c1320','#232c36','#231e2c','#667a8710','#0000']);
  for (const r of [433,440,473,491]) ring(g,r,'#d5e8ce5c',1);
  for(let i=0;i<180;i++){
    g.rotate(T/180);
    g.fillStyle=i%15?'#e4e6c593':'#ffefc9';
    g.fillRect(-1,450,2,i%15?5:17);
  }
  const film=g.createLinearGradient(-330,-310,320,305);
  ['#ecd6ac','#84fff3','#bcb4ff','#f8b9da','#e5d6b9','#8edacc','#b39ddb'].forEach((s,i)=>film.addColorStop(i/6,s));
  g.globalCompositeOperation='lighter';g.strokeStyle=film;
  for(let j=0;j<260;j++){
    const z=j/259;
    g.globalAlpha=.17+.18*cos(16*z)**4;
    g.lineWidth=1.45;
    g.beginPath();
    for(let i=0;i<=900;i++){
      const a=i*T/900;
      const b=6*a+z*4;
      const r=84+337*z+sin(Math.PI*z)**.85*(40*cos(b+5*z)+24*sin(2*b-11*z)+23*cos(13*z-3*a)+15*sin(28*z+a*6));
      g.lineTo(r*cos(a),r*sin(a));
    }
    g.stroke();
  }
  g.globalAlpha=1;
  // Fixed seed keeps this ornament independent of the study and its draws.
  let seed=5128;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<1900;i++){
    const a=random()*T,r=80+random()**.65*425;
    g.fillStyle='rgba(249,228,193,'+(random()**2*.9)+')';
    const d=random()**3*3+.4;
    g.fillRect(cos(a)*r,sin(a)*r,d,d);
  }
  for(const [x,y,s] of [[-319,-344,24],[415,130,17],[-387,212,15],[290,-228,12],[179,421,24],[-125,-95,9],[0,-472,18]]) {
    haze(g,x,y,s*2,['#e7f8ee70','#0000']);star(g,x,y,s);
  }
  c.translate(540,540);
  function light(u,v){
    c.clearRect(-540,-540,1080,1080);
    c.drawImage(layer,-540,-540);
    const x=-33+22*u,y=-40+19*v;
    haze(c,0,0,135,['#c6c0dd','#c0c3d676','#0000']);
    const pearl=c.createRadialGradient(x,y,1,0,0,77);
    ['#fffff4','#fdedf0','#ffd6e7','#c7badf','#8395bd','#5c7d9c','#9299c0','#a5dadd','#f5d7c3'].forEach((color,i)=>pearl.addColorStop(i/8,color));
    c.fillStyle=pearl;c.beginPath();c.arc(0,0,77,0,T);c.fill();
    haze(c,x,y,18,['#fff','#fff0']);
    ring(c,77,'#fffde9',2);
    star(c,x,y,13);
    ring(c,91,'#d4e7ef88',1.6);
    c.globalCompositeOperation='lighter';
    haze(c,195*u,195*v,255,['#ecc9cd26','#ecc9cd00']);
    c.globalCompositeOperation='source-over';
  }
  light(0,0);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    canvas.onpointermove=e=>{
      const r=canvas.getBoundingClientRect();
      light(2*(e.clientX-r.left)/r.width-1,2*(e.clientY-r.top)/r.height-1);
    };
    canvas.onpointerleave=()=>light(0,0);
  }
}
