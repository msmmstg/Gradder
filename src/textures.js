import * as THREE from 'three';

// Procedural PBR set: albedo + normal (from height) + roughness, all from one noise height field.
function noiseField(n, scale, seed) {
  const g = new Float32Array(n * n);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const oct of [scale, scale * 2, scale * 4]) {
    const cells = new Float32Array((oct + 1) * (oct + 1)).map(rnd);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const fx = (x / n) * oct, fy = (y / n) * oct, ix = fx | 0, iy = fy | 0;
      const tx = fx - ix, ty = fy - iy, w = oct + 1;
      const a = cells[iy * w + ix], b = cells[iy * w + ix + 1], c = cells[(iy + 1) * w + ix], d = cells[(iy + 1) * w + ix + 1];
      g[y * n + x] += ((a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty) / oct * scale;
    }
  }
  const mx = Math.max(...g), mn = Math.min(...g);
  return g.map((v) => (v - mn) / (mx - mn));
}

function tex(data, n, srgb) {
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

export function pbrMaterial({ color, roughness = [0.4, 0.9], bump = 2, scale = 8, seed = 1, repeat = 1, metalness = 0 }) {
  const n = 256, h = noiseField(n, scale, seed);
  const alb = new Uint8Array(n * n * 4), nrm = new Uint8Array(n * n * 4), rgh = new Uint8Array(n * n * 4);
  const c = new THREE.Color(color).convertLinearToSRGB(); // map is tagged sRGB, Color is linear
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, o = i * 4, v = 0.75 + 0.25 * h[i];
    alb.set([c.r * v * 255, c.g * v * 255, c.b * v * 255, 255], o);
    const dx = (h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)]) * bump;
    const dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * bump;
    const l = Math.hypot(dx, dy, 1);
    nrm.set([(-dx / l * 0.5 + 0.5) * 255, (-dy / l * 0.5 + 0.5) * 255, (1 / l * 0.5 + 0.5) * 255, 255], o);
    const r = (roughness[0] + (roughness[1] - roughness[0]) * h[i]) * 255;
    rgh.set([0, r, 0, 255], o); // glTF layout: roughness in G
  }
  const map = tex(alb, n, true), normalMap = tex(nrm, n), roughnessMap = tex(rgh, n);
  for (const t of [map, normalMap, roughnessMap]) t.repeat.set(repeat, repeat);
  return new THREE.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness });
}
