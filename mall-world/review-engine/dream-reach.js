// Solve the shoulder and elbow in the model's own units. The target is the
// handle's live world position, so the palm follows the opening door.
import * as T from 'three';

export function bindRightHand(model) {
  const shoulder = model.getObjectByName('ShoulderR'), elbow = model.getObjectByName('ElbowR');
  const wrist = model.getObjectByName('WristR'), grip = model.getObjectByName('GripR');
  if (!shoulder || !elbow || !wrist || !grip) return null;
  const upper = elbow.position.clone(), lower = wrist.position.clone().add(grip.position);
  const a = upper.length(), b = lower.length();
  upper.normalize(); lower.normalize();
  const target = new T.Vector3(), axis = new T.Vector3(), pole = new T.Vector3(), bend = new T.Vector3();
  const qUpper = new T.Quaternion(), qLower = new T.Quaternion(), inverse = new T.Quaternion();
  return (point, weight) => {
    shoulder.parent.worldToLocal(target.copy(point)).sub(shoulder.position);
    const d = T.MathUtils.clamp(target.length(), Math.abs(a-b)+.0001, a+b-.0001);
    axis.copy(target).normalize();
    pole.set(-1, -.65, -.35).addScaledVector(axis, -pole.dot(axis)).normalize();
    const along = (a*a - b*b + d*d) / (2*d);
    bend.copy(axis).multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, a*a-along*along)));
    qUpper.setFromUnitVectors(upper, target.copy(bend).normalize());
    target.copy(axis).multiplyScalar(d).sub(bend).normalize().applyQuaternion(inverse.copy(qUpper).invert());
    qLower.setFromUnitVectors(lower, target);
    shoulder.quaternion.slerp(qUpper, weight); elbow.quaternion.slerp(qLower, weight);
  };
}
