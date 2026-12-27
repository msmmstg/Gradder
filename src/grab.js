import * as CANNON from 'cannon-es';

const MAX_SPEED = 25;
const MIN_Y = 0.1;

// Kinematic anchor eased toward the target each physics step; constraint force scales with mass (capped).
const MAX_REACH = 3;

export function createGrab(world, body, worldPoint) {
  if (!worldPoint || ![worldPoint.x, worldPoint.y, worldPoint.z].every(Number.isFinite)) return { move() {}, release() {} };
  const anchor = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC });
  anchor.position.set(worldPoint.x, Math.max(worldPoint.y, MIN_Y), worldPoint.z);
  world.addBody(anchor);
  const local = body.pointToLocalFrame(anchor.position);
  const force = Math.min(Math.max(body.mass * 1500, 600), 4000);
  const constraint = new CANNON.PointToPointConstraint(body, local, anchor, new CANNON.Vec3(), force);
  world.addConstraint(constraint);

  // Sleeping joint neighbours would pin the held part, so keep the whole connected ragdoll awake.
  const group = new Set([body]);
  for (const b of group) for (const c of world.constraints) {
    if (c.bodyA === b) group.add(c.bodyB); else if (c.bodyB === b) group.add(c.bodyA);
  }
  group.delete(anchor);
  const couldSleep = new Map([...group].map((b) => [b, b.allowSleep]));
  for (const b of group) { b.allowSleep = false; b.wakeUp(); }
  const target = anchor.position.clone();
  const origin = anchor.position.clone();
  let released = false;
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
      // shortcut: fixed radius, slow anchor by joint gap if still floppy
      target.set(x, Math.max(y, MIN_Y), z);
      target.vsub(origin, delta);
      if (delta.length() > MAX_REACH) target.copy(origin.vadd(delta.scale(MAX_REACH / delta.length())));
    },
    release() {
      if (released) return;
      released = true;
      world.removeEventListener('preStep', ease);
      for (const [b, s] of couldSleep) b.allowSleep = s;
      world.removeConstraint(constraint);
      world.removeBody(anchor);
    },
  };
}
