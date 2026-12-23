import { MathUtils } from 'three';
import { ROOM } from './mounts.js';

// Leave clearance for the near plane and keep the focal point in the furnished area.
export function constrainWalk(camera, target) {
  const clamp = MathUtils.clamp;
  target.x = clamp(target.x, -1.4, .9);
  target.y = clamp(target.y, .65, 1.25);
  target.z = clamp(target.z, -1.85, -.45);
  camera.position.x = clamp(camera.position.x, -ROOM.w / 2 + .35, ROOM.w / 2 - .35);
  camera.position.z = clamp(camera.position.z, -ROOM.d / 2 + .35, ROOM.d / 2 - .35);
  camera.position.y = clamp(camera.position.y, 1.25, ROOM.h - .55);
  camera.lookAt(target);
}
