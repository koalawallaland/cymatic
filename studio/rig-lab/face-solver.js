// Independent, testable retargeting of MediaPipe Face Landmarker data to Cymatic rigs.
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
export const neutralPose=()=>({yaw:0,pitch:0,roll:0,blinkL:0,blinkR:0,jaw:0,smile:0,brow:0,browL:0,browR:0,gazeX:0,gazeY:0,pucker:0,wide:0,mouthL:0,mouthR:0,leanX:0,leanY:0});
const smoothstep=(v,a,b)=>{let t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
// MediaPipe returns a homogeneous matrix. Detect the packing from translation;
// its rotation uses X-right, Y-up, Z-toward-camera metric coordinates.
export function headAngles(m){
  if(!m||m.length!==16||!Array.from(m).every(Number.isFinite))return null;
  const row=Math.hypot(m[3],m[7],m[11])>Math.hypot(m[12],m[13],m[14]);
  const at=(r,c)=>m[row?r*4+c:c*4+r];
  const r=(i,j)=>at(i,j)/(Math.hypot(at(0,j),at(1,j),at(2,j))||1);
  const x=Math.asin(clamp(-r(1,2),-1,1));
  const y=Math.atan2(r(0,2),r(2,2));
  const z=Math.atan2(r(1,0),r(1,1));
  return {yaw:y,pitch:-x,roll:-z};
}
function distance(a,b,aspect){return a&&b?Math.hypot((a.x-b.x)*aspect,a.y-b.y,(a.z-b.z)*aspect):0}
const ratio=(lm,top,bottom,left,right,a)=>distance(lm[top],lm[bottom],a)/Math.max(.0001,distance(lm[left],lm[right],a));
export function readFace(result,aspect=4/3){
  const lm=result?.faceLandmarks?.[0], categories=result?.faceBlendshapes?.[0]?.categories;
  if(!lm||lm.length<468||!categories?.length)return null;
  const scores=Object.fromEntries(categories.map(c=>[c.categoryName,c.score]));
  const s=k=>clamp(scores[k]??0);
  const angle=headAngles(result.facialTransformationMatrixes?.[0]?.data);
  if(!angle)return null;
  return {...angle,
    blinkL:s('eyeBlinkLeft'),blinkR:s('eyeBlinkRight'),
    apertureL:ratio(lm,386,374,362,263,aspect),apertureR:ratio(lm,159,145,33,133,aspect),
    lipGap:ratio(lm,13,14,61,291,aspect),
    jaw:s('jawOpen'),smileL:s('mouthSmileLeft'),smileR:s('mouthSmileRight'),
    browL:Math.max(s('browInnerUp'),s('browOuterUpLeft'))-s('browDownLeft')*.55,
    browR:Math.max(s('browInnerUp'),s('browOuterUpRight'))-s('browDownRight')*.55,
    gazeX:(s('eyeLookOutLeft')+s('eyeLookInRight')-s('eyeLookInLeft')-s('eyeLookOutRight'))/2,
    gazeY:(s('eyeLookUpLeft')+s('eyeLookUpRight')-s('eyeLookDownLeft')-s('eyeLookDownRight'))/2,
    pucker:Math.max(s('mouthPucker'),s('mouthFunnel')*.8),wide:(s('mouthStretchLeft')+s('mouthStretchRight'))/2,
    centerX:lm[1].x,centerY:lm[1].y};
}
export function makeBaseline(samples){
  if(!samples.length)return null;
  const out={};for(const k of Object.keys(samples[0])){const sorted=samples.map(v=>v[k]).sort((a,b)=>a-b);out[k]=sorted[Math.floor(sorted.length/2)]}
  // Don't learn a closed eye or open mouth as a new rest state.
  out.apertureL=Math.max(.13,out.apertureL);out.apertureR=Math.max(.13,out.apertureR);
  out.jaw=Math.min(.10,out.jaw);out.lipGap=Math.min(.09,out.lipGap);
  return out;
}
export function retarget(f,b){
  if(!f||!b)return neutralPose();
  const blink=(k,a)=>Math.max(smoothstep(f[k],.10,.65),smoothstep(1-f[a]/Math.max(.13,b[a]),.24,.80));
  const jaw=Math.max(smoothstep(f.jaw-b.jaw,.025,.55),smoothstep(f.lipGap-b.lipGap,.018,.33));
  const mouthL=smoothstep(f.smileL-Math.min(.2,b.smileL),.035,.65),mouthR=smoothstep(f.smileR-Math.min(.2,b.smileR),.035,.65);
  const browL=clamp((f.browL-b.browL)*1.9,-1,1),browR=clamp((f.browR-b.browR)*1.9,-1,1);
  return {yaw:clamp(wrap(f.yaw-b.yaw)*1.25,-.65,.65),pitch:clamp(wrap(f.pitch-b.pitch)*1.3,-.55,.55),roll:clamp(wrap(f.roll-b.roll)*1.25,-.60,.60),
    blinkL:blink('blinkL','apertureL'),blinkR:blink('blinkR','apertureR'),jaw,smile:(mouthL+mouthR)/2,mouthL,mouthR,
    brow:(browL+browR)/2,browL,browR,gazeX:clamp((f.gazeX-b.gazeX)*2.3,-1,1),gazeY:clamp((f.gazeY-b.gazeY)*2.3,-1,1),
    pucker:smoothstep(f.pucker,.13,.72),wide:smoothstep(f.wide,.04,.65),leanX:clamp((f.centerX-b.centerX)*3,-.4,.4),leanY:clamp((b.centerY-f.centerY)*3,-.4,.4)};
}
// Time-based, channel-specific filtering. Fast eyelids and lips don't get
// sluggish when the user asks for a steadier head pose.
export function filterPose(p,target,dt,smoothing=.45){
  for(const k of Object.keys(p)){
    const targetValue=Number.isFinite(target[k])?target[k]:0,delta=targetValue-p[k];
    const tau=k.startsWith('blink')?(delta>0?.018:.040):['jaw','pucker','mouthL','mouthR','smile','wide'].includes(k)?.035+smoothing*.025:
      ['yaw','pitch','roll'].includes(k)?(.020+smoothing*.105)/(1+Math.abs(delta)*4):.045+smoothing*.065;
    p[k]+=delta*(1-Math.exp(-Math.min(.1,Math.max(.001,dt))/tau));
  }
  return p;
}
