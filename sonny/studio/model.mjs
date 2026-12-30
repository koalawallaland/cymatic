// Serializable looks only. No camera frames, audio, names or biometric data.
export const ORIGINAL=Object.freeze({hair:'#6b412b',eyes:'#b37a35',outfit:'#78b1cf',headset:true});
export const PRESETS=Object.freeze({
  sunny:ORIGINAL,
  cotton:{hair:'#ed89b8',eyes:'#8e62d2',outfit:'#b8a3ec',headset:true},
  ocean:{hair:'#266c9c',eyes:'#4bd6b7',outfit:'#9fdbec',headset:true},
  night:{hair:'#463752',eyes:'#aeadf6',outfit:'#b080cc',headset:false}
});
const COLOR=/^#[0-9a-f]{6}$/i;
export function validateLook(candidate){const x=candidate&&typeof candidate==='object'?candidate:{};return {hair:COLOR.test(x.hair)?x.hair.toLowerCase():ORIGINAL.hair,eyes:COLOR.test(x.eyes)?x.eyes.toLowerCase():ORIGINAL.eyes,outfit:COLOR.test(x.outfit)?x.outfit.toLowerCase():ORIGINAL.outfit,headset:typeof x.headset==='boolean'?x.headset:true};}
export const STORAGE='sonny-studio-look-v1';
export function loadLook(storage){try{return validateLook(JSON.parse(storage.getItem(STORAGE)))}catch{return {...ORIGINAL}}}
export function saveLook(storage,look){try{storage.setItem(STORAGE,JSON.stringify(validateLook(look)));return true;}catch{return false;}}
export function expressionPose(base,expression,intensity=1){const p={...base};const k=Math.max(0,Math.min(1,intensity||0));switch(expression){case 'wink':p.blinkL=Math.max(p.blinkL||0,k);p.smile=Math.max(p.smile||0,.4*k);break;case 'smile':p.smile=p.mouthL=p.mouthR=Math.max(p.smile||0,.85*k);break;case 'wow':p.browL=p.browR=k;p.jaw=Math.max(p.jaw||0,.6*k);break;case 'tongue':p.jaw=Math.max(p.jaw||0,.45*k);p.tongue=k;p.mouthL=p.mouthR=.15*k;break;}return p}
export function mimeChoice(support){return ['video/mp4','video/webm;codecs=vp8,opus','video/webm','video/webm;codecs=vp9,opus'].find(v=>support(v));}
