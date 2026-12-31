const $=id=>document.getElementById(id);
let pending=false, active;
async function unpack(bytes,secret){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),'PBKDF2',false,['deriveKey']);
  const aes=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bytes.slice(0,16),iterations:600000},key,{name:'AES-GCM',length:256},false,['decrypt']);
  const payload=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(16,28)},aes,bytes.slice(28));
  return new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
let session=0;
function lock(){
  ++session;
  active?.();active=null;
  $('pin').value='';$('cover').hidden=false;$('room').hidden=true;
  $('message').textContent='Camera off. Face tracking is optional and runs on this device.';
  $('pin').focus({preventScroll:true});
}
$('close').onclick=lock;
window.addEventListener('pagehide',lock);
window.addEventListener('keydown',e=>{if(e.key==='Escape')lock()});
$('unlock').addEventListener('submit',async e=>{
  e.preventDefault();
  if(pending)return;
  const tick=++session;
  pending=true;$('open').disabled=true;$('error').textContent='Opening the workshop…';
  const pin=$('pin').value;$('pin').value='';
  try{
    if(!window.crypto?.subtle||!window.DecompressionStream)throw new Error('browser');
    const response=await fetch('./clinic.bin');
    if(!response.ok)throw new Error('load');
    const data=await unpack(await response.arrayBuffer(),pin);
    const {mount}=await import('./room.js');
    if(tick!==session)return;
    $('room').hidden=false;$('cover').hidden=true;
    const stop=await mount(data);
    if(tick!==session){stop();return}
    active=stop;$('error').textContent='';$('wave').focus({preventScroll:true});
  }catch(err){
    if(tick!==session)return;
    lock();
    $('error').textContent=err.name==='OperationError'?'That PIN didn’t work. Try again.':'Couldn’t open the 3D room. Try a current browser with WebGL enabled.';
  }finally{pending=false;$('open').disabled=false}
});
