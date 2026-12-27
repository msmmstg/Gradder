import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createFrustumCuller } from './frustum.js';

const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
cam.position.set(0, 0, 0); // looks down -Z
const c = createFrustumCuller(cam);
c.update();

assert.ok(c.isVisible({ x: 0, y: 0, z: -10 }, 1), 'in front');
assert.ok(!c.isVisible(new THREE.Vector3(0, 0, 10), 1), 'behind');
assert.ok(!c.isVisible({ x: -100, y: 0, z: -10 }, 1), 'far left');
assert.ok(c.isVisible({ x: -8, y: 0, z: -10 }, 5), 'straddling edge');
assert.ok(!c.isVisible({ x: 0, y: 0, z: -200 }, 0.5), 'beyond far');

const p = { x: 0, y: 0, z: -10 };
const t = performance.now();
for (let i = 0; i < 10000; i++) c.isVisible(p, 1);
assert.ok(performance.now() - t < 150, 'perf');
console.log('frustum ok');
