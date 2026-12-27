import * as THREE from 'three';
import { writeFileSync, mkdirSync } from 'node:fs';
import { pbrMaterial } from '../src/textures.js';

const fnv = (a) => { let h = 0x811c9dc5; for (const b of a) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
const cases = [
  { name: 'skin', color: '#d6b095', roughness: [0.5, 0.65], bump: 0.4, scale: 3, seed: 3 },
  { name: 'shirt', color: '#5b82b5', roughness: [0.85, 1], bump: 0.8, scale: 6, seed: 5 },
  { name: 'floor', color: '#8a8a84', roughness: [0.6, 1], bump: 5, scale: 16, seed: 11 },
];
const out = [];
for (const c of cases) {
  const t0 = performance.now();
  const m = pbrMaterial(c);
  const ms = performance.now() - t0;
  const col = new THREE.Color(c.color);
  const imgs = [m.map, m.normalMap, m.roughnessMap].map((t) => t.image.data);
  const n = Math.sqrt(imgs[0].length / 4);
  const idx = Array.from({ length: 64 }, (_, k) => Math.floor((k * (n * n * 4 - 1)) / 63));
  out.push({
    name: c.name, n, scale: c.scale, seed: c.seed, rgb: [col.r, col.g, col.b], rough: c.roughness, bump: c.bump, js_ms: ms,
    hashes: imgs.map(fnv),
    sample_idx: idx,
    samples: imgs.map((d) => idx.map((i) => d[i])),
  });
}
mkdirSync('crates/ragdoll-core/tests/fixtures', { recursive: true });
writeFileSync('crates/ragdoll-core/tests/fixtures/textures.json', JSON.stringify(out));
console.log(out.map((o) => `${o.name} ${o.js_ms.toFixed(1)}ms`).join(' '));
