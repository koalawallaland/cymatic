// Studio keeps imported avatars in memory. Only the editor owns the render loop.
import { Box3, Group, LoadingManager, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vrmArms } from './arm-solver.js?v=1';
import { VRMLoaderPlugin, VRMUtils } from '../studio-room/vendor/three-vrm.module.min.js';

const limit = 64 * 1024 * 1024;
class AvatarError extends Error {
  name = 'AvatarError';
}

function localLoader() {
  const manager = new LoadingManager();
  // The loader creates temporary blob URLs for embedded image buffers.
  manager.setURLModifier(url => {
    if (/^(blob|data):/.test(url)) return url;
    throw new AvatarError('Choose a VRM with its textures and buffers embedded.');
  });
  const loader = new GLTFLoader(manager);
  loader.register(parser => {
    const { extensions, images = [], buffers = [] } = parser.json;
    if (!extensions?.VRM && !extensions?.VRMC_vrm) {
      throw new AvatarError('Choose a VRM 0 or VRM 1 avatar.');
    }
    // Check the manifest before even unused textures can trigger requests.
    for (const { uri } of [...images, ...buffers]) {
      if (uri !== undefined && !(typeof uri === 'string' && uri.startsWith('data:'))) {
        throw new AvatarError('Choose a VRM with its textures and buffers embedded.');
      }
    }
    return new VRMLoaderPlugin(parser);
  });
  return loader;
}

function rig(vrm) {
  VRMUtils.rotateVRM0(vrm);
  // VRM 0's normalized bones were created before its half-turn to face +Z.
  const direction = vrm.meta.metaVersion === '0' ? -1 : 1;
  const bone = name => vrm.humanoid.getNormalizedBoneNode(name);
  const head = bone('head'), neck = bone('neck'), spine = bone('spine');
  bone('leftUpperArm').rotation.z = -1.17 * direction;
  bone('rightUpperArm').rotation.z = 1.17 * direction;
  const em = vrm.expressionManager;
  const wink = !em?.getExpression('blink') || (em.getExpression('blinkLeft') && em.getExpression('blinkRight'));
  const jawBone = !em?.getExpression('aa') && bone('jaw');
  const eyes = [bone('leftEye'), bone('rightEye')].filter(Boolean);

  function update(pose = {}, dt = 0) {
    const { pitch = 0, yaw = 0, roll = 0, leanX = 0, leanY = 0,
      blinkL = 0, blinkR = 0, jaw = 0, smile = 0, gazeX = 0, gazeY = 0,
      pucker = 0, wide = 0 } = pose;
    const x = -pitch * direction, z = -roll * direction;
    spine.rotation.set(x * .1 - direction * leanY * .08, yaw * .12, z * .1 - direction * leanX * .18);
    neck?.rotation.set(x * .32, yaw * .32, z * .32);
    const share = neck ? .58 : .9;
    head.rotation.set(x * share, yaw * share, z * share, 'YXZ');
    if (wink) {
      em?.setValue('blinkLeft', blinkL);
      em?.setValue('blinkRight', blinkR);
    } else {
      em?.setValue('blink', (blinkL + blinkR) / 2);
    }
    if (jawBone) jawBone.rotation.x = direction * jaw * .36;
    em?.setValue('aa', jaw);
    em?.setValue('ou', pucker * .7);
    em?.setValue('ee', wide * .5);
    em?.setValue('happy', smile);
    if (vrm.lookAt) {
      vrm.lookAt.yaw = gazeX * 30;
      vrm.lookAt.pitch = -gazeY * 24;
    } else {
      for (const eye of eyes) eye.rotation.set(-direction * gazeY * .18, gazeX * .24, 0);
    }
    pose.arms?.();
    vrm.update(Math.max(0, Math.min(.1, dt)));
  }

  const root = new Group();
  root.add(vrm.scene);
  vrm.scene.traverse(node => { if (node.isMesh) node.frustumCulled = false; });
  update();
  root.updateMatrixWorld(true);
  const bounds = new Box3().setFromObject(vrm.scene, true);
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height <= 0) throw new AvatarError('This VRM has no visible body.');
  const center = bounds.getCenter(new Vector3());
  vrm.scene.position.set(-center.x, -bounds.min.y, -center.z);
  root.updateMatrixWorld(true);
  const eye = eyes[0];
  const faceY = (eye || head).getWorldPosition(new Vector3()).y + (eye ? 0 : height * .035);
  function dispose() {
    root.removeFromParent();
    VRMUtils.deepDispose(root);
    root.clear();
  }
  // Measured with her arms at her sides, which is also where they come back to.
  const solver = vrmArms(root, bone, { height, faceY });
  return { root, height, faceY, solver, update, dispose };
}

export async function loadVRM(file) {
  if (!file || !/\.vrm$/i.test(file.name)) throw new AvatarError('Choose a .vrm file.');
  if (file.size > limit) throw new AvatarError('Choose a VRM of 64 MB or less.');
  let gltf;
  try {
    const data = await file.arrayBuffer();
    const header = new DataView(data);
    if (header.getUint32(0, true) !== 0x46546c67 || header.getUint32(8, true) !== data.byteLength) {
      throw new AvatarError('Choose a complete binary .vrm file.');
    }
    gltf = await localLoader().parseAsync(data, '');
    if (!gltf.userData.vrm?.humanoid) throw new AvatarError('Choose a VRM with a full humanoid rig.');
    return rig(gltf.userData.vrm);
  } catch (error) {
    if (gltf?.scene) VRMUtils.deepDispose(gltf.scene);
    if (error instanceof AvatarError) throw error;
    throw new AvatarError('Could not read this avatar. Choose a complete VRM 0 or VRM 1 file.', { cause: error });
  }
}
