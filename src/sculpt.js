import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Deterministic low-frequency value noise (no RNG state, so rebuilds are identical).
const hash = (x, y, z, s) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453; return h - Math.floor(h); };
function noise(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => { t -= Math.floor(t); return t * t * (3 - 2 * t); };
  const fx = f(x), fy = f(y), fz = f(z);
  let r = 0;
  for (let i = 0; i < 8; i++) {
    const dx = i & 1, dy = (i >> 1) & 1, dz = (i >> 2) & 1;
    r += hash(xi + dx, yi + dy, zi + dz, s) * (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
  }
  return r * 2 - 1;
}

// Blob of clay: welded icosphere scaled to half-extents he (metres).
export function clay(he, detail = 4) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-5);
  g.scale(he[0], he[1], he[2]);
  return g;
}

// brush: {type:'push'|'pinch'|'smooth', center:[x,y,z], radius, strength}; push/pinch push strength is a fraction of radius (displacement = strength*radius); pinch/smooth 0..1.
export function sculpt(geo, brushes) {
  const pos = geo.attributes.position, n = pos.count, idx = geo.index.array;
  const nbr = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) {
    nbr[idx[i + k]].add(idx[i + (k + 1) % 3]); nbr[idx[i + k]].add(idx[i + (k + 2) % 3]);
  }
  const v = new THREE.Vector3(), c = new THREE.Vector3(), nm = new THREE.Vector3();
  for (const b of brushes) {
    c.set(...b.center);
    geo.computeVertexNormals();
    const nor = geo.attributes.normal, next = new Float32Array(pos.array);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pos, i);
      const d = v.distanceTo(c);
      if (d >= b.radius) continue;
      const t = 1 - d / b.radius, w = t * t * (3 - 2 * t); // smoothstep falloff
      if (b.type === 'push') {
        nm.fromBufferAttribute(nor, i).multiplyScalar(b.strength * b.radius * w).add(v);
        next.set([nm.x, nm.y, nm.z], i * 3);
      } else if (b.type === 'pinch') {
        v.lerp(c, w * b.strength); next.set([v.x, v.y, v.z], i * 3);
      } else {
        nm.set(0, 0, 0);
        for (const j of nbr[i]) nm.x += pos.getX(j), nm.y += pos.getY(j), nm.z += pos.getZ(j);
        nm.divideScalar(nbr[i].size);
        v.lerp(nm, Math.min(1, w * b.strength)); next.set([v.x, v.y, v.z], i * 3);
      }
    }
    pos.array.set(next);
  }
  pos.needsUpdate = true;
  return geo;
}

// Organic asymmetry: displace along normals by 3D noise.
export function lumpy(geo, amp, freq, seed) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const d = noise(x * freq, y * freq, z * freq, seed) * amp;
    pos.setXYZ(i, x + nor.getX(i) * d, y + nor.getY(i) * d, z + nor.getZ(i) * d);
  }
  return geo;
}

// Spherical-ish UVs from final positions: u around Y axis, v by height.
export function finish(geo, he, uvScale = 1) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    // Seam-safe: use position-based box-ish projection (x+z blend) instead of atan to avoid seam vertices.
    const x = pos.getX(i) / he[0], y = pos.getY(i) / he[1], z = pos.getZ(i) / he[2];
    uv[i * 2] = (x * 0.5 + z * 0.25 + 0.5) * uvScale;
    uv[i * 2 + 1] = (y * 0.5 + z * 0.25 + 0.5) * uvScale;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}
