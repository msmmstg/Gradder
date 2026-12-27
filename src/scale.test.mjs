import assert from 'node:assert';
import * as CANNON from 'cannon-es';
import { createWorld, spawnHuman, stepWorld, isLost, humanCenter, HUMAN_RADIUS } from './physics.js';

const world = createWorld();
const humans = [];
for (let i = 0; i < 150; i++) humans.push(spawnHuman(world, [(i % 15 - 7) * 3, 1, (Math.floor(i / 15) - 5) * 3]));

let ms = 0, n = 0, awakeMax = 0, awakeEnd = 0;
for (let f = 0; f < 600; f++) {
  const t = performance.now();
  stepWorld(world);
  if (f >= 480) { ms += performance.now() - t; n++; }
  awakeEnd = world.bodies.filter((b) => b.mass !== 0 && b.sleepState !== CANNON.Body.SLEEPING).length;
  awakeMax = Math.max(awakeMax, awakeEnd);
}
const avg = ms / n;
console.log(`150 humans: avg ${avg.toFixed(2)} ms/step (last 2s), awake max ${awakeMax}, awake end ${awakeEnd}`);
const c = {};
for (const h of humans) {
  assert(!isLost(h));
  humanCenter(h, c);
  assert([c.x, c.y, c.z].every(Number.isFinite));
}
assert(HUMAN_RADIUS > 0);
assert(avg < 12, `too slow: ${avg}`);

try {
  const { buildHumanMeshes } = await import('./human.js');
  const a = buildHumanMeshes(), b = buildHumanMeshes();
  for (const k of Object.keys(a)) {
    assert.notStrictEqual(a[k], b[k]);
    assert.strictEqual(a[k].geometry, b[k].geometry);
  }
  console.log('mesh geometry sharing ok');
} catch (e) {
  if (e.name === 'AssertionError') throw e;
  console.log('human.js not importable in node, mesh test skipped:', e.message);
}

// A throw mid-step must not leave world.constraints swapped or filtered.
const nc = world.constraints.length, arr = world.constraints;
const boom = () => { throw new Error('boom'); };
world.addEventListener('preStep', boom);
assert.throws(() => stepWorld(world), /boom/);
world.removeEventListener('preStep', boom);
assert.strictEqual(world.constraints, arr);
assert.strictEqual(world.constraints.length, nc);
