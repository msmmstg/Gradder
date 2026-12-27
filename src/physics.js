import * as CANNON from 'cannon-es';

// Half-extents are shared with the lathe visuals; spec = [name, pos, halfExtents, shape]
export const PARTS = [
  ['pelvis', [0, 1.0, 0], [0.18, 0.1, 0.11]],
  ['torso', [0, 1.35, 0], [0.2, 0.25, 0.12]],
  ['head', [0, 1.85, 0], [0.13, 0.15, 0.13], 'sphere'],
  ['upperArmL', [-0.32, 1.4, 0], [0.05, 0.15, 0.05]],
  ['foreArmL', [-0.32, 1.1, 0], [0.045, 0.15, 0.045]],
  ['upperArmR', [0.32, 1.4, 0], [0.05, 0.15, 0.05]],
  ['foreArmR', [0.32, 1.1, 0], [0.045, 0.15, 0.045]],
  ['upperLegL', [-0.1, 0.7, 0], [0.075, 0.2, 0.075]],
  ['shinL', [-0.1, 0.3, 0], [0.06, 0.2, 0.06]],
  ['upperLegR', [0.1, 0.7, 0], [0.075, 0.2, 0.075]],
  ['shinR', [0.1, 0.3, 0], [0.06, 0.2, 0.06]],
];

// [parentPart, childPart, world pivot, cone angle, twist angle]
const JOINTS = [
  ['pelvis', 'torso', [0, 1.12, 0], 0.5, 0.4],
  ['torso', 'head', [0, 1.65, 0], 0.6, 0.8],
  ['torso', 'upperArmL', [-0.27, 1.55, 0], 1.4, 1.0],
  ['upperArmL', 'foreArmL', [-0.32, 1.25, 0], 1.2, 0.2],
  ['torso', 'upperArmR', [0.27, 1.55, 0], 1.4, 1.0],
  ['upperArmR', 'foreArmR', [0.32, 1.25, 0], 1.2, 0.2],
  ['pelvis', 'upperLegL', [-0.1, 0.9, 0], 1.0, 0.4],
  ['upperLegL', 'shinL', [-0.1, 0.5, 0], 1.2, 0.1],
  ['pelvis', 'upperLegR', [0.1, 0.9, 0], 1.0, 0.4],
  ['upperLegR', 'shinR', [0.1, 0.5, 0], 1.2, 0.1],
];

// cannon's SAP tests needBroadphaseCollision before the axis bounds check, so sleeping pairs skip its
// early `break` and the scan turns O(n^2). Same loop with the checks swapped.
class SleepAwareSAP extends CANNON.SAPBroadphase {
  collisionPairs(world, p1, p2) {
    const bodies = this.axisList, N = bodies.length;
    if (this.dirty) { this.sortList(); this.dirty = false; }
    for (let i = 0; i < N; i++) {
      const bi = bodies[i];
      for (let j = i + 1; j < N; j++) {
        const bj = bodies[j];
        if (!CANNON.SAPBroadphase.checkBounds(bi, bj, this.axisIndex)) break;
        if (this.needBroadphaseCollision(bi, bj)) this.intersectionTest(bi, bj, p1, p2);
      }
    }
  }
}

export function createWorld() {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
  world.broadphase = new SleepAwareSAP(world);
  world.allowSleep = true;
  world.defaultContactMaterial.friction = 0.6;
  world.defaultContactMaterial.restitution = 0.05;
  world.solver.iterations = 20;
  // cannon's O(n^2) collision matrix is only used for 'collide' events (unused here) but is reset every substep.
  const noMatrix = { get: () => true, set() {}, reset() {}, setNumObjects() {} };
  world.collisionMatrix = noMatrix;
  world.collisionMatrixPrevious = noMatrix;
  // 2 m thick box (top at y=0) instead of a plane so fast bodies still hit volume
  const ground = new CANNON.Body({ mass: 0, shape: new CANNON.Box(new CANNON.Vec3(100, 1, 100)), position: new CANNON.Vec3(0, -1, 0) });
  world.addBody(ground);
  return world;
}

