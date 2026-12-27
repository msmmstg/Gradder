import * as THREE from 'three';

// Loads the Rust/WASM core (crates/ragdoll-core, built into src/wasm/). Until it is ready, or if it
// fails to load, callers see null and keep using the JS implementations.
let core = null;
export const rust = () => core;
export async function loadRust() {
  try {
    const m = await import('./wasm/ragdoll_core.js');
    await m.default();
    core = m;
  } catch (e) {
    console.warn('Rust core unavailable, using JS fallbacks', e);
  }
}

const viewProj = new THREE.Matrix4();
const f32 = (m) => Float32Array.from(m.elements);

// spheres: Float32Array of x,y,z,r sorted nearest-first. Returns 1/0 visible per sphere (frustum, then occlusion).
export function rustVisible(camera, spheres, occluderRadius, width = 64, height = 36) {
  camera.updateMatrixWorld();
  viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const inFrustum = core.frustum_cull(f32(viewProj), spheres);
  const kept = [], idx = [];
  inFrustum.forEach((v, i) => { if (v) { idx.push(i); kept.push(spheres[i * 4], spheres[i * 4 + 1], spheres[i * 4 + 2], spheres[i * 4 + 3]); } });
  const visibleKept = core.occlusion_cull(f32(camera.matrixWorldInverse), f32(camera.projectionMatrix), width, height, Float32Array.from(kept), occluderRadius);
  const out = new Uint8Array(inFrustum.length);
  idx.forEach((i, k) => { out[i] = visibleKept[k]; });
  return out;
}
