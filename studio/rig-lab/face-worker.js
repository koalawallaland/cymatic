import {createTracker} from './face-engine.js?v=live4';
import {readFace} from './face-solver.js?v=live4';
let tracker;
self.onmessage=async({data})=>{
  if(data.type==='init'){
    try{tracker=await createTracker('CPU');self.postMessage({type:'ready'});}
    catch(e){self.postMessage({type:'error',message:String(e.message||e)});}
  }else if(data.type==='frame'){
    const {bitmap,timestamp}=data;
    try{const result=tracker.detectForVideo(bitmap,timestamp);self.postMessage({type:'result',timestamp,face:readFace(result,bitmap.width/bitmap.height)});}
    catch(e){self.postMessage({type:'error',message:String(e.message||e)});}
    finally{bitmap.close();}
  }
}
