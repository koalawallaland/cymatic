// Load voice weights in a worker so animation and camera tracking keep running.
let engine;
let queue=Promise.resolve(),latest=0;
self.onmessage=({data})=>{
 latest=data.id;
 queue=queue.then(async()=>{
  if(latest!==data.id)return;
  if(!engine){
   const {KokoroTTS}=await import('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm')
    .catch(()=>import('https://esm.sh/kokoro-js@1.2.1?bundle'));
   engine=await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{dtype:'q8',device:'wasm'});
  }
  if(latest!==data.id)return;
  if(!data.text){self.postMessage({ready:true});return}
  const sample=await engine.generate(data.text,{voice:data.voice,speed:1.03});
  if(latest===data.id)self.postMessage({id:data.id,samples:sample.audio,rate:sample.sampling_rate||24000});
 }).catch(()=>self.postMessage({failed:true}));
};