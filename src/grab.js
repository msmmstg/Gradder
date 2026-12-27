import * as CANNON from 'cannon-es';

const MAX_SPEED = 25;
const MIN_Y = 0.1;

// Kinematic anchor eased toward the target each physics step; constraint force scales with mass (capped).
export function createGrab(world, body, worldPoint) {
  const anchor = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
  anchor.position.set(worldPoint.x, Math.max(worldPoint.y, MIN_Y), worldPoint.z);
  world.addBody(anchor);
  const local = body.pointToLocalFrame(anchor.position);
  const force = Math.min(Math.max(body.mass * 1500, 600), 4000);
  const constraint = new CANNON.PointToPointConstraint(body, local, anchor, new CANNON.Vec3(), force);
  world.addConstraint(constraint);

  const couldSleep = body.allowSleep;
  body.allowSleep = false;
  body.wakeUp();
  const target = anchor.position.clone();
  const delta = new CANNON.Vec3();
  const ease = () => {
    target.vsub(anchor.position, delta);
    const dt = world.dt || 1 / 60;
    const v = Math.min(delta.length() / dt * 0.5, MAX_SPEED);
    delta.normalize();
    delta.scale(v, anchor.velocity);
  };
  world.addEventListener('preStep', ease);

  return {
    move(x, y, z) {
      if (![x, y, z].every(Number.isFinite)) return;
      target.set(x, Math.max(y, MIN_Y), z);
    },
    release() {
      world.removeEventListener('preStep', ease);
      body.allowSleep = couldSleep;
      world.removeConstraint(constraint);
      world.removeBody(anchor);
    },
  };
}
