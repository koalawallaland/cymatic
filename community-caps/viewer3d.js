// viewer3d.js: turn a saved cast over in 3D. One small scene, loaded only when a visitor opens a cast.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { castMesh, STEMS } from './cap3d.js?v=stems1';
export { STEMS };
let view=null;
function build(canvas){
 const R=new T.WebGLRenderer({canvas,antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.92;
 const scene=new T.Scene(),pm=new T.PMREMGenerator(R);scene.environment=pm.fromScene(new RoomEnvironment(),.03).texture;
 const cam=new T.PerspectiveCamera(32,1,.03,2);
 const key=new T.DirectionalLight('#ffe9f6',2.2);key.position.set(.3,.6,.4);scene.add(key,new T.HemisphereLight('#ffd9ee','#3a2140',.8));
 const pink=new T.PointLight('#ff7ab8',.5,1);pink.position.set(-.2,.08,.15);const cyan=new T.PointLight('#8fe9ff',.4,1);cyan.position.set(.2,.05,-.1);scene.add(pink,cyan);
 const plate=new T.Mesh(new T.CylinderGeometry(.07,.074,.006,64),new T.MeshPhysicalMaterial({color:'#d9d3e6',metalness:1,roughness:.22,clearcoat:.6}));plate.position.y=-.0215;scene.add(plate);
 const pivot=new T.Group();scene.add(pivot);
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const v={R,scene,cam,pivot,cap:null,yaw:.6,pitch:.5,drag:null,raf:0,calm,idle:0,open:false,flip:false,turn:0,dist:.24};
 const draw=()=>{const w=canvas.clientWidth||320,h=canvas.clientHeight||320;if(canvas.width!==Math.round(w*R.getPixelRatio())||canvas.height!==Math.round(h*R.getPixelRatio())){R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
  v.dist+=((v.flip?.17:.24)-v.dist)*(v.calm?1:.14);const d=v.dist;cam.position.set(Math.sin(v.yaw)*Math.cos(v.pitch)*d,Math.sin(v.pitch)*d,Math.cos(v.yaw)*Math.cos(v.pitch)*d);cam.lookAt(0,0,0);R.render(scene,cam)};
 const loop=()=>{if(!v.open)return;if(!v.drag&&!v.calm)v.yaw+=.006;const want=v.flip?Math.PI:0;v.turn=v.calm?want:v.turn+(want-v.turn)*.14;if(v.cap)v.cap.rotation.x=v.turn;draw();v.raf=requestAnimationFrame(loop)};
 v.draw=draw;v.loop=loop;
 canvas.addEventListener('pointerdown',e=>{v.drag={x:e.clientX,y:e.clientY,yaw:v.yaw,pitch:v.pitch};canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!v.drag)return;v.yaw=v.drag.yaw-(e.clientX-v.drag.x)*.01;v.pitch=Math.max(-1.2,Math.min(1.45,v.drag.pitch+(e.clientY-v.drag.y)*.01));if(v.calm)draw()});
 const up=()=>{v.drag=null};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 canvas.addEventListener('keydown',e=>{const k={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,.15],ArrowDown:[0,-.15]}[e.key];if(!k)return;e.preventDefault();v.yaw+=k[0];v.pitch=Math.max(-1.2,Math.min(1.45,v.pitch+k[1]));draw()});
 return v}
function clear(v){if(!v.cap)return;v.pivot.remove(v.cap);v.cap.traverse(o=>{o.geometry?.dispose();const m=o.material;if(m){m.map?.dispose();m.dispose()}});v.cap=null}
// Shows `cast` on `canvas`. Call close() when the dialog shuts so the scene stops drawing.
// The tray's light is softer than the bench's, so the cast's own colours read instead of a white glare.
const soften=cap=>cap.traverse(o=>{const m=o.material;if(!m)return;if(m.envMapIntensity>1.2)m.envMapIntensity=1.2;if(m.iridescence)m.iridescence*=.35});
export function show(canvas,cast,stem='topre'){if(!view||view.R.domElement!==canvas)view=build(canvas);clear(view);view.cap=castMesh(cast,stem);soften(view.cap);view.pivot.add(view.cap);view.yaw=.6;view.pitch=.5;view.flip=false;view.turn=0;
 if(!view.open){view.open=true;view.loop()}else view.draw();return view}
export function setStem(kind){if(!view?.cap)return;view.cap.userData.setStem(kind);view.flip=true;view.pitch=1.38;if(view.calm){view.cap.rotation.x=Math.PI;view.draw()}}
export function flip(){if(!view?.cap)return false;view.flip=!view.flip;view.pitch=view.flip?1.38:.5;if(view.calm){view.cap.rotation.x=view.flip?Math.PI:0;view.draw()}return view.flip}
export function close(){if(!view)return;view.open=false;cancelAnimationFrame(view.raf);clear(view)}
