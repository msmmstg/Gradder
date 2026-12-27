import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createOcclusion } from './occlusion.js';

const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 100);
cam.position.set(0, 0, 0); // looks down -z
const occ = createOcclusion();
const v = (x, y, z) => new THREE.Vector3(x, y, z);

occ.begin(cam);
occ.addOccluder(v(0, 0, -10), 4);
assert.equal(occ.isOccluded(v(0, 0, -20), 0.5), true, 'hidden behind');
assert.equal(occ.isOccluded(v(8, 0, -20), 0.5), false, 'beside');
assert.equal(occ.isOccluded(v(0, 0, -5), 0.5), false, 'in front');
assert.equal(occ.isOccluded(v(0, 0, 5), 0.5), false, 'behind camera');
assert.equal(occ.isOccluded(v(5, 0, -20), 3), false, 'partial overlap');

occ.begin(cam);
assert.equal(occ.isOccluded(v(0, 0, -20), 0.5), false, 'begin clears');

occ.begin(cam);
{
  // wide FOV, near screen edge: occluder covers only the unpadded footprint
  const wide = new THREE.PerspectiveCamera(100, 16 / 9, 0.1, 100);
  const o = createOcclusion();
  o.begin(wide);
  o.addOccluder(v(26, 0, -20), 2.9);
  assert.equal(o.isOccluded(v(26, 0, -40), 1), false, 'edge footprint padded');
}

const t = performance.now();
for (let i = 0; i < 300; i++) occ.addOccluder(v((i % 20) - 10, (i % 7) - 3, -10 - (i % 5)), 1.5);
let n = 0;
for (let i = 0; i < 2000; i++) n += occ.isOccluded(v((i % 40) - 20, (i % 9) - 4, -30), 1) ? 1 : 0;
const ms = performance.now() - t;
assert.ok(ms < 150, `perf ${ms}ms`);
console.log('occlusion ok', ms.toFixed(1) + 'ms', n);
