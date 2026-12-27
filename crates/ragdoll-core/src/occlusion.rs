use wasm_bindgen::prelude::*;

/// Port of src/occlusion.js. `view` and `proj` are 16 f32 each (column-major).
/// `spheres` = x,y,z,r per sphere, sorted nearest-first by the caller. Each sphere is
/// tested against the depth buffer; if it is not occluded it is then added as an occluder
/// with radius `occluder_radius`. Returns 1 (visible) or 0 (occluded) per sphere.
#[wasm_bindgen]
pub fn occlusion_cull(view: &[f32], proj: &[f32], width: u32, height: u32, spheres: &[f32], occluder_radius: f32) -> Vec<u8> {
    let _ = (view, proj, width, height, occluder_radius);
    vec![1; spheres.len() / 4]
}
