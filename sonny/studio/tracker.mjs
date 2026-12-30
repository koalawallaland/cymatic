// Official pinned MediaPipe browser distribution. Use its published ESM bundle
// rather than the CDN's generated +esm transform; camera frames stay local.
const cdn='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
export async function createSonnyTracker(delegate='CPU'){
 const {FaceLandmarker,FilesetResolver}=await import(cdn+'/vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(cdn+'/wasm');
 return FaceLandmarker.createFromOptions(files,{
  baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate},
  runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true
 });
}
