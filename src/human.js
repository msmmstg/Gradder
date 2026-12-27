import * as THREE from 'three';
import { PARTS } from './physics.js';
import { pbrMaterial } from './textures.js';
import { clay, sculpt, lumpy, finish } from './sculpt.js';
import { detailBrushes } from './details.js';

const mats = {
  skin: pbrMaterial({ color: '#d9a07c', roughness: [0.45, 0.7], bump: 1.2, scale: 24, seed: 3 }),
  shirt: pbrMaterial({ color: '#3b6fb6', roughness: [0.8, 1], bump: 4, scale: 48, seed: 5 }),
  pants: pbrMaterial({ color: '#2d2f3a', roughness: [0.7, 0.95], bump: 3, scale: 40, seed: 7 }),
};
const matFor = (n) => (n === 'head' || n.startsWith('foreArm') ? 'skin' : n === 'torso' || n.startsWith('upperArm') ? 'shirt' : 'pants');

const P = (center, radius, metres) => ({ type: 'push', center, radius, strength: metres / radius });
const K = (center, radius, strength) => ({ type: 'pinch', center, radius, strength });
const S = (center, radius, strength) => ({ type: 'smooth', center, radius, strength });

// Part-local brushes (metres, +z = front). Bulges are muscles; pinches taper joints.
function baseBrushes(name, he) {
  const [rx, ry, rz] = he;
  if (name === 'head') return [
    P([0, -ry * 0.7, rz * 0.5], 0.09, -0.012),             // jaw taper
    P([0, -ry * 0.75, rz * 0.9], 0.04, 0.012),             // chin
    P([0, ry * 0.15, rz], 0.045, 0.02),                    // nose bridge
    P([0, -ry * 0.1, rz * 1.05], 0.03, 0.016),             // nose tip
    P([0, ry * 0.3, rz * 0.95], 0.1, 0.01),                // brow ridge
    P([-rx * 0.45, ry * 0.15, rz * 0.9], 0.03, -0.012), P([rx * 0.45, ry * 0.15, rz * 0.9], 0.03, -0.012), // eye sockets
    P([-rx, -ry * 0.05, 0], 0.03, 0.01), P([rx, -ry * 0.05, 0], 0.03, 0.01), // ears
    P([0, -ry * 0.35, rz * 0.8], 0.04, -0.008),            // under-nose / mouth
    P([0, ry * 0.9, -rz * 0.3], 0.1, 0.008),               // cranium
  ];
  if (name === 'torso') return [
    P([0, ry * 0.6, rz * 0.6], 0.14, 0.025),               // chest
    P([-rx * 0.5, ry * 0.5, rz * 0.7], 0.08, 0.012), P([rx * 0.5, ry * 0.5, rz * 0.7], 0.08, 0.012), // pecs
    P([-rx, ry * 0.75, 0], 0.09, 0.02), P([rx, ry * 0.75, 0], 0.09, 0.02), // shoulders
    P([0, -ry * 0.7, 0], 0.2, -0.02),                      // waist taper
    P([0, ry * 0.95, 0], 0.07, -0.02),                     // neck base dip
    P([0, ry * 0.4, -rz * 0.8], 0.14, 0.015),              // upper back
    S([0, 0, 0], 0.4, 0.3),
  ];
  if (name === 'pelvis') return [
    P([-rx * 0.8, 0, -rz * 0.3], 0.09, 0.012), P([rx * 0.8, 0, -rz * 0.3], 0.09, 0.012), // glutes/hips
    P([0, ry * 0.8, 0], 0.15, -0.015),                     // waist meets torso
    S([0, 0, 0], 0.4, 0.3),
  ];
  if (name.startsWith('upperArm')) return [
    P([0, ry * 0.3, 0], 0.08, 0.012),                      // deltoid
    P([0, ry * 0.1, rz], 0.07, 0.01), P([0, ry * 0.1, -rz], 0.06, 0.008), // biceps/triceps
    K([0, -ry, 0], 0.05, 0.3),                             // elbow
    K([0, ry, 0], 0.04, 0.2),
    S([0, 0, 0], 0.3, 0.25),
  ];
  if (name.startsWith('foreArm')) return [
    P([0, ry * 0.5, 0], 0.09, 0.012),                      // forearm swell
    K([0, -ry * 0.6, 0], 0.07, 0.35),                      // wrist taper
    P([0, -ry * 0.95, 0], 0.045, 0.012),                   // hand/fist
    S([0, 0, 0], 0.3, 0.25),
  ];
  if (name.startsWith('upperLeg')) return [
    P([0, ry * 0.4, rz * 0.5], 0.12, 0.015),               // quad
    P([0, ry * 0.2, -rz * 0.5], 0.1, 0.012),               // hamstring
    K([0, -ry, 0], 0.07, 0.3),                             // knee
    S([0, 0, 0], 0.35, 0.25),
  ];
  return [                                                  // shin
    P([0, ry * 0.4, -rz * 0.8], 0.1, 0.02),                // calf
    P([0, -ry * 0.1, rz], 0.07, -0.006),                   // shin bone ridge
    K([0, -ry * 0.7, 0], 0.09, 0.3),                       // ankle
    P([0, -ry * 0.95, rz * 1.2], 0.07, 0.025),             // foot
    S([0, 0, 0], 0.35, 0.25),
  ];
}

export function buildHumanMeshes() {
  const meshes = {};
  PARTS.forEach(([name, , he], i) => {
    const geo = clay(he, 4);
    sculpt(geo, [...baseBrushes(name, he), ...(detailBrushes(name) || [])]);
    lumpy(geo, 0.003, 14, i + 1);
    finish(geo, he);
    const m = new THREE.Mesh(geo, mats[matFor(name)]);
    m.castShadow = m.receiveShadow = true;
    m.userData.part = name;
    meshes[name] = m;
  });
  return meshes;
}
