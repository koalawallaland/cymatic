// Dependencies are loaded from their published distribution; camera frames never leave this page.
const version='0.10.14',cdn='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@'+version;
export async function createTracker(delegate='GPU'){
  const {FaceLandmarker,FilesetResolver}=await import(cdn+'/+esm');
  const files=await FilesetResolver.forVisionTasks(cdn+'/wasm');
  const options={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',delegate},runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.5,minFacePresenceConfidence:.5,minTrackingConfidence:.5,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true};
  return FaceLandmarker.createFromOptions(files,options);
}
