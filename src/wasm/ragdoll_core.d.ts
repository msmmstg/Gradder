/* tslint:disable */
/* eslint-disable */

/**
 * Port of src/frustum.js. `view_proj` = projection * view (16 f32, column-major).
 * `spheres` = x,y,z,r per sphere. Returns 1 (visible) or 0 per sphere.
 */
export function frustum_cull(view_proj: Float32Array | number[], spheres: Float32Array | number[]): Uint8Array;

/**
 * Port of src/occlusion.js. `view` and `proj` are 16 f32 each (column-major).
 * `spheres` = x,y,z,r per sphere, sorted nearest-first by the caller. Each sphere is
 * tested against the depth buffer; if it is not occluded it is then added as an occluder
 * with radius `occluder_radius`. Returns 1 (visible) or 0 (occluded) per sphere.
 */
export function occlusion_cull(view: Float32Array | number[], proj: Float32Array | number[], width: number, height: number, spheres: Float32Array | number[], occluder_radius: number): Uint8Array;

/**
 * Port of the pixel generation in src/textures.js (noiseField + pbrMaterial loops).
 * `rgb` = base colour as 3 linear f32 in 0..1 (exactly what `new THREE.Color(color)` gives).
 * Returns 3 consecutive n*n*4 RGBA8 images: albedo, normal, roughness.
 */
export function pbr_maps(n: number, scale: number, seed: number, rgb: Float32Array | number[], rough_min: number, rough_max: number, bump: number): Uint8Array;

/**
 * Port of the brush sculpting in src/sculpt.js.
 * `positions` = x,y,z per vertex, `indices` = triangle list, `brushes` = 6 f32 per brush:
 * type (0 push, 1 pinch, 2 smooth), cx, cy, cz, radius, strength. Returns the new positions.
 */
export function sculpt_apply(positions: Float32Array | number[], indices: Uint32Array | number[], brushes: Float32Array | number[]): Float32Array;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly frustum_cull: (a: number, b: number, c: number, d: number) => [number, number];
    readonly occlusion_cull: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number];
    readonly pbr_maps: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number];
    readonly sculpt_apply: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number];
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
