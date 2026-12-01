export function bricks(ctx){
  ctx.clearRect(0,0,1200,800);ctx.fillStyle='#231d30';ctx.fillRect(0,0,1200,800);ctx.fillStyle='#16121f';
  for(let y=0;y<800;y+=50){ctx.fillRect(0,y,1200,3);for(let x=y/50%2?60:0;x<1200;x+=120)ctx.fillRect(x,y,3,50);}
}
export function shutter(ctx){
  ctx.clearRect(0,0,1200,800);
  const g=ctx.createLinearGradient(0,0,0,800);g.addColorStop(0,'#8c8174');g.addColorStop(.5,'#7a6f66');g.addColorStop(1,'#6a5f58');ctx.fillStyle=g;ctx.fillRect(0,0,1200,800);
  for(let y=0;y<800;y+=11){ctx.fillStyle='rgba(255,244,228,.16)';ctx.fillRect(0,y,1200,2);ctx.fillStyle='rgba(20,12,10,.38)';ctx.fillRect(0,y+7,1200,3);}
  let seed=20261130;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<46;i++){const x=random()*1200,y=random()*800,w=30+random()*150,h=8+random()*46;ctx.fillStyle=`rgba(${120+random()*40|0},${58+random()*22|0},${34+random()*14|0},${.1+random()*.18})`;ctx.fillRect(x,y,w,h);}
  ctx.fillStyle='rgba(22,16,14,.55)';ctx.fillRect(0,0,1200,34);ctx.fillRect(0,766,1200,34);
  ctx.fillStyle='rgba(210,200,176,.22)';ctx.fillRect(0,0,26,800);ctx.fillRect(1174,0,26,800);
  ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(0,0,1200,800);
}
function glow(ctx,s){
  const k=ctx.getTransform().a||1,pts=s.points;
  const trace=()=>{ctx.beginPath();ctx.moveTo(...pts[0]);
    if(pts.length===1){ctx.lineTo(pts[0][0]+.01,pts[0][1]);return;}
    for(let i=1;i<pts.length-1;i++){const [x,y]=pts[i],[nx,ny]=pts[i+1];ctx.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);}
    ctx.lineTo(...pts.at(-1));};
  ctx.save();ctx.lineCap=ctx.lineJoin='round';
  ctx.shadowColor='#58d8f5';ctx.shadowBlur=26*k;ctx.strokeStyle='rgba(88,216,245,.55)';ctx.lineWidth=15;trace();ctx.stroke();
  ctx.shadowColor='#bdf3ff';ctx.shadowBlur=11*k;ctx.strokeStyle='#ffffff';ctx.lineWidth=7;trace();ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle='#ffffff';ctx.lineWidth=3.5;trace();ctx.stroke();
  ctx.restore();
}
export function renderDrawing(ctx,drawing){
  for(const s of drawing.strokes){
    ctx.fillStyle=ctx.strokeStyle=s.color;ctx.lineCap=ctx.lineJoin='round';
    if(s.tool==='sticker'){ctx.font='90px serif';ctx.textAlign='center';ctx.textBaseline='middle';for(const [x,y] of s.points)ctx.fillText('♡',x,y);}
    else if(s.tool==='marker'&&s.color==='#ffffff')glow(ctx,s);
    else if(s.tool==='marker'){
      ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(...s.points[0]);if(s.points.length===1){ctx.arc(...s.points[0],5.5,0,Math.PI*2);ctx.fill();}
      else{for(const p of s.points.slice(1))ctx.lineTo(...p);ctx.stroke();}
    }else{
      let seed=s.seed>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      ctx.globalAlpha=.6;for(const [x,y] of s.points)for(let i=0;i<60;i++){const angle=random()*Math.PI*2,r=random()**1.6*34;ctx.fillRect(x+Math.cos(angle)*r,y+Math.sin(angle)*r,3,3);}ctx.globalAlpha=1;
    }
  }
}
