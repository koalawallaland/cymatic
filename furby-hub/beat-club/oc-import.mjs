// Coco's local artwork bridge. No networking: files are decoded, cropped and saved locally.
export const MAX_ART=850000;
export function cleanArtwork(value){
 return typeof value==='string' && value.length<=MAX_ART && /^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(value)?value:'';
}
export function artworkSvg(art){
 if(!cleanArtwork(art))return '';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 216" aria-hidden="true"><ellipse cx="90" cy="208" rx="46" ry="5" fill="#1b1332" opacity=".22"/><image href="'+art+'" x="5" y="3" width="170" height="201" preserveAspectRatio="xMidYMid meet"/></svg>';
}
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function removeEdges(c,tolerance){
 const ctx=c.getContext('2d',{willReadFrequently:true}),{width:w,height:h}=c;
 const image=ctx.getImageData(0,0,w,h),d=image.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
 // Only remove edge-connected pixels similar to corner background colors. No global color deletion.
 const corners=[0,w-1,(h-1)*w,w*h-1].map(p=>[d[p*4],d[p*4+1],d[p*4+2],d[p*4+3]]);
 const eligible=i=>d[i*4+3]<12||corners.some(color=>color[3]>12&&Math.max(Math.abs(d[i*4]-color[0]),Math.abs(d[i*4+1]-color[1]),Math.abs(d[i*4+2]-color[2]))<=tolerance);
 let head=0,tail=0;
 function add(i){if(i<0||i>=w*h||seen[i])return;seen[i]=1;if(eligible(i)){queue[tail++]=i;d[i*4+3]=0}}
 for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
 while(head<tail){const i=queue[head++],x=i%w;if(x>0)add(i-1);if(x<w-1)add(i+1);add(i-w);add(i+w)}
 ctx.putImageData(image,0,0);
}
function trim(c){
 const x=c.getContext('2d',{willReadFrequently:true}),{width:w,height:h}=c,d=x.getImageData(0,0,w,h).data;
 let l=w,r=-1,t=h,b=-1;
 for(let y=0;y<h;y++)for(let i=0;i<w;i++)if(d[(y*w+i)*4+3]>15){l=Math.min(l,i);r=Math.max(r,i);t=Math.min(t,y);b=Math.max(b,y)}
 if(r<l||b<t)return null;
 const out=canvas(r-l+1,b-t+1);out.getContext('2d').drawImage(c,l,t,out.width,out.height,0,0,out.width,out.height);return out;
}
function encode(c){
 let current=c,value=current.toDataURL('image/png');
 while(value.length>MAX_ART&&Math.max(current.width,current.height)>120){
  const next=canvas(Math.max(1,Math.floor(current.width*.78)),Math.max(1,Math.floor(current.height*.78)));next.getContext('2d').drawImage(current,0,0,next.width,next.height);current=next;value=current.toDataURL('image/png');
 }
 if(!cleanArtwork(value))throw Error('Picture is too large');return value;
}
export function wireArtworkImporter({onApply}){
 const $=id=>document.getElementById(id),dialog=$('oc-art-dialog'),file=$('oc-art-file'),preview=$('oc-art-preview'),original=$('oc-art-original'),status=$('oc-art-status');
 const cuts=['left','top','right','bottom'].map(k=>$('oc-crop-'+k));
 const remove=$('oc-remove-bg'),tol=$('oc-bg-tolerance');
 let source=null,processed=null,generation=0;
 function reset(){source=null;processed=null;file.value='';cuts.forEach(i=>i.value=0);remove.checked=false;tol.value=32;tol.disabled=true;preview.width=preview.height=1;original.width=original.height=1;$('oc-art-apply').disabled=true;status.textContent='Choose a PNG, JPG or WebP of a character you made.'}
 function render(){
  if(!source)return;const {width:w,height:h}=source;
  let [l,t,r,b]=cuts.map(i=>Number(i.value)/100);
  if(l+r>.94)r=.94-l;if(t+b>.94)b=.94-t;
  const x=Math.min(w-1,Math.floor(w*l)),y=Math.min(h-1,Math.floor(h*t)),cw=Math.max(1,Math.floor(w*(1-l-r))),ch=Math.max(1,Math.floor(h*(1-t-b)));
  const scale=Math.min(1,512/Math.max(cw,ch)),work=canvas(Math.max(1,Math.round(cw*scale)),Math.max(1,Math.round(ch*scale)));
  work.getContext('2d').drawImage(source,x,y,cw,ch,0,0,work.width,work.height);
  if(remove.checked)removeEdges(work,Number(tol.value));
  processed=trim(work);preview.width=processed?.width||1;preview.height=processed?.height||1;
  if(processed)preview.getContext('2d').drawImage(processed,0,0);
  original.width=w;original.height=h;const ctx=original.getContext('2d');ctx.drawImage(source,0,0);ctx.fillStyle='rgba(20,10,38,.54)';ctx.fillRect(0,0,w,y);ctx.fillRect(0,y,x,ch);ctx.fillRect(x+cw,y,w-x-cw,ch);ctx.fillRect(0,y+ch,w,h-y-ch);ctx.strokeStyle='#ff60a9';ctx.lineWidth=Math.max(2,w/170);ctx.strokeRect(x,y,cw,ch);
  $('oc-art-apply').disabled=!processed;status.textContent=processed?'Looks good? Tap Use artwork, then choose or record a sound.':'Nothing left after removing the background. Try a lower strength or turn it off.';
 }
 file.addEventListener('change',async()=>{
  const f=file.files?.[0],g=++generation;if(!f)return;
  if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>16*1024*1024){status.textContent='Please select a PNG, JPG or WebP under 16 MB.';return}
  const url=URL.createObjectURL(f),img=new Image();status.textContent='Opening artwork…';
  try{await new Promise((yes,no)=>{img.onload=yes;img.onerror=no;img.src=url});if(g!==generation)return;if(!img.naturalWidth||!img.naturalHeight)throw Error('No image');
   const scale=Math.min(1,960/Math.max(img.naturalWidth,img.naturalHeight));source=canvas(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)));
   source.getContext('2d').drawImage(img,0,0,source.width,source.height);cuts.forEach(i=>i.value=0);remove.checked=false;tol.disabled=true;render();
  }catch{status.textContent='That image could not be opened. Try another file.'}finally{URL.revokeObjectURL(url)}
 });
 cuts.forEach(c=>c.addEventListener('input',render));remove.addEventListener('change',()=>{tol.disabled=!remove.checked;render()});tol.addEventListener('input',render);
 $('oc-art-reset').onclick=()=>{cuts.forEach(i=>i.value=0);remove.checked=false;tol.disabled=true;render()};
 $('oc-art-cancel').onclick=()=>dialog.close();
 $('oc-art-apply').onclick=()=>{if(!processed)return;try{const result=encode(processed);dialog.close();onApply(result)}catch{status.textContent='Could not prepare this artwork. Try cropping a smaller image.'}};
 dialog.addEventListener('close',()=>{generation++;reset()});
 return ()=>{reset();dialog.showModal()};
}
