// Records src/occlusion.js behaviour into crates/ragdoll-core/tests/fixtures/occlusion.json
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { createOcclusion } from '../src/occlusion.js';

let s = 12345;
const rnd = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const rr = (a, b) => a + (b - a) * rnd();
const f = Math.fround;
const OCCLUDER_RADIUS = 0.4;
const scenes = [];
// tight cluster on the view axis so occluders stack in front of later spheres
const inFront = (cam) => {
  const v = cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(rr(2, 14)).add(cam.position);
  return new THREE.Vector3(f(v.x + rr(-1, 1)), f(v.y + rr(-1, 1)), f(v.z + rr(-1, 1)));
};
for (let n = 0; n < 200; n++) {
  const width = 64, height = 36;
  const cam = new THREE.PerspectiveCamera(rr(40, 120), rr(0.8, 2.2), 0.1, 200);
  cam.position.set(rr(-20, 20), rr(0, 15), rr(-20, 20));
  cam.lookAt(rr(-5, 5), rr(0, 3), rr(-5, 5));
  cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const view = Array.from(cam.matrixWorldInverse.elements, f);
  const proj = Array.from(cam.projectionMatrix.elements, f);
  cam.matrixWorldInverse.fromArray(view); cam.projectionMatrix.fromArray(proj);
  const cnt = 20 + Math.floor(rnd() * 41);
  const spheres = Array.from({ length: cnt }, () => ({
    c: n % 2 ? new THREE.Vector3(f(rr(-25, 25)), f(rr(0, 4)), f(rr(-25, 25))) : inFront(cam),
    r: f(rr(0.4, 1.2)),
  }));
  spheres.sort((a, b) => a.c.distanceToSquared(cam.position) - b.c.distanceToSquared(cam.position));
  const occ = createOcclusion({ width, height });
  occ.begin({ updateMatrixWorld() {}, matrixWorldInverse: cam.matrixWorldInverse, projectionMatrix: cam.projectionMatrix, near: cam.near });
  const expected = spheres.map(({ c, r }) => {
    if (occ.isOccluded(c, r)) return 0;
    occ.addOccluder(c, OCCLUDER_RADIUS);
    return 1;
  });
  scenes.push({ view, proj, width, height, occluderRadius: f(OCCLUDER_RADIUS),
    spheres: spheres.flatMap(({ c, r }) => [c.x, c.y, c.z, r]), expected });
}
writeFileSync(new URL('../crates/ragdoll-core/tests/fixtures/occlusion.json', import.meta.url), JSON.stringify(scenes));
console.log(scenes.length, 'scenes;', scenes.flatMap((x) => x.expected).filter((e) => !e).length, 'occluded');
