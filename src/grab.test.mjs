import assert from 'node:assert/strict';
import { createWorld, spawnHuman, stepWorld } from './physics.js';
import { createGrab } from './grab.js';

const run = (w, s) => { for (let i = 0; i < 60 * s; i++) stepWorld(w); };
const check = (h) => {
  for (const b of Object.values(h.bodies)) {
    assert.ok(Number.isFinite(b.position.x + b.position.y + b.position.z), 'NaN position');
    assert.ok(b.velocity.length() <= 30.001, 'part too fast');
  }
};
const settled = () => {
  const w = createWorld();
  const h = spawnHuman(w, [0, 2, 0]);
  run(w, 4);
  return { w, h, t: h.bodies.torso };
};

// drag torso 2 m up
{
  const { w, h, t } = settled();
  const y0 = t.position.y;
  const g = createGrab(w, t, t.position);
  g.move(t.position.x, y0 + 2, t.position.z);
  for (let i = 0; i < 60; i++) { stepWorld(w); check(h); }
  assert.ok(t.position.y - y0 > 1, `lifted only ${t.position.y - y0}`);
  g.release();
}

// huge target stays bounded
{
  const { w, h, t } = settled();
  const g = createGrab(w, t, t.position);
  g.move(1e4, 1e4, 1e4);
  for (let i = 0; i < 120; i++) { stepWorld(w); check(h); }
  assert.ok(Math.abs(t.position.x) < 100 && t.position.y < 100, 'flew away');
  g.release();
}

// release leaves the body falling
{
  const { w, t } = settled();
  const g = createGrab(w, t, t.position);
  g.move(t.position.x, t.position.y + 3, t.position.z);
  run(w, 1);
  g.release();
  const y = t.position.y, vy = t.velocity.y;
  run(w, 0.3);
  assert.ok(t.velocity.y < vy, 'not falling after release');
  assert.ok(t.position.y < y + 1.5, 'still held');
}
// 1e4 m drag keeps every part near its start; double release is safe
{
  const { w, h, t } = settled();
  const start = Object.values(h.bodies).map((b) => b.position.clone());
  const g = createGrab(w, t, t.position);
  g.move(1e4, 1e4, 1e4);
  run(w, 2);
  Object.values(h.bodies).forEach((b, i) => assert.ok(b.position.distanceTo(start[i]) < 5, 'flung'));
  g.release();
  g.release();
}

// bad worldPoint is a no-op
{
  const { w, h, t } = settled();
  const g = createGrab(w, t, { x: NaN, y: 1, z: 0 });
  g.move(0, 1, 0);
  g.release();
  createGrab(w, t, undefined).release();
  run(w, 0.5);
  check(h);
}
console.log('grab tests passed');

// grabbing one part of a fully asleep ragdoll wakes the whole thing and lifts it
{
  const w = createWorld(), h = spawnHuman(w, [0, 1, 0]);
  for (let i = 0; i < 60 * 10; i++) stepWorld(w);
  assert.ok(Object.values(h.bodies).every((b) => b.sleepState === 2), 'ragdoll should be asleep');
  const t = h.bodies.torso, y0 = t.position.y;
  const g = createGrab(w, t, t.position.clone());
  g.move(t.position.x, y0 + 1.5, t.position.z);
  for (let i = 0; i < 60; i++) stepWorld(w);
  assert.ok(t.position.y > y0 + 0.5, `sleeping ragdoll pinned (${t.position.y - y0})`);
  g.release();
}
console.log('sleeping grab ok');
