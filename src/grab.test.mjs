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
console.log('grab tests passed');
