import assert from 'node:assert/strict';
import { createWorld, spawnHuman, stepWorld, isLost } from './physics.js';

const run = (w, s) => { for (let i = 0; i < 60 * s; i++) stepWorld(w); };

// settle + no NaN + no stretching
const world = createWorld();
const h = spawnHuman(world, [0, 2, 0]);
for (let i = 0; i < 60 * 8; i++) {
  stepWorld(world);
  for (const b of Object.values(h.bodies)) {
    assert.ok(Number.isFinite(b.position.x + b.position.y + b.position.z), 'NaN position');
    assert.ok(b.position.y > -0.01, 'fell through floor');
  }
}
assert.ok(h.bodies.head.position.distanceTo(h.bodies.pelvis.position) < 1.4, 'limb stretched apart');

// 80 m/s downward throw never ends below the floor, and speeds are clamped
const w2 = createWorld();
const t = spawnHuman(w2, [0, 3, 0]);
for (const b of Object.values(t.bodies)) b.velocity.set(0, -80, 0);
stepWorld(w2);
for (const b of Object.values(t.bodies)) assert.ok(b.velocity.length() <= 30.001, 'speed not clamped');
run(w2, 5);
for (const b of Object.values(t.bodies)) assert.ok(b.position.y > -0.01, 'tunnelled');
assert.ok(!isLost(t), 'launched away');

// huge impulse stays bounded
const w3 = createWorld();
const k = spawnHuman(w3, [0, 2, 0]);
k.bodies.head.applyImpulse({ x: 1e6, y: 1e6, z: 0 });
run(w3, 3);
assert.ok(Object.values(k.bodies).every((b) => b.velocity.length() <= 30.001), 'impulse not clamped');

// 20 humans mostly sleep
const w4 = createWorld();
const hs = Array.from({ length: 20 }, (_, i) => spawnHuman(w4, [(i % 5) * 1.5, 1 + (i >> 2) * 0.1, (i >> 2) * 1.5]));
run(w4, 15);
const all = hs.flatMap((x) => Object.values(x.bodies));
const awake = all.filter((b) => b.sleepState !== 2).length;
console.log(`awake ${awake}/${all.length}`);
assert.ok(awake <= all.length * 0.1, 'too many bodies awake');

// teleported human is detected as lost
t.bodies.pelvis.position.set(1e5, 0, 0);
assert.ok(isLost(t), 'lost human not detected');
console.log('physics ok');
