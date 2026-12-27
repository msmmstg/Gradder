import * as THREE from 'three';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createFrustumCuller } from '../src/frustum.js';

let s = 12345;
const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const r = (a, b) => a + (b - a) * rnd();
const f = Math.fround;

const cases = [];
for (let i = 0; i < 300; i++) {
  const cam = new THREE.PerspectiveCamera(r(20, 110), r(0.5, 2.5), r(0.05, 2), r(20, 500));
  cam.position.set(r(-30, 30), r(-30, 30), r(-30, 30));
  cam.lookAt(r(-10, 10), r(-10, 10), r(-10, 10));
  const culler = createFrustumCuller(cam);
  culler.update();
  const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const viewProj = Array.from(vp.elements, f);
  // reload rounded matrix so JS and Rust see identical f32 inputs
  const m = new THREE.Matrix4().fromArray(viewProj);
  const fr = new THREE.Frustum().setFromProjectionMatrix(m);
  const spheres = [], expected = [];
  const sp = new THREE.Sphere();
  for (let j = 0; j < 20; j++) {
    const d = new THREE.Vector3(r(-1, 1), r(-1, 1), r(-1, 1)).normalize();
    const dist = r(0, 1.3) * cam.far;
    const p = cam.position.clone().addScaledVector(d, dist);
    const q = [f(p.x), f(p.y), f(p.z), f(r(0.01, 15))];
    spheres.push(...q);
    sp.center.set(q[0], q[1], q[2]); sp.radius = q[3];
    expected.push(fr.intersectsSphere(sp) ? 1 : 0);
  }
  cases.push({ viewProj, spheres, expected });
}
mkdirSync(new URL('../crates/ragdoll-core/tests/fixtures/', import.meta.url), { recursive: true });
writeFileSync(new URL('../crates/ragdoll-core/tests/fixtures/frustum.json', import.meta.url), JSON.stringify(cases));
const all = cases.flatMap(c => c.expected);
console.log(cases.length, 'cases', all.length, 'spheres', all.filter(Boolean).length, 'visible');
