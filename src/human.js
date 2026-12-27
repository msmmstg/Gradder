import * as THREE from 'three';
import { PARTS } from './physics.js';
import { pbrMaterial } from './textures.js';
import { clay, roughIn, sculpt, lumpy, finish } from './sculpt.js';
import { detailBrushes } from './details.js';

const mats = {
  skin: pbrMaterial({ color: '#d6b095', roughness: [0.5, 0.65], bump: 0.4, scale: 3, seed: 3 }),
  shirt: pbrMaterial({ color: '#5b82b5', roughness: [0.85, 1], bump: 0.8, scale: 6, seed: 5 }),
  pants: pbrMaterial({ color: '#474c5c', roughness: [0.75, 0.9], bump: 0.8, scale: 5, seed: 7 }),
};
const matFor = (n) => (n === 'head' || n.startsWith('foreArm') ? 'skin' : n === 'torso' || n.startsWith('upperArm') ? 'shirt' : 'pants');

// Silhouette keyframes per part: [y, rx, rz, dz], part-local metres, bottom to top.
const SHAPE = {
  head: [[-0.15, 0.03, 0.03], [-0.12, 0.06, 0.07, 0.01], [-0.05, 0.1, 0.11], [0.02, 0.125, 0.13], [0.09, 0.128, 0.13], [0.14, 0.09, 0.095], [0.15, 0.04, 0.04]],
  torso: [[-0.25, 0.15, 0.09], [-0.17, 0.16, 0.095], [-0.07, 0.165, 0.1], [0.06, 0.2, 0.12], [0.17, 0.235, 0.11], [0.23, 0.2, 0.085], [0.28, 0.1, 0.07], [0.31, 0.055, 0.055], [0.4, 0.052, 0.052]],
  pelvis: [[-0.1, 0.12, 0.08], [-0.05, 0.17, 0.11], [0.05, 0.18, 0.11], [0.1, 0.15, 0.1]],
  upperArm: [[-0.15, 0.036, 0.036], [-0.1, 0.042, 0.042], [0.02, 0.05, 0.05], [0.1, 0.055, 0.055], [0.15, 0.04, 0.04]],
  foreArm: [[-0.15, 0.02, 0.012], [-0.135, 0.04, 0.02], [-0.1, 0.042, 0.02], [-0.075, 0.026, 0.024], [-0.03, 0.033, 0.033], [0.05, 0.046, 0.046], [0.15, 0.037, 0.037]],
  upperLeg: [[-0.2, 0.045, 0.05], [-0.12, 0.058, 0.062], [0, 0.07, 0.075], [0.12, 0.078, 0.08], [0.2, 0.07, 0.07]],
  shin: [[-0.2, 0.03, 0.06, 0.05], [-0.185, 0.04, 0.052, 0.06], [-0.14, 0.04, 0.05, 0.05], [-0.1, 0.03, 0.03, 0], [-0.03, 0.04, 0.045, -0.006], [0.07, 0.054, 0.062, -0.008], [0.2, 0.052, 0.05]],
};
const DETAIL = { head: 12, torso: 12 }; // icosphere subdivisions, 8 elsewhere

const S = (center, radius, strength) => ({ type: 'smooth', center, radius, strength });
const base = (n) => (n === 'torso' ? [S([0, 0.05, 0], 0.4, 0.4)] : n === 'pelvis' ? [S([0, 0, 0], 0.3, 0.4)] : []);

const geos = {};
function partGeometry(name, he, i) {
  if (geos[name]) return geos[name];
  const geo = roughIn(clay([1, 1, 1], DETAIL[name] ?? 8), SHAPE[name.replace(/[LR]$/, '')]);
  sculpt(geo, [...base(name), ...(detailBrushes(name) || []), ...(name === 'head' ? [S([0, 0, 0], 0.3, 0.35)] : [])]);
  lumpy(geo, 0.0015, 10, i + 1);
  finish(geo, he);
  return (geos[name] = geo);
}

// Geometry and materials are shared by every human; never dispose them per human.
export function buildHumanMeshes() {
  const meshes = {};
  PARTS.forEach(([name, , he], i) => {
    const m = new THREE.Mesh(partGeometry(name, he, i), mats[matFor(name)]);
    m.castShadow = m.receiveShadow = true;
    m.userData.part = name;
    meshes[name] = m;
  });
  return meshes;
}
