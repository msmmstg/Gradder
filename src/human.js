import * as THREE from 'three';
import { PARTS } from './physics.js';
import { pbrMaterial } from './textures.js';

const mats = {
  skin: pbrMaterial({ color: '#d9a07c', roughness: [0.45, 0.7], bump: 1.2, scale: 24, seed: 3 }),
  shirt: pbrMaterial({ color: '#3b6fb6', roughness: [0.8, 1], bump: 4, scale: 48, seed: 5 }),
  pants: pbrMaterial({ color: '#2d2f3a', roughness: [0.7, 0.95], bump: 3, scale: 40, seed: 7 }),
};
const matFor = (n) => (n === 'head' || n.startsWith('foreArm') ? 'skin' : n === 'torso' || n.startsWith('upperArm') ? 'shirt' : 'pants');

// Lathe profile: rounded capsule-ish limb, slightly swelling at 1/3 along its length.
function profile(len, r) {
  const pts = [];
  const f = [0, 0.6, 0.9, 1, 0.95, 0.9, 0.85, 0.9, 0.7, 0.35, 0];
  f.forEach((k, i) => pts.push(new THREE.Vector2(r * k, len * (i / (f.length - 1) - 0.5))));
  return pts;
}

export function buildHumanMeshes() {
  const meshes = {};
  for (const [name, , he, kind] of PARTS) {
    const geo = new THREE.LatheGeometry(profile(he[1] * 2, he[0]), 20);
    const m = new THREE.Mesh(geo, mats[matFor(name)]);
    m.scale.z = he[2] / he[0]; // lathe is round; squash depth for torso/pelvis
    m.castShadow = m.receiveShadow = true;
    m.userData.part = name;
    if (kind === 'sphere') m.scale.set(1, 1.15, 1);
    meshes[name] = m;
  }
  return meshes;
}