const MAX_V = 30, MAX_W = 30;
// Quality tiers by awake-body count: [max awake bodies, substeps, solver iterations].
// Sleeping ragdolls are nearly free, so only a crowd of active ones needs the cheaper settings.
const TIERS = [[0, 2, 8], [60, 8, 20], [200, 4, 12], [600, 2, 8], [Infinity, 1, 6]];

export const HUMAN_RADIUS = 1.3;
export const humanCenter = (h, out) => {
  const p = h.bodies.pelvis.position;
  out.x = p.x; out.y = p.y; out.z = p.z;
  return out;
};
// Fixed substeps per 1/60 frame, clamping speeds so grabs/blasts can't launch bodies into orbit.
export function stepWorld(world, dt = 1 / 60) {
  const SLEEPING = CANNON.Body.SLEEPING;
  let awake = 0;
  for (const b of world.bodies) if (b.mass !== 0 && b.sleepState !== SLEEPING) awake++;
  const [, substeps, iterations] = TIERS.find(([max]) => awake <= max);
  world.solver.iterations = iterations;
  // Joints between two sleeping bodies cost solver time for nothing, so leave them out of the step.
  const all = world.constraints;
  world.constraints = all.filter((c) => c.bodyA.sleepState !== SLEEPING || c.bodyB.sleepState !== SLEEPING);
  try {
    for (let i = 0; i < substeps; i++) {
      world.step(dt / substeps, dt / substeps, 1);
      for (const b of world.bodies) {
        if (b.mass === 0 || b.type === CANNON.Body.KINEMATIC || b.sleepState === SLEEPING) continue;
        if (b.velocity.length() > MAX_V) b.velocity.scale(MAX_V / b.velocity.length(), b.velocity);
        if (b.angularVelocity.length() > MAX_W) b.angularVelocity.scale(MAX_W / b.angularVelocity.length(), b.angularVelocity);
      }
    }
  } finally {
    world.constraints = all;
  }
}

export const isLost = (h) => Object.values(h.bodies).some((b) => !(Math.abs(b.position.x) < 100 && Math.abs(b.position.z) < 100 && b.position.y > -2 && b.position.y < 100));

export function spawnHuman(world, at = [0, 0, 0]) {
  const bodies = {};
  for (const [name, p, he, kind] of PARTS) {
    const shape = kind === 'sphere' ? new CANNON.Sphere(he[0]) : new CANNON.Box(new CANNON.Vec3(...he));
    const b = new CANNON.Body({
      mass: 8 * he[0] * he[1] * he[2] * 40, shape,
      position: new CANNON.Vec3(p[0] + at[0], p[1] + at[1], p[2] + at[2]),
      linearDamping: 0.05, angularDamping: name.startsWith('shin') ? 0.9 : 0.3,
      allowSleep: true, sleepSpeedLimit: name.startsWith('foreArm') || name.startsWith('shin') ? 0.8 : 0.3, sleepTimeLimit: 0.5,
    });
    world.addBody(b);
    bodies[name] = b;
  }
  const joints = JOINTS.map(([a, c, w, angle, twistAngle]) => {
    const A = bodies[a], B = bodies[c];
    const piv = new CANNON.Vec3(w[0] + at[0], w[1] + at[1], w[2] + at[2]);
    const j = new CANNON.ConeTwistConstraint(A, B, {
      pivotA: piv.vsub(A.position), pivotB: piv.vsub(B.position),
      axisA: CANNON.Vec3.UNIT_Y, axisB: CANNON.Vec3.UNIT_Y, angle, twistAngle,
      collideConnected: false,
    });
    world.addConstraint(j);
    return j;
  });
  return { bodies, joints };
}
